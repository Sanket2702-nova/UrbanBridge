import React, { useState } from 'react';
import { ShieldAlert, Ambulance, Siren, Flame, LifeBuoy, PhoneCall } from 'lucide-react';

export default function SOSModule({ user }) {
  const [sosStatus, setSosStatus] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const triggerSOS = (type) => {
    setGpsLoading(true);
    setTimeout(() => {
      setGpsLoading(false);
      setSosStatus({
        type,
        time: new Date().toLocaleTimeString(),
        lat: 19.0825,
        lng: 72.8408,
        dispatched: true
      });
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-red-950/40 border border-red-900/30 text-red-200 shadow-sm">
        <h3 className="text-xl font-display font-extrabold text-red-400 flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 animate-pulse" /> Urgent Public Emergency Portal
        </h3>
        <p className="text-sm text-slate-300 mt-2 leading-relaxed">
          Broadcasting an SOS alerts nearby dispatch authorities immediately and tracks your location. Use only in critical situations needing Ambulance, Fire, Police, or Disaster Rescue.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <SOSCard
          icon={Ambulance}
          number="108"
          title="Ambulance / Medical"
          desc="Dispatch emergency trauma services"
          iconClass="bg-red-500/15 border-red-500/25 text-red-400"
          badgeClass="bg-red-500/10 border-red-500/25 text-red-300"
          cardHover="border-red-500/20 hover:border-red-500/45 hover:bg-red-950/30"
          onClick={() => triggerSOS('medical')}
        />
        <SOSCard
          icon={Siren}
          number="100"
          title="Police Dispatch"
          desc="Report active crimes or threats"
          iconClass="bg-blue-500/15 border-blue-500/25 text-blue-400"
          badgeClass="bg-blue-500/10 border-blue-500/25 text-blue-300"
          cardHover="border-blue-500/20 hover:border-blue-500/45 hover:bg-blue-950/30"
          onClick={() => triggerSOS('police')}
        />
        <SOSCard
          icon={Flame}
          number="101"
          title="Fire Brigade"
          desc="Report fires or structural collapse"
          iconClass="bg-orange-500/15 border-orange-500/25 text-orange-400"
          badgeClass="bg-orange-500/10 border-orange-500/25 text-orange-300"
          cardHover="border-orange-500/20 hover:border-orange-500/45 hover:bg-orange-950/30"
          onClick={() => triggerSOS('fire')}
        />
        <SOSCard
          icon={LifeBuoy}
          number="112"
          title="Disaster Rescue"
          desc="Water rescue, monsoons or earthquakes"
          iconClass="bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
          badgeClass="bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
          cardHover="border-emerald-500/20 hover:border-emerald-500/45 hover:bg-emerald-950/30"
          onClick={() => triggerSOS('disaster')}
        />
      </div>

      {(gpsLoading || sosStatus) && (
        <div className="p-6 rounded-2xl glass-dark space-y-4 shadow-lg">
          <h4 className="font-display font-semibold text-white text-lg">Broadcast Dispatch Status</h4>
          
          {gpsLoading ? (
            <div className="flex items-center gap-3 text-slate-300 text-sm">
              <span className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></span>
              <span>Acquiring GPS Satellite Signal...</span>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
              <div className="space-y-1">
                <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider block">SOS Broadcast Channel active</span>
                <strong className="text-white text-base capitalize">{sosStatus.type} Alert Dispatched Successfully</strong>
                <span className="text-xs text-slate-400 block">Sent at: {sosStatus.time} &bull; Coordinates: Lat {sosStatus.lat}, Lng {sosStatus.lng}</span>
              </div>
              <div className="py-1.5 px-4 rounded-full bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 text-xs font-bold uppercase tracking-wider animate-pulse shadow-sm">
                Rescue Crew En Route
              </div>
            </div>
          )}
        </div>
      )}

      <div className="p-6 rounded-2xl glass-dark space-y-4 shadow-lg">
        <h4 className="font-display font-semibold text-white text-lg">Direct Dial Hotline Numbers</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <HotlineCard label="National Emergency" number="112" iconClass="bg-amber-500/15 border-amber-500/25 text-amber-400" hoverClass="hover:border-amber-500/40" />
          <HotlineCard label="Police" number="100" iconClass="bg-blue-500/15 border-blue-500/25 text-blue-400" hoverClass="hover:border-blue-500/40" />
          <HotlineCard label="Fire Brigade" number="101" iconClass="bg-orange-500/15 border-orange-500/25 text-orange-400" hoverClass="hover:border-orange-500/40" />
          <HotlineCard label="Ambulance" number="108" iconClass="bg-emerald-500/15 border-emerald-500/25 text-emerald-400" hoverClass="hover:border-emerald-500/40" />
        </div>
      </div>
    </div>
  );
}

function HotlineCard({ label, number, iconClass, hoverClass }) {
  return (
    <a
      href={`tel:${number}`}
      className={`p-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 ${hoverClass} flex items-center gap-3.5 transition-colors`}
    >
      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${iconClass}`}>
        <PhoneCall className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <span className="text-xs text-slate-300 font-medium block truncate">{label}</span>
        <strong className="text-xl font-display font-bold text-white tabular-nums leading-tight block">{number}</strong>
      </div>
    </a>
  );
}

function SOSCard({ icon: Icon, number, title, desc, iconClass, badgeClass, cardHover, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group p-5 rounded-2xl glass-dark text-left border flex flex-col justify-between h-44 transition-colors ${cardHover}`}
    >
      <div className="flex items-start justify-between gap-3 w-full">
        <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${iconClass}`}>
          <Icon className="w-6 h-6" strokeWidth={2} />
        </div>
        <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums tracking-wide ${badgeClass}`}>
          {number}
        </span>
      </div>
      <div>
        <h4 className="font-display font-bold text-white text-lg leading-tight">{title}</h4>
        <p className="text-xs text-slate-400 group-hover:text-slate-300 mt-1.5 leading-relaxed transition-colors">{desc}</p>
      </div>
    </button>
  );
}
