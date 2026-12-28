import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HelpCircle, Flame, Filter } from 'lucide-react';

const STATUS_COLORS = {
  resolved: '#10b981',
  assigned: '#f59e0b',
  'in-progress': '#f59e0b',
  pending: '#ef4444',
};

const PRIORITY_WEIGHT = { critical: 4, high: 3, medium: 2, low: 1 };

export default function MapModule({ complaints }) {
  const [selectedPin, setSelectedPin] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showHeatmap, setShowHeatmap] = useState(true);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const heatmapLayerRef = useRef(null);

  const categories = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.category).filter(Boolean))).sort(),
    [complaints]
  );

  const filteredComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
        return true;
      }),
    [complaints, statusFilter, categoryFilter]
  );

  const hotspots = useMemo(() => {
    const groups = new Map();
    filteredComplaints.forEach((c) => {
      const lat = Number(c.location?.latitude);
      const lng = Number(c.location?.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;
      // ~1km grid cell key for hotspot clustering
      const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
      const existing = groups.get(key) || {
        key,
        lat: 0,
        lng: 0,
        count: 0,
        weight: 0,
        area: (c.location?.address || '').split(',')[0] || 'Zone',
      };
      existing.lat += lat;
      existing.lng += lng;
      existing.count += 1;
      existing.weight += PRIORITY_WEIGHT[c.priority] || 1;
      groups.set(key, existing);
    });
    return Array.from(groups.values())
      .map((g) => ({ ...g, lat: g.lat / g.count, lng: g.lng / g.count }))
      .sort((a, b) => b.weight - a.weight || b.count - a.count);
  }, [filteredComplaints]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [19.076, 72.877],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    heatmapLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      heatmapLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const markerLayer = markersLayerRef.current;
    const heatLayer = heatmapLayerRef.current;
    if (!map || !markerLayer || !heatLayer) return;

    markerLayer.clearLayers();
    heatLayer.clearLayers();
    const coords = [];

    if (showHeatmap) {
      hotspots.forEach((h) => {
        const intensity = Math.min(1, h.weight / 8);
        const color = intensity >= 0.7 ? '#ef4444' : intensity >= 0.4 ? '#f97316' : '#facc15';
        L.circle([h.lat, h.lng], {
          radius: 450 + h.count * 250,
          color,
          weight: 0,
          fillColor: color,
          fillOpacity: 0.12 + intensity * 0.2,
          interactive: false,
        }).addTo(heatLayer);
        L.circle([h.lat, h.lng], {
          radius: 180 + h.count * 90,
          color,
          weight: 1,
          fillColor: color,
          fillOpacity: 0.18 + intensity * 0.22,
          interactive: false,
        }).addTo(heatLayer);
      });
    }

    filteredComplaints.forEach((c) => {
      const lat = Number(c.location?.latitude);
      const lng = Number(c.location?.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      coords.push([lat, lng]);
      const color = STATUS_COLORS[c.status] || STATUS_COLORS.pending;

      const marker = L.circleMarker([lat, lng], {
        radius: 8 + Math.min(6, (c.upvotes || 0)),
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      marker.bindTooltip(`${c.title} (${c.category})`, { direction: 'top' });
      marker.on('click', () => {
        setSelectedPin(c);
        map.panTo([lat, lng], { animate: true });
      });

      marker.addTo(markerLayer);
    });

    if (coords.length > 1) {
      map.fitBounds(coords, { padding: [40, 40], maxZoom: 14 });
    } else if (coords.length === 1) {
      map.setView(coords[0], 14);
    }
  }, [filteredComplaints, hotspots, showHeatmap]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
      <div className="lg:col-span-2 p-6 rounded-2xl glass-dark flex flex-col gap-4 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h4 className="font-display font-semibold text-white">Spatial Grievances GPS Mapping</h4>
          <div className="flex items-center gap-3 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 bg-red-500 rounded-full"></span>Pending
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 bg-amber-500 rounded-full"></span>Assigned
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>Resolved
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-3 rounded-lg glass-input text-xs"
          >
            <option value="all" className="bg-[#141C19] text-white">All Statuses</option>
            <option value="pending" className="bg-[#141C19] text-white">Pending</option>
            <option value="assigned" className="bg-[#141C19] text-white">Assigned</option>
            <option value="in-progress" className="bg-[#141C19] text-white">In Progress</option>
            <option value="resolved" className="bg-[#141C19] text-white">Resolved</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-3 rounded-lg glass-input text-xs capitalize"
          >
            <option value="all" className="bg-[#141C19] text-white">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-[#141C19] text-white capitalize">{cat}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowHeatmap((prev) => !prev)}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ml-auto ${
              showHeatmap
                ? 'bg-orange-500/20 border-orange-400/40 text-orange-300'
                : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {showHeatmap ? 'Heatmap On' : 'Heatmap Off'}
          </button>
        </div>

        <div
          ref={mapContainerRef}
          className="h-96 w-full rounded-xl overflow-hidden border border-white/10 shadow-inner z-0"
        />

        {hotspots.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-2 items-center text-[11px]">
            <span className="text-slate-400 font-semibold">Top Hotspots:</span>
            {hotspots.slice(0, 4).map((h) => (
              <button
                key={h.key}
                type="button"
                onClick={() => mapRef.current?.setView([h.lat, h.lng], 14, { animate: true })}
                className="py-1 px-2.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-200 transition-colors"
              >
                {h.area} <span className="text-orange-400 font-bold">({h.count})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="p-6 rounded-2xl glass-dark flex flex-col gap-4 shadow-lg">
        <h4 className="font-display font-semibold text-white">Spatial Coordinates Info</h4>

        {selectedPin ? (
          <div className="space-y-4">
            <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider capitalize">
              {selectedPin.category} issue
            </span>
            <h5 className="font-display font-bold text-white text-base leading-tight">
              {selectedPin.title}
            </h5>

            {selectedPin.imageUrl && (
              <div className="h-32 w-full rounded-lg overflow-hidden border border-white/5 bg-[#141C19]">
                <img src={selectedPin.imageUrl} className="w-full h-full object-cover" alt="issue pin" />
              </div>
            )}

            <div className="space-y-1 text-sm">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Address location</span>
              <p className="text-slate-200 font-semibold">{selectedPin.location.address}</p>
              <span className="text-xs text-slate-400">
                Coordinates: {selectedPin.location.latitude}, {selectedPin.location.longitude}
              </span>
            </div>

            <div className="pt-2">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Status</span>
              <span
                className={`inline-block py-1 px-3 rounded-lg text-xs font-semibold uppercase border ${
                  selectedPin.status === 'resolved'
                    ? 'bg-emerald-950/40 border-emerald-900/30 text-emerald-400 shadow-sm'
                    : selectedPin.status === 'assigned' || selectedPin.status === 'in-progress'
                    ? 'bg-amber-950/40 border-amber-900/30 text-amber-400 shadow-sm'
                    : 'bg-red-950/40 border-red-900/30 text-red-400 shadow-sm'
                }`}
              >
                {selectedPin.status}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center text-center p-6 text-slate-400">
            <HelpCircle className="w-8 h-8 text-slate-500 mb-2" />
            <p className="text-sm">Click on any map pin to inspect complaint details.</p>
          </div>
        )}
      </div>
    </div>
  );
}
