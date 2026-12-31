import React from 'react';
import { Menu } from 'lucide-react';
import InstallAppButton from './InstallAppButton';
import NotificationBell from './NotificationBell';

const TAB_TITLES = {
  dashboard: 'Overview',
  complaints: 'Complaints',
  'ai-chatbot': 'AI assistant',
  sos: 'Emergency SOS',
  map: 'Map',
  departments: 'Departments',
  users: 'Team',
  audit: 'Audit log',
};

export default function Header({ activeTab, isSidebarOpen, setIsSidebarOpen, token, onNavigate }) {
  return (
    <header className="h-14 shrink-0 bg-[#141415] border-b border-white/[0.08] flex items-center justify-between px-6 z-10">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-1.5 rounded-lg bg-[#19191b] border border-white/[0.08] hover:bg-[#232325] text-[#a1a1a6] transition-colors md:hidden"
        >
          <Menu className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <h2 className="text-base font-medium text-[#ededed]">
          {TAB_TITLES[activeTab] || 'Overview'}
        </h2>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell token={token} onNavigate={onNavigate} />
        <InstallAppButton variant="header" />
        <div className="hidden sm:flex items-center gap-2 py-1 px-2.5 rounded-md bg-[#19191b] border border-white/[0.08] text-xs text-[#a1a1a6]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" aria-hidden="true" />
          <span className="font-normal">API online</span>
        </div>
      </div>
    </header>
  );
}
