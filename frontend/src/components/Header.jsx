import React from 'react';
import { Menu } from 'lucide-react';
import InstallAppButton from './InstallAppButton';
import NotificationBell from './NotificationBell';

const TAB_TITLES = {
  dashboard: 'Dashboard Overview',
  complaints: 'Complaints Management',
  'ai-chatbot': 'AI Triage & Copilot',
  sos: 'Emergency SOS',
  map: 'Interactive Map',
  departments: 'Departments Management',
  users: 'User Management',
  audit: 'Audit Log',
};

export default function Header({ activeTab, isSidebarOpen, setIsSidebarOpen, token, onNavigate }) {
  return (
    <header className="h-16 bg-slate-900/35 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6 z-10 shadow-md">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-1.5 rounded-lg bg-white/[0.04] border border-white/5 hover:bg-white/10 text-slate-300 transition-colors md:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-display font-semibold text-white">
          {TAB_TITLES[activeTab] || 'Dashboard Overview'}
        </h2>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell token={token} onNavigate={onNavigate} />
        <InstallAppButton variant="header" />
        <div className="hidden sm:flex items-center gap-2 py-1 px-3 rounded-full bg-white/[0.04] border border-white/5 text-xs shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
          <span className="text-slate-300 font-medium">API Online</span>
        </div>
      </div>
    </header>
  );
}
