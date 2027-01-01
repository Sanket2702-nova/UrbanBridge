import React, { useRef, useState, useCallback } from 'react';
import { Sparkles, MessageSquare, TrendingUp, MapPin, ShieldAlert } from 'lucide-react';
import InstallAppButton from '../components/InstallAppButton';

const FEATURES = [
  { icon: MessageSquare, title: 'AI Complaint Classifier', desc: 'NLP auto-triage determines issue categories and urgency priorities automatically.', color: 'text-emerald-400' },
  { icon: TrendingUp, title: 'Interactive Analytics', desc: 'Recharts graphics present municipal resolution efficiency and department benchmarks.', color: 'text-orange-500' },
  { icon: MapPin, title: 'Geospatial Map Pins', desc: 'GPS tracking visualizes issue coordinates clusters and departmental service hubs.', color: 'text-emerald-400' },
  { icon: ShieldAlert, title: 'Emergency SOS Hub', desc: 'Immediate crisis trigger notifies Ambulance, Fire, or Police centers instantly.', color: 'text-red-400' },
];

export default function LandingPage({ onEnter }) {
  const sceneRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = useCallback((e) => {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: x * 14, y: y * -14 });
  }, []);

  const handleLeave = useCallback(() => setTilt({ x: 0, y: 0 }), []);

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 max-w-5xl mx-auto relative z-10" style={{ perspective: '1200px' }}>
      <div
        ref={sceneRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="w-full flex flex-col items-center gap-8"
        style={{
          transform: `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          transformStyle: 'preserve-3d',
          transition: 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div className="space-y-4 text-center" style={{ transform: 'translateZ(40px)' }}>
          <div className="inline-flex items-center gap-2 py-1 px-4 rounded-full bg-orange-500/15 backdrop-blur-sm border border-orange-500/30 text-orange-400 text-sm font-semibold">
            <Sparkles className="w-4 h-4" /> Academic Project Submission
          </div>
          <h1 className="text-5xl md:text-6xl font-display font-extrabold tracking-tight text-white leading-tight" style={{ transform: 'translateZ(60px)' }}>
            <span className="text-white">UrbanBridge:</span> AI-Powered{' '}
            <span className="bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500 bg-clip-text text-transparent">
              Urban Management
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed" style={{ transform: 'translateZ(30px)' }}>
            UrbanBridge connects citizens and municipal departments with predictive category routing, interactive analytics, spatial issue grids, and SOS services.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-4" style={{ transformStyle: 'preserve-3d' }}>
          {FEATURES.map(({ icon: Icon, title, desc, color }) => (
            <LandingCard key={title} icon={<Icon className={`w-7 h-7 ${color}`} />} title={title} desc={desc} />
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mt-6" style={{ transform: 'translateZ(50px)' }}>
          <button
            onClick={() => onEnter('login')}
            className="py-3.5 px-8 rounded-xl bg-orange-600/80 hover:bg-orange-600 text-white font-semibold text-lg border border-orange-500/30 shadow-lg shadow-orange-500/15 hover:scale-[1.02] transition-all duration-200"
            style={{ transform: 'translateZ(20px)' }}
          >
            Sign In Dashboard
          </button>
          <button
            onClick={() => onEnter('register')}
            className="py-3.5 px-8 rounded-xl bg-white/[0.04] backdrop-blur-sm hover:bg-white/10 text-slate-200 border border-white/5 hover:scale-[1.02] transition-all duration-200 shadow-sm"
            style={{ transform: 'translateZ(20px)' }}
          >
            Create Citizen Account
          </button>
          <div style={{ transform: 'translateZ(20px)' }}>
            <InstallAppButton variant="landing" />
          </div>
        </div>

        <div className="text-slate-300 text-sm mt-4 bg-white/[0.02] backdrop-blur-md py-2 px-6 rounded-lg border border-white/5 shadow-sm" style={{ transform: 'translateZ(10px)' }}>
          Prepared By: <strong className="text-white">Sanket Gala</strong> &nbsp;|&nbsp; Course: <strong className="text-white">M.Sc. IT</strong> &nbsp;|&nbsp; College Project Submission
        </div>
      </div>
    </div>
  );
}

function LandingCard({ icon, title, desc }) {
  return (
    <div
      className="p-6 rounded-2xl glass-dark text-left flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1"
      style={{ transformStyle: 'preserve-3d', transform: 'translateZ(20px)' }}
    >
      <div className="p-3 bg-[#141C19]/50 border border-white/5 rounded-xl w-fit" style={{ transform: 'translateZ(24px)' }}>
        {icon}
      </div>
      <h3 className="font-display font-semibold text-white text-lg" style={{ transform: 'translateZ(16px)' }}>
        {title}
      </h3>
      <p className="text-sm text-slate-300 leading-relaxed" style={{ transform: 'translateZ(8px)' }}>
        {desc}
      </p>
    </div>
  );
}
