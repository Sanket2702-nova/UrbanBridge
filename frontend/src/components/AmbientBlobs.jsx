import React from 'react';

const BLOBS = [
  {
    className:
      'top-[-12%] left-[-10%] w-[52%] h-[52%] bg-gradient-to-br from-orange-500/45 via-amber-500/20 to-transparent blur-[75px] animate-liquid',
  },
  {
    className:
      'bottom-[-12%] right-[-10%] w-[52%] h-[52%] bg-gradient-to-tr from-emerald-500/40 via-teal-500/20 to-transparent blur-[80px] animate-liquid-slow',
  },
  {
    className:
      'top-[12%] right-[6%] w-[38%] h-[38%] bg-gradient-to-bl from-amber-400/35 to-transparent blur-[65px] animate-liquid-fast',
  },
  {
    className:
      'bottom-[-8%] left-[8%] w-[40%] h-[40%] bg-gradient-to-tr from-teal-500/35 via-cyan-500/15 to-transparent blur-[75px] animate-liquid',
    style: { animationDelay: '-6s' },
  },
  {
    className:
      'top-[38%] left-[-6%] w-[34%] h-[34%] bg-gradient-to-r from-orange-600/35 via-rose-500/15 to-transparent blur-[70px] animate-liquid-fast',
    style: { animationDelay: '-4s' },
  },
  {
    className:
      'top-[48%] right-[22%] w-[32%] h-[32%] bg-gradient-to-tl from-emerald-400/30 via-cyan-400/15 to-transparent blur-[70px] animate-liquid-slow',
    style: { animationDelay: '-10s' },
  },
  {
    className:
      'top-[24%] left-[34%] w-[28%] h-[28%] bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-transparent blur-[75px] animate-liquid',
    style: { animationDelay: '-12s' },
  },
];

export default function AmbientBlobs() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {BLOBS.map((blob, index) => (
        <div
          key={index}
          className={`absolute ${blob.className}`}
          style={blob.style}
        />
      ))}
    </div>
  );
}
