import React, { useState, useRef, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, ShieldCheck } from 'lucide-react';

interface SOSButtonProps {
  onTriggerSOS: () => void;
  isTriggering?: boolean;
  disabled?: boolean;
}

export const SOSButton: React.FC<SOSButtonProps> = ({
  onTriggerSOS,
  isTriggering = false,
  disabled = false
}) => {
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 100
  const [secondsRemaining, setSecondsRemaining] = useState(3);
  const [cancelFeedback, setCancelFeedback] = useState(false);

  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const HOLD_DURATION_MS = 3000;

  const startHold = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (disabled || isTriggering) return;

    setIsHolding(true);
    setCancelFeedback(false);
    startTimeRef.current = Date.now();

    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const progress = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setHoldProgress(progress);

      const remaining = Math.max(1, Math.ceil((HOLD_DURATION_MS - elapsed) / 1000));
      setSecondsRemaining(remaining);

      if (elapsed >= HOLD_DURATION_MS) {
        clearInterval(holdIntervalRef.current!);
        holdIntervalRef.current = null;
        setIsHolding(false);
        setHoldProgress(0);
        onTriggerSOS();
      }
    }, 50);
  };

  const cancelHold = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
      if (isHolding) {
        setCancelFeedback(true);
        setTimeout(() => setCancelFeedback(false), 2000);
      }
    }
    setIsHolding(false);
    setHoldProgress(0);
    setSecondsRemaining(3);
  };

  useEffect(() => {
    return () => {
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    };
  }, []);

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (holdProgress / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center my-6 select-none">
      {/* SOS Button Container */}
      <div className="relative w-56 h-56 flex items-center justify-center">
        {/* Progress SVG Ring */}
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke="#E2E8F0"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke="#DC2626"
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-75"
          />
        </svg>

        {/* Action Button */}
        <button
          onMouseDown={startHold}
          onMouseUp={cancelHold}
          onMouseLeave={cancelHold}
          onTouchStart={startHold}
          onTouchEnd={cancelHold}
          onTouchCancel={cancelHold}
          disabled={disabled || isTriggering}
          className={`relative w-44 h-44 rounded-full flex flex-col items-center justify-center text-white font-bold transition-transform shadow-md focus:outline-none focus:ring-4 focus:ring-red-200 ${
            disabled
              ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
              : isHolding
              ? 'bg-red-700 scale-95'
              : 'bg-red-600 hover:bg-red-700 active:scale-95'
          }`}
          aria-label="Emergency SOS button: Press and hold for 3 seconds to alert police and contacts"
        >
          <ShieldAlert className="w-10 h-10 mb-1" />
          <span className="text-2xl font-extrabold tracking-wider">
            {isHolding ? `${secondsRemaining}s` : 'SOS'}
          </span>
          <span className="text-[11px] font-medium tracking-normal text-red-100 mt-0.5">
            {isHolding ? 'Hold to confirm' : 'Hold to alert'}
          </span>
        </button>
      </div>

      {/* Helper & Feedback Text */}
      <div className="mt-3 text-center min-h-[24px]">
        {cancelFeedback ? (
          <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200 inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Alert cancelled (released before 3s)
          </span>
        ) : isHolding ? (
          <span className="text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-1 rounded border border-red-200">
            Keep holding for {secondsRemaining} second{secondsRemaining > 1 ? 's' : ''}...
          </span>
        ) : disabled ? (
          <span className="text-xs text-slate-500 font-medium">
            Active emergency in progress
          </span>
        ) : (
          <span className="text-xs text-slate-600 font-medium">
            Press and hold for 3 seconds to alert Police &amp; Family
          </span>
        )}
      </div>
    </div>
  );
};
