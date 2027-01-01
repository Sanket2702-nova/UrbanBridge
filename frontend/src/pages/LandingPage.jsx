import React from 'react';
import { Sparkles, MessageSquare, TrendingUp, MapPin, ShieldAlert } from 'lucide-react';
import InstallAppButton from '../components/InstallAppButton';

const FEATURES = [
  { icon: MessageSquare, title: 'AI Complaint Classifier', desc: 'NLP auto-triage determines issue categories and urgency priorities automatically.', color: 'text-emerald-400' },
  { icon: TrendingUp, title: 'Interactive Analytics', desc: 'Recharts graphics present municipal resolution efficiency and department benchmarks.', color: 'text-orange-500' },
  { icon: MapPin, title: 'Geospatial Map Pins', desc: 'GPS tracking visualizes issue coordinates clusters and departmental service hubs.', color: 'text-emerald-400' },
  { icon: ShieldAlert, title: 'Emergency SOS Hub', desc: 'Immediate crisis trigger notifies Ambulance, Fire, or Police centers instantly.', color: 'text-red-400' },
];

export default function LandingPage({ onEnter }) {
  return (
    <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 max-w-5xl mx-auto relative z-10">
      <div className="space-y-4 text-center">
        <div className="inline-flex items-center gap-2 py-1 px-4 rounded-full bg-orange-500/15 backdrop-blur-sm border border-orange-500/30 text-orange-400 text-sm font-semibold">
          <Sparkles className="w-4 h-4" /> Academic Project Submission
        </div>
        <h1 className="text-5xl md:text-6xl font-display font-extrabold tracking-tight text-white leading-tight">
          <span className="text-white">UrbanBridge:</span> AI-Powered{' '}
          <span className="bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500 bg-clip-text text-transparent">
            Urban Management
          </span>
        </h1>
        <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
          UrbanBridge connects citizens and municipal departments with predictive category routing, interactive analytics, spatial issue grids, and SOS services.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-4">
        {FEATURES.map(({ icon: Icon, title, desc, color }) => (
          <LandingCard key={title} icon={<Icon className={`w-7 h-7 ${color}`} />} title={title} desc={desc} />
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mt-6">
        <button
          onClick={() => onEnter('login')}
          className="liquid-btn py-3.5 px-8 rounded-xl text-white font-semibold text-lg"
        >
          <span className="liquid-fill" aria-hidden="true">
            <span className="liquid-water-body" />
          </span>
          <span className="liquid-text">Sign In Dashboard</span>
        </button>
        <button
          onClick={() => onEnter('register')}
          className="liquid-btn liquid-btn-secondary py-3.5 px-8 rounded-xl text-slate-200 font-semibold text-lg"
        >
          <span className="liquid-fill" aria-hidden="true">
            <span className="liquid-water-body" />
          </span>
          <span className="liquid-text">Create Citizen Account</span>
        </button>
        <div>
          <InstallAppButton variant="landing" />
        </div>
      </div>

      <div className="text-slate-300 text-sm mt-4 bg-white/[0.02] backdrop-blur-md py-2 px-6 rounded-lg border border-white/5 shadow-sm">
        Prepared By: <strong className="text-white">Sanket Gala</strong> &nbsp;|&nbsp; Course: <strong className="text-white">M.Sc. IT</strong> &nbsp;|&nbsp; College Project Submission
      </div>
    </div>
  );
}

function LandingCard({ icon, title, desc }) {
  return (
    <div className="p-6 rounded-2xl glass-dark text-left flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1">
      <div className="p-3 bg-[#141C19]/50 border border-white/5 rounded-xl w-fit">{icon}</div>
      <h3 className="font-display font-semibold text-white text-lg">{title}</h3>
      <p className="text-sm text-slate-300 leading-relaxed">{desc}</p>
    </div>
  );
}
