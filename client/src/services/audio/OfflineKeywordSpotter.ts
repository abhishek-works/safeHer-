import * as tf from '@tensorflow/tfjs';
import * as speechCommands from '@tensorflow-models/speech-commands';

export interface KeywordDetectionResult {
  keyword: string;
  confidence: number;
  allScores: { [word: string]: number };
}

export type KeywordCallback = (result: KeywordDetectionResult) => void;
export type StatusCallback = (status: 'LOADING' | 'READY' | 'LISTENING' | 'PAUSED' | 'ERROR', message?: string) => void;

export class OfflineKeywordSpotter {
  private recognizer: speechCommands.SpeechCommandRecognizer | null = null;
  private isListening = false;
  private onKeywordDetected: KeywordCallback | null = null;
  private onStatusChange: StatusCallback | null = null;
  private confidenceThreshold = 0.70;
  private lastDetectionTime = 0;
  private detectionCooldownMs = 750;

  constructor(threshold = 0.70) {
    this.confidenceThreshold = threshold;
  }

  async init(onStatus?: StatusCallback): Promise<boolean> {
    if (onStatus) this.onStatusChange = onStatus;
    this.updateStatus('LOADING', 'Loading offline acoustic neural model...');

    try {
      await tf.ready();
      console.log(`[OfflineKeywordSpotter] TensorFlow.js ready on backend: ${tf.getBackend()}`);

      this.recognizer = speechCommands.create('BROWSER_FFT');
      await this.recognizer.ensureModelLoaded();

      const words = this.recognizer.wordLabels();
      console.log('[OfflineKeywordSpotter] Loaded offline vocabulary:', words);

      this.updateStatus('READY', 'Offline neural acoustic model loaded.');
      return true;
    } catch (err: any) {
      console.warn('[OfflineKeywordSpotter] Model load warning:', err.message);
      this.updateStatus('ERROR', err.message || 'Failed to load offline speech model');
      return false;
    }
  }

  async startListening(
    onDetect: KeywordCallback,
    onStatus?: StatusCallback
  ): Promise<boolean> {
    this.onKeywordDetected = onDetect;
    if (onStatus) this.onStatusChange = onStatus;

    if (!this.recognizer) {
      const initialized = await this.init(onStatus);
      if (!initialized) return false;
    }

    try {
      this.isListening = true;
      this.updateStatus('LISTENING', 'Offline Acoustic AI Active — 100% Private & Network-Free');

      await this.recognizer!.listen(
        async (result: speechCommands.SpeechCommandRecognizerResult) => {
          if (!this.isListening || !this.recognizer) return;

          const scores = result.scores as Float32Array;
          const words = this.recognizer.wordLabels();
          const scoreMap: { [word: string]: number } = {};

          let maxScore = 0;
          let dominantWord = '';

          for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const score = scores[i] || 0;
            scoreMap[word] = score;

            if (score > maxScore) {
              maxScore = score;
              dominantWord = word;
            }
          }

          const now = Date.now();

          // Spot classified non-background keyword
          if (
            maxScore >= this.confidenceThreshold &&
            dominantWord !== '_background_noise_' &&
            dominantWord !== '_unknown_'
          ) {
            if (now - this.lastDetectionTime >= this.detectionCooldownMs) {
              this.lastDetectionTime = now;
              const displayWord = (dominantWord === 'stop' || dominantWord === 'help') ? 'HELP' : dominantWord.toUpperCase();

              console.log(`[OfflineKeywordSpotter] 🎯 Classified: ${displayWord} (Confidence: ${(maxScore * 100).toFixed(1)}%)`);

              if (this.onKeywordDetected) {
                this.onKeywordDetected({
                  keyword: displayWord,
                  confidence: maxScore,
                  allScores: scoreMap
                });
              }
            }
          }
        },
        {
          probabilityThreshold: this.confidenceThreshold,
          overlapFactor: 0.5,
          invokeCallbackOnNoiseAndUnknown: true
        }
      );

      return true;
    } catch (err: any) {
      console.error('[OfflineKeywordSpotter] Listening startup error:', err);
      this.isListening = false;
      this.updateStatus('ERROR', err.message || 'Microphone capture error');
      return false;
    }
  }

  async stopListening(): Promise<void> {
    this.isListening = false;
    if (this.recognizer && this.recognizer.isListening()) {
      try {
        await this.recognizer.stopListening();
      } catch (e) {}
    }
    this.updateStatus('PAUSED', 'Offline voice detection paused.');
  }

  private updateStatus(status: 'LOADING' | 'READY' | 'LISTENING' | 'PAUSED' | 'ERROR', message?: string) {
    if (this.onStatusChange) {
      this.onStatusChange(status, message);
    }
  }
}

export const offlineKeywordSpotter = new OfflineKeywordSpotter();
