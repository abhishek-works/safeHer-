import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, CameraOff, RefreshCw, Maximize2, Minimize2, Eye, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from './StatusBadge';

interface CameraStreamProps {
  onAIFeedback?: (risk: any) => void;
  latitude?: number;
  longitude?: number;
}

export const CameraStream: React.FC<CameraStreamProps> = ({ onAIFeedback, latitude, longitude }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [fps, setFps] = useState<number>(0);
  const [aiStatus, setAIStatus] = useState<'ONLINE' | 'ANALYZING' | 'OFFLINE'>('ONLINE');
  const [riskData, setRiskData] = useState<{ riskLevel: string; riskScore: number; reasonCodes: string[] } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }

    setPermissionDenied(false);
    setErrorMessage(null);

    const constraintsList: MediaStreamConstraints[] = [
      { video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode }, audio: false },
      { video: { facingMode }, audio: false },
      { video: true, audio: false }
    ];

    let stream: MediaStream | null = null;
    for (const constraints of constraintsList) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (stream) break;
      } catch (e: any) {
        console.warn('Camera constraint attempt failed:', constraints, e.message);
      }
    }

    if (stream && videoRef.current) {
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current?.play().catch(e => console.warn('Video play error:', e));
      };
      setIsActive(true);
      setPermissionDenied(false);
    } else {
      setIsActive(false);
      setPermissionDenied(true);
      setErrorMessage('Camera permission not granted or device not available.');
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [startCamera]);

  useEffect(() => {
    let frameCount = 0;
    const fpsTimer = setInterval(() => {
      setFps(frameCount);
      frameCount = 0;
    }, 1000);

    const aiInterval = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;
      frameCount += 1;

      try {
        setAIStatus('ANALYZING');
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 120;
        const ctx = canvas.getContext('2d');
        if (ctx && videoRef.current) {
          ctx.drawImage(videoRef.current, 0, 0, 160, 120);
        }
        const snapshotBase64 = canvas.toDataURL('image/jpeg', 0.5);

        const res = await api.sendVisionFrame({
          imageBase64: snapshotBase64,
          telemetry: { fps: 30, lux: 70 },
          latitude,
          longitude
        });

        if (res.success && res.data) {
          setRiskData({
            riskLevel: res.data.riskLevel,
            riskScore: res.data.riskScore,
            reasonCodes: res.data.reasonCodes
          });
          setAIStatus('ONLINE');
          if (onAIFeedback) onAIFeedback(res.data);
        }
      } catch (err) {
        setAIStatus('OFFLINE');
      }
    }, 2000);

    return () => {
      clearInterval(fpsTimer);
      clearInterval(aiInterval);
    };
  }, [latitude, longitude, onAIFeedback]);

  const toggleCameraFacing = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between overflow-hidden transition-all ${
        isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : 'w-full h-72'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-blue-700" />
          <h4 className="text-xs font-bold text-slate-800">Visual AI Surveillance</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusBadge status={isActive ? 'ONLINE' : 'STANDBY'} size="sm" />
          {isActive && (
            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              {fps} FPS
            </span>
          )}
          <button
            onClick={toggleCameraFacing}
            className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition"
            title="Switch camera"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Expand'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Video Content / Fallback */}
      <div className="relative flex-1 bg-slate-900 overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${isActive ? 'block' : 'hidden'} ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />

        {!isActive && (
          <div className="p-4 text-center space-y-2 max-w-xs text-white">
            <CameraOff className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-semibold text-slate-200">
              {errorMessage || 'Camera stream is currently in standby.'}
            </p>
            <button
              onClick={startCamera}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition shadow-sm"
            >
              Enable Camera Feed
            </button>
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-medium text-[11px]">Assessment:</span>
          <StatusBadge status={riskData?.riskLevel || 'LOW'} label={riskData?.riskLevel ? `Risk: ${riskData.riskLevel} (${riskData.riskScore}%)` : 'Normal Ambient'} />
        </div>
        {riskData?.reasonCodes && riskData.reasonCodes.length > 0 && (
          <span className="text-[11px] text-slate-600 font-mono truncate max-w-[180px]">
            {riskData.reasonCodes.join(', ')}
          </span>
        )}
      </div>
    </div>
  );
};
