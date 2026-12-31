import React from 'react';
import {
  TrendingUp,
  FileText,
  MessageSquare,
  ShieldAlert,
  MapPin,
  LogOut,
  Building2,
  Users,
  ShieldCheck,
} from 'lucide-react';

function NavItem({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full h-9 flex items-center gap-2.5 px-3 rounded-lg text-sm transition-colors duration-150 ${
        active
          ? 'bg-[#232325] text-[#ededed] font-medium border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          : 'text-[#a1a1a6] font-normal border border-transparent hover:text-[#ededed] hover:bg-white/[0.04]'
      }`}
    >
      <Icon
        className={`w-4 h-4 shrink-0 ${active ? 'text-[#f59e0b]' : 'text-[#85858b]'}`}
        strokeWidth={1.5}
      />
      <span className="truncate">{label}</span>
    </button>
  );
}

export default function Sidebar({ user, activeTab, setActiveTab, isSidebarOpen, handleLogout }) {
  const isStaff = user.role === 'admin' || user.role === 'superadmin';

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0f0f10] border-r border-white/[0.08] flex flex-col justify-between transform transition-transform duration-200 ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } md:relative md:translate-x-0`}
    >
      <div>
        <div className="h-14 flex items-center px-4 gap-2.5 border-b border-white/[0.08]">
          <img
            src="/icons/logo.png"
            alt="UrbanBridge"
            className="w-7 h-7 rounded-md object-contain shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-[15px] font-medium text-[#ededed] leading-none truncate">
              UrbanBridge
            </h1>
            <span className="text-[12px] text-[#85858b] block mt-1 leading-none">
              Municipal dispatch
            </span>
          </div>
        </div>

        <div className="px-4 py-4">
          <div className="p-2.5 rounded-lg bg-[#19191b] border border-white/[0.08] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#232325] border border-white/[0.08] flex items-center justify-center text-[#ededed] text-xs font-medium shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="font-medium text-sm text-[#ededed] truncate leading-tight">
                {user.name}
              </h2>
              <span className="text-xs text-[#85858b] capitalize block truncate mt-0.5 leading-tight">
                {user.role}{user.area ? ` · ${user.area}` : ''}
              </span>
            </div>
          </div>
        </div>

        <nav className="px-3 space-y-6">
          <div>
            <p className="px-3 mb-2 text-xs text-[#85858b]">Workspace</p>
            <div className="space-y-1">
              <NavItem
                active={activeTab === 'dashboard'}
                onClick={() => setActiveTab('dashboard')}
                icon={TrendingUp}
                label="Overview"
              />
              <NavItem
                active={activeTab === 'complaints'}
                onClick={() => setActiveTab('complaints')}
                icon={FileText}
                label="Complaints"
              />
              <NavItem
                active={activeTab === 'map'}
                onClick={() => setActiveTab('map')}
                icon={MapPin}
                label="Map"
              />
            </div>
          </div>

          {user.role === 'citizen' && (
            <div>
              <p className="px-3 mb-2 text-xs text-[#85858b]">Support</p>
              <div className="space-y-1">
                <NavItem
                  active={activeTab === 'ai-chatbot'}
                  onClick={() => setActiveTab('ai-chatbot')}
                  icon={MessageSquare}
                  label="AI assistant"
                />
                <NavItem
                  active={activeTab === 'sos'}
                  onClick={() => setActiveTab('sos')}
                  icon={ShieldAlert}
                  label="Emergency SOS"
                />
              </div>
            </div>
          )}

          {isStaff && (
            <div>
              <p className="px-3 mb-2 text-xs text-[#85858b]">Administration</p>
              <div className="space-y-1">
                <NavItem
                  active={activeTab === 'departments'}
                  onClick={() => setActiveTab('departments')}
                  icon={Building2}
                  label="Departments"
                />
                <NavItem
                  active={activeTab === 'users'}
                  onClick={() => setActiveTab('users')}
                  icon={Users}
                  label={user.role === 'superadmin' ? 'Admins & officers' : 'Officers'}
                />
                <NavItem
                  active={activeTab === 'audit'}
                  onClick={() => setActiveTab('audit')}
                  icon={ShieldCheck}
                  label="Audit log"
                />
              </div>
            </div>
          )}
        </nav>
      </div>

      <div className="p-3 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full h-9 flex items-center gap-2.5 px-3 rounded-lg text-sm text-[#a1a1a6] hover:text-[#ededed] hover:bg-white/[0.04] transition-colors duration-150"
        >
          <LogOut className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}
