import React from 'react';
import { TrendingUp, FileText, MessageSquare, ShieldAlert, MapPin, LogOut, Building2, Users, ShieldCheck } from 'lucide-react';

export default function Sidebar({ user, activeTab, setActiveTab, isSidebarOpen, handleLogout }) {
  return (
    <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900/35 backdrop-blur-xl border-r border-white/5 flex flex-col justify-between transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 shadow-2xl`}>
      <div>
        <div className="h-16 flex items-center px-6 gap-3 border-b border-white/5 bg-transparent">
          <img
            src="/icons/logo.png"
            alt="UrbanBridge Logo"
            className="w-9 h-9 rounded-xl object-contain shrink-0"
          />
          <div>
            <h1 className="font-display font-semibold text-lg tracking-wide text-white leading-tight">UrbanBridge</h1>
            <span className="text-[11px] font-medium text-emerald-400 tracking-wide">Municipal Ops</span>
          </div>
        </div>

        <div className="p-4 mx-4 my-4 rounded-xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-600/20 border border-orange-500/30 flex items-center justify-center text-orange-500 font-bold font-display">
            {user.name.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <h2 className="font-semibold text-sm text-slate-200 truncate">{user.name}</h2>
            <span className="text-xs text-slate-400 capitalize block truncate">
              {user.role} Portal{user.area ? ` • ${user.area}` : ''}
            </span>
          </div>
        </div>

        <nav className="px-4 space-y-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('complaints')}
            className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'complaints'
                ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span>Complaints</span>
          </button>

          {user.role === 'citizen' && (
            <>
              <button
                onClick={() => setActiveTab('ai-chatbot')}
                className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'ai-chatbot'
                    ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <MessageSquare className="w-5 h-5 text-emerald-400" />
                <span>AI Assistant</span>
              </button>

              <button
                onClick={() => setActiveTab('sos')}
                className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'sos'
                    ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
                <span>Emergency SOS</span>
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab('map')}
            className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'map'
                ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span>Interactive Map</span>
          </button>

          {(user.role === 'admin' || user.role === 'superadmin') && (
            <button
              onClick={() => setActiveTab('departments')}
              className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'departments'
                  ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span>Departments</span>
            </button>
          )}

          {(user.role === 'admin' || user.role === 'superadmin') && (
            <button
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>{user.role === 'superadmin' ? 'Admins & Officers' : 'Officers'}</span>
            </button>
          )}

          {(user.role === 'admin' || user.role === 'superadmin') && (
            <button
              onClick={() => setActiveTab('audit')}
              className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'audit'
                  ? 'bg-orange-600/80 hover:bg-orange-600 text-white border border-orange-500/30 shadow-lg shadow-orange-500/15'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Audit Log</span>
            </button>
          )}
        </nav>
      </div>

      <div className="p-4 border-t border-white/5 bg-transparent">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-red-950/30 hover:text-red-400 border border-white/5 hover:border-red-900/30 transition-colors text-sm font-semibold text-slate-300"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    </aside>
  );
}
