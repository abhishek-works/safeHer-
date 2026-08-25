import React from 'react';

// Official Institutional SafeHer Brand Shield Logo
export const SafeHerBrandLogo: React.FC<{ className?: string; size?: number }> = ({ className = 'w-8 h-8', size = 32 }) => {
  return (
    <div className={`relative flex items-center justify-center flex-shrink-0 ${className}`}>
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Deep Institutional Blue Shield with crisp border */}
        <path
          d="M32 4L10 14V30C10 44 19.5 54.5 32 60C44.5 54.5 54 44 54 30V14L32 4Z"
          fill="#1E3A8A"
        />
        {/* Inner Shield Accent */}
        <path
          d="M32 8L14 16.5V29.5C14 41.5 22 50.5 32 55.5C42 50.5 50 41.5 50 29.5V16.5L32 8Z"
          fill="#1D4ED8"
        />
        {/* Central Safety Star & Emblem */}
        <path
          d="M32 20L34.5 27.5L42 27.5L36 32L38.5 39.5L32 35L25.5 39.5L28 32L22 27.5L29.5 27.5L32 20Z"
          fill="#FFFFFF"
        />
        <circle cx="32" cy="46" r="2.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
};

// Official Role Icons: Clean Lucide-compatible vector icons
export const WomanPersonaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <circle cx="12" cy="9" r="3" />
      <path d="M8 17c0-2.2 1.8-4 4-4s4 1.8 4 4" />
    </svg>
  );
};

export const PolicePersonaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 2l7.5 3.5v6.2c0 5-3.2 9.5-7.5 10.8C7.7 21.2 4.5 16.7 4.5 11.7V5.5L12 2z" />
      <path d="M12 7l1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.5-3 1.5.5-3.5-2.5-2.5 3.5-.5L12 7z" fill="currentColor" />
    </svg>
  );
};

export const FamilyPersonaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
};

export const AdminPersonaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
      <circle cx="7" cy="8" r="1" fill="currentColor" />
      <path d="M11 8h6M7 12h10" />
    </svg>
  );
};
