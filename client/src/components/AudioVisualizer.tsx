import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Radio,
  ShieldAlert,
  AlertTriangle,
  Volume2,
  Play,
  RotateCcw,
  ShieldCheck,
  Lock,
  Cpu,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from './StatusBadge';
import { offlineKeywordSpotter, KeywordDetectionResult } from '../services/audio/OfflineKeywordSpotter';

interface AudioVisualizerProps {
  latitude?: number;
  longitude?: number;
  onAutoEmergencyTriggered?: () => void;
}

const SLIDING_WINDOW_MS = 15000;
const REQUIRED_MATCH_COUNT = 3;
const INCIDENT_COOLDOWN_MS = 30000;

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  latitude,
  longitude,
  onAutoEmergencyTriggered
}) => {
  const [isListening, setIsListening] = useState(false);
  const [modelStatus, setModelStatus] = useState<'LOADING' | 'READY' | 'LISTENING' | 'PAUSED' | 'ERROR'>('LOADING');
  const [statusMessage, setStatusMessage] = useState<string>('Loading offline acoustic neural model...');
  const [volumeLevel, setVolumeLevel] = useState<number>(0);
  const [distressCount, setDistressCount] = useState<number>(0);
  const [lastDetection, setLastDetection] = useState<{ keyword: string; confidence: number } | null>(null);
  const [isPulseActive, setIsPulseActive] = useState(false);
  const [spectrumBars, setSpectrumBars] = useState<number[]>(new Array(16).fill(6));
  const [emergencyFired, setEmergencyFired] = useState(false);

  // Persistent refs
  const matchTimestampsRef = useRef<number[]>([]);
  const lastIncidentTimeRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Prune sliding window
  const pruneAndGetCount = useCallback(() => {
    const now = Date.now();
    const windowStart = now - SLIDING_WINDOW_MS;
    matchTimestampsRef.current = matchTimestampsRef.current.filter(ts => ts >= windowStart);
    const count = matchTimestampsRef.current.length;
    setDistressCount(count);
    return count;
  }, []);

  // Sliding window tick
  useEffect(() => {
    const timer = setInterval(() => {
      pruneAndGetCount();
    }, 1000);
    return () => clearInterval(timer);
  }, [pruneAndGetCount]);

  // Dispatch emergency SOS trigger
  const triggerAudioSOS = useCallback(async (count: number, keyword: string, confidence: number) => {
    const now = Date.now();
    if (now - lastIncidentTimeRef.current < INCIDENT_COOLDOWN_MS) {
      console.log('[AcousticAI] SOS trigger in cooldown. Skipping duplicate dispatch.');
      return;
    }
    lastIncidentTimeRef.current = now;
    setEmergencyFired(true);

    console.warn(`[AcousticAI] 🚨 3x OFFLINE HELP DETECTED -> DISPATCHING REAL SOS INCIDENT (Count: ${count}/3, Confidence: ${(confidence * 100).toFixed(0)}%)`);

    try {
      await api.sendAudioStream({
        transcript: `Offline Acoustic Detection: ${keyword}`,
        detectedPhrase: keyword.toUpperCase(),
        rmsVolume: 0.88,
        latitude,
        longitude
      });

      if (onAutoEmergencyTriggered) {
        onAutoEmergencyTriggered();
      }
    } catch (err: any) {
      console.error('[AcousticAI] SOS Dispatch error:', err);
    }

    setTimeout(() => setEmergencyFired(false), 8000);
  }, [latitude, longitude, onAutoEmergencyTriggered]);

  // Handle incoming offline keyword classification
  const handleKeywordDetection = useCallback((res: KeywordDetectionResult) => {
    const now = Date.now();
    matchTimestampsRef.current.push(now);

    const count = pruneAndGetCount();
    setLastDetection({ keyword: res.keyword, confidence: res.confidence });
    setIsPulseActive(true);
    setTimeout(() => setIsPulseActive(false), 800);

    console.log(`[AcousticAI] Offline Spotter Match: "${res.keyword}" (${(res.confidence * 100).toFixed(1)}%) | 15s Window: ${count}/${REQUIRED_MATCH_COUNT}`);

    api.sendAudioStream({
      transcript: `Spoken Distress: ${res.keyword}`,
      detectedPhrase: res.keyword.toUpperCase(),
      rmsVolume: 0.88,
      latitude,
      longitude
    }).catch(e => console.warn('[AcousticAI] Audio telemetry sync warning:', e.message));

    if (count >= REQUIRED_MATCH_COUNT) {
      triggerAudioSOS(count, res.keyword, res.confidence);
    }
  }, [pruneAndGetCount, latitude, longitude, triggerAudioSOS]);

  // Start Offline Listener and Ambient Equalizer
  const startMonitoring = useCallback(async () => {
    setModelStatus('LOADING');
    setStatusMessage('Initializing offline acoustic model...');

    // 1. Start Offline TensorFlow.js Keyword Spotter
    const success = await offlineKeywordSpotter.startListening(
      handleKeywordDetection,
      (status, msg) => {
        setModelStatus(status);
        if (msg) setStatusMessage(msg);
      }
    );

    if (success) {
      setIsListening(true);
    }

    // 2. Start Web Audio Visualizer FFT Equalizer
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      streamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVisuals = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const val = dataArray[i * 2] || 0;
          bars.push(Math.max(6, Math.round((val / 255) * 100)));
          sum += val;
        }
        setSpectrumBars(bars);
        setVolumeLevel(Math.min(100, Math.round((sum / (16 * 255)) * 100)));

        animFrameRef.current = requestAnimationFrame(updateVisuals);
      };
      updateVisuals();
    } catch (err: any) {
      console.warn('[AcousticAI] Web Audio FFT Equalizer warning:', err.message);
    }
  }, [handleKeywordDetection]);

  // Stop monitoring
  const stopMonitoring = useCallback(async () => {
    setIsListening(false);
    await offlineKeywordSpotter.stopListening();

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
  }, []);

  // Mount/Unmount lifecycle
  useEffect(() => {
    startMonitoring();
    return () => {
      stopMonitoring();
    };
  }, [startMonitoring, stopMonitoring]);

  // Manual Simulation Handlers (For Instant Testing)
  const simulateKeyword = (kw: string) => {
    handleKeywordDetection({
      keyword: kw.toUpperCase(),
      confidence: 0.94,
      allScores: { [kw]: 0.94 }
    });
  };

  const simulateTripleHelpSOS = () => {
    simulateKeyword('HELP');
    setTimeout(() => simulateKeyword('HELP'), 200);
    setTimeout(() => simulateKeyword('HELP'), 400);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between min-h-[320px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h4 className="text-xs font-bold text-slate-900">Offline Acoustic AI</h4>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                100% Offline
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Local in-browser neural keyword spotter (No cloud dependency)</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            status={
              modelStatus === 'LISTENING'
                ? 'ONLINE'
                : modelStatus === 'LOADING'
                ? 'ANALYZING'
                : 'STANDBY'
            }
            label={
              modelStatus === 'LISTENING'
                ? 'Online (Offline AI)'
                : modelStatus === 'LOADING'
                ? 'Loading Model...'
                : 'Standby'
            }
            size="sm"
          />
          <span
            className={`text-xs font-mono px-2 py-0.5 rounded border transition-all duration-300 ${
              isPulseActive || distressCount > 0
                ? 'bg-red-50 text-red-800 border-red-300 font-bold scale-105 shadow-sm'
                : 'bg-slate-100 text-slate-600 border-slate-200 font-semibold'
            }`}
          >
            {distressCount} / 3 Signal{distressCount !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Emergency Active Alert Banner */}
      {emergencyFired && (
        <div className="my-1.5 p-2 rounded-lg bg-red-600 text-white text-xs font-bold text-center flex items-center justify-center gap-1.5 animate-pulse shadow-sm">
          <ShieldAlert className="w-4 h-4" />
          3x Offline Spoken Distress Recognized — Dispatching Emergency SOS!
        </div>
      )}

      {/* Permission Blocked Banner */}
      {modelStatus === 'ERROR' && (
        <div className="my-1.5 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-red-800">
            <Lock className="w-3.5 h-3.5 text-red-700" />
            <span>Microphone Permission Blocked</span>
          </div>
          <p className="text-[11px] text-slate-600">
            Please allow microphone access in your browser address bar to enable offline acoustic distress detection.
          </p>
        </div>
      )}

      {/* Dynamic 16-Bar FFT Equalizer */}
      <div className="py-2">
        <div className="h-10 flex items-end justify-between gap-1.5 px-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
          {spectrumBars.map((height, idx) => (
            <div
              key={idx}
              className={`flex-1 rounded-t transition-all duration-75 ${
                isPulseActive
                  ? 'bg-red-600'
                  : height > 60
                  ? 'bg-red-500'
                  : height > 25
                  ? 'bg-blue-600'
                  : 'bg-slate-300'
              }`}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-1 px-1">
          <span>Mic Audio: {volumeLevel}%</span>
          <span>Sliding Window: 15s</span>
          <span className="font-semibold text-slate-700">Trigger: 3x &quot;HELP&quot;</span>
        </div>
      </div>

      {/* Offline Neural Classification Panel */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium flex items-center gap-1">
              <Radio className={`w-3 h-3 ${modelStatus === 'LISTENING' ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
              Neural Acoustic Spotter:
            </span>
            <span className="text-[10px] font-mono font-semibold text-slate-500">
              Engine: <strong className={modelStatus === 'LISTENING' ? 'text-emerald-700' : 'text-blue-700'}>TF.js Offline</strong>
            </span>
          </div>

          <div className="text-xs text-slate-900 font-mono bg-white p-2 rounded border border-slate-200 min-h-[28px] flex items-center justify-between">
            {lastDetection ? (
              <>
                <span className="font-bold text-slate-900">
                  Detected: <span className="text-red-600">&quot;{lastDetection.keyword}&quot;</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                  {(lastDetection.confidence * 100).toFixed(0)}% Confidence
                </span>
              </>
            ) : (
              <span className="text-slate-400 italic">
                {modelStatus === 'LISTENING'
                  ? 'Listening locally... Speak "Help" or "Stop" to trigger'
                  : statusMessage}
              </span>
            )}
          </div>

          {lastDetection && (
            <div className="text-[11px] text-emerald-800 font-medium flex items-center justify-between pt-0.5">
              <span>Status: <strong className="text-emerald-900">Active Keyword Match</strong></span>
              <span className="text-[10px] text-slate-500 font-mono">Signals in 15s: {distressCount}/3</span>
            </div>
          )}
        </div>

        {/* Action & Simulation Bar */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {!isListening ? (
            <button
              onClick={startMonitoring}
              className="flex-1 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition shadow-sm"
            >
              Start Offline Voice AI
            </button>
          ) : (
            <button
              onClick={stopMonitoring}
              className="py-1 px-2.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold transition"
            >
              Pause Mic
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => simulateKeyword('HELP')}
              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-semibold transition flex items-center gap-1"
              title="Simulate speaking 1x 'help'"
            >
              <Play className="w-3 h-3 text-blue-700" />
              +1 &quot;Help&quot;
            </button>

            <button
              type="button"
              onClick={simulateTripleHelpSOS}
              className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[11px] font-bold transition flex items-center gap-1"
              title="Simulate speaking 3x 'help' to trigger SOS"
            >
              <ShieldAlert className="w-3 h-3 text-red-600" />
              Simulate 3x SOS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
