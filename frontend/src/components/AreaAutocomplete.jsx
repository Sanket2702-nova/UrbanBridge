import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

function extractAreaLabel(item) {
  const addr = item.address || {};
  const primary =
    addr.suburb ||
    addr.neighbourhood ||
    addr.quarter ||
    addr.city_district ||
    addr.town ||
    addr.village ||
    addr.city ||
    addr.county ||
    (item.display_name || '').split(',')[0].trim();

  const city = addr.city || addr.town || addr.state_district || addr.county || '';
  const state = addr.state || '';
  const subtitle = [city && city !== primary ? city : '', state].filter(Boolean).join(', ');

  return { primary, subtitle };
}

export default function AreaAutocomplete({
  value,
  onChange,
  placeholder = 'Search any city, area, ward, or PIN in India...',
  className = 'py-2.5 px-3 rounded-xl glass-input text-xs w-full',
  dropdownClassName = 'w-full',
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const wrapperRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const query = (value || '').trim();
    clearTimeout(timerRef.current);

    if (!open || query.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=8&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        if (cancelled) return;

        const seen = new Set();
        const items = (Array.isArray(data) ? data : [])
          .map((item) => extractAreaLabel(item))
          .filter((item) => {
            if (!item.primary) return false;
            const key = `${item.primary.toLowerCase()}|${item.subtitle.toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        setResults(items);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
    };
  }, [value, open]);

  return (
    <div ref={wrapperRef} className="relative">
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={className}
      />
      {loading && (
        <Loader2 className="w-3.5 h-3.5 text-orange-400 animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}

      {open && (value || '').trim().length >= 2 && (results.length > 0 || !loading) && (
        <div
          className={`absolute left-0 top-full mt-1 z-50 max-h-60 overflow-y-auto rounded-xl bg-[#141C19] border border-white/15 shadow-2xl ${dropdownClassName}`}
        >
          {results.length > 0 ? (
            results.map((item, idx) => (
              <button
                key={`${item.primary}-${idx}`}
                type="button"
                onClick={() => {
                  onChange(item.primary);
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-white/10 transition-colors flex items-start gap-2 border-b border-white/5 last:border-b-0"
              >
                <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{item.primary}</p>
                  {item.subtitle && (
                    <p className="text-[10px] text-slate-400 truncate">{item.subtitle}</p>
                  )}
                </div>
              </button>
            ))
          ) : (
            <p className="px-3 py-2 text-[11px] text-slate-400">
              No matches found — press Enter or keep typing to use custom area.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
