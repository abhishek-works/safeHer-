import React from 'react';
import { AlertTriangle, CheckCircle, Clock, Shield, ShieldAlert, Radio, UserCheck, ShieldCheck } from 'lucide-react';

export type BadgeType =
  | 'CREATED'
  | 'ACKNOWLEDGED'
  | 'DISPATCHED'
  | 'RESPONDING'
  | 'RESOLVED'
  | 'CANCELLED'
  | 'CRITICAL'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'ONLINE'
  | 'STANDBY'
  | 'ANALYZING'
  | 'OFFLINE'
  | 'VERIFIED'
  | 'PENDING'
  | 'SENT'
  | string;

interface StatusBadgeProps {
  status: BadgeType;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = 'sm', className = '' }) => {
  const normStatus = (status || '').toUpperCase();
  const text = label || normStatus;

  // Semantic styles mapping
  let config = {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    icon: <Clock className="w-3 h-3 text-slate-500" />
  };

  switch (normStatus) {
    case 'CRITICAL':
    case 'SOS':
    case 'EMERGENCY':
      config = {
        bg: 'bg-red-50',
        text: 'text-red-800 font-bold',
        border: 'border-red-300',
        icon: <ShieldAlert className="w-3 h-3 text-red-600" />
      };
      break;

    case 'HIGH':
    case 'DISPATCHED':
      config = {
        bg: 'bg-blue-50',
        text: 'text-blue-800 font-semibold',
        border: 'border-blue-300',
        icon: <Radio className="w-3 h-3 text-blue-600" />
      };
      break;

    case 'MEDIUM':
    case 'ACKNOWLEDGED':
    case 'RESPONDING':
    case 'PENDING':
    case 'ANALYZING':
      config = {
        bg: 'bg-amber-50',
        text: 'text-amber-800 font-semibold',
        border: 'border-amber-300',
        icon: <Clock className="w-3 h-3 text-amber-600" />
      };
      break;

    case 'LOW':
    case 'RESOLVED':
    case 'VERIFIED':
    case 'ONLINE':
    case 'SAFE':
    case 'SENT':
      config = {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800 font-semibold',
        border: 'border-emerald-300',
        icon: <CheckCircle className="w-3 h-3 text-emerald-600" />
      };
      break;

    case 'STANDBY':
    case 'OFFLINE':
    case 'CANCELLED':
      config = {
        bg: 'bg-slate-100',
        text: 'text-slate-600 font-medium',
        border: 'border-slate-300',
        icon: <Shield className="w-3 h-3 text-slate-500" />
      };
      break;
  }

  const paddingClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border ${config.bg} ${config.text} ${config.border} ${paddingClass} uppercase tracking-wider font-mono ${className}`}
    >
      {config.icon}
      <span>{text}</span>
    </span>
  );
};
