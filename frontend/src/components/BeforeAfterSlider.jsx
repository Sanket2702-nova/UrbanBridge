import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export default function BeforeAfterSlider({ beforeSrc, afterSrc, alt = 'Before and after comparison' }) {
  const [position, setPosition] = useState(50);

  if (!beforeSrc || !afterSrc) return null;

  return (
    <div className="relative w-full h-48 rounded-xl overflow-hidden border border-emerald-500/30 bg-[#141C19] select-none">
      {/* After image (base layer) */}
      <img
        src={afterSrc}
        alt={`${alt} - after`}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Before image (clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={`${alt} - before`}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      {/* Labels */}
      <span className="absolute top-2.5 left-2.5 py-0.5 px-2 rounded-md bg-black/65 text-[10px] font-bold uppercase tracking-wider text-orange-300 border border-white/10 pointer-events-none">
        Before
      </span>
      <span className="absolute top-2.5 right-2.5 py-0.5 px-2 rounded-md bg-black/65 text-[10px] font-bold uppercase tracking-wider text-emerald-300 border border-white/10 pointer-events-none">
        After
      </span>

      {/* Divider line & handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-slate-950/85 border-2 border-white text-white flex items-center justify-center shadow-xl">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>

      {/* Accessible range input driving the slider */}
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label="Compare before and after photos"
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
      />
    </div>
  );
}
