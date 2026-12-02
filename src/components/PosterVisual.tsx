import React, { useState } from 'react';
import { VisualTheme } from '../types/anime';

interface PosterVisualProps {
  title: string;
  nativeTitle: string;
  image?: string;
  visualTheme: VisualTheme;
  className?: string;
}

export const PosterVisual: React.FC<PosterVisualProps> = ({
  title,
  nativeTitle,
  image,
  visualTheme,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const { primary, secondary, accent, motif } = visualTheme;

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-4 select-none ${className}`}
      style={{
        background: `linear-gradient(155deg, ${secondary} 0%, ${primary} 72%, #0A0B0F 100%)`,
      }}
    >
      {/* Bespoke geometric anime key-art motif */}
      <svg
        viewBox="0 0 300 400"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${motif}-${title.length}`} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.38" />
            <stop offset="100%" stopColor={primary} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#glow-${motif}-${title.length})`} />

        {motif === 'moon' && (
          <>
            <circle cx="150" cy="135" r="74" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" strokeOpacity="0.5" />
            <path d="M55 270 L150 220 L245 270" stroke="#F5F5F7" strokeOpacity="0.25" strokeWidth="3" fill="none" />
            <path d="M75 292 L225 292 M105 270 L105 340 M195 270 L195 340" stroke="#F5F5F7" strokeOpacity="0.2" strokeWidth="2.5" fill="none" />
          </>
        )}

        {motif === 'blade' && (
          <>
            <line x1="40" y1="310" x2="265" y2="75" stroke={accent} strokeWidth="3" strokeOpacity="0.85" />
            <line x1="65" y1="325" x2="255" y2="128" stroke="#F5F5F7" strokeWidth="1" strokeOpacity="0.3" />
            <circle cx="195" cy="145" r="48" stroke={accent} strokeWidth="1" strokeDasharray="6 6" fill="none" strokeOpacity="0.4" />
          </>
        )}

        {motif === 'crystal' && (
          <>
            <polygon points="150,58 214,142 150,248 86,142" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.5" strokeOpacity="0.65" />
            <polygon points="150,92 184,142 150,206 116,142" fill="none" stroke="#F5F5F7" strokeWidth="1" strokeOpacity="0.35" />
            <line x1="40" y1="286" x2="260" y2="286" stroke="#F5F5F7" strokeOpacity="0.18" strokeWidth="1" />
          </>
        )}

        {motif === 'sakura' && (
          <>
            <circle cx="150" cy="148" r="64" fill={accent} fillOpacity="0.15" />
            <path d="M20 265 Q150 220 280 265" stroke={accent} strokeOpacity="0.4" strokeWidth="1.5" fill="none" />
            <path d="M20 288 Q150 245 280 288" stroke="#F5F5F7" strokeOpacity="0.2" strokeWidth="1" fill="none" />
            <circle cx="95" cy="110" r="4" fill={accent} fillOpacity="0.7" />
            <circle cx="208" cy="96" r="3" fill={accent} fillOpacity="0.6" />
            <circle cx="182" cy="176" r="5" fill={accent} fillOpacity="0.5" />
          </>
        )}

        {motif === 'court' && (
          <>
            <rect x="44" y="84" width="212" height="172" rx="4" fill="none" stroke="#F5F5F7" strokeOpacity="0.2" strokeWidth="1.5" />
            <line x1="44" y1="170" x2="256" y2="170" stroke={accent} strokeOpacity="0.6" strokeWidth="2" />
            <circle cx="150" cy="170" r="34" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />
          </>
        )}

        {motif === 'tea' && (
          <>
            <circle cx="150" cy="155" r="58" fill={accent} fillOpacity="0.14" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
            <path d="M120 128 Q130 105 122 86" stroke="#F5F5F7" strokeOpacity="0.3" strokeWidth="1.5" fill="none" />
            <path d="M150 120 Q160 96 152 76" stroke="#F5F5F7" strokeOpacity="0.3" strokeWidth="1.5" fill="none" />
            <path d="M180 128 Q190 105 182 86" stroke="#F5F5F7" strokeOpacity="0.3" strokeWidth="1.5" fill="none" />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium tracking-wide text-white/60">
        <span className="truncate">{nativeTitle}</span>
      </div>

      <div className="relative z-10 mt-auto pt-8">
        <div
          className="mb-2 h-0.5 w-8 rounded-full"
          style={{ backgroundColor: accent }}
        />
        <p className="font-display text-base font-semibold leading-snug text-white line-clamp-3">
          {title}
        </p>
      </div>
    </div>
  );
};
