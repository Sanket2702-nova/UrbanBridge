import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../api';

export default function NotificationBell({ token, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest('/notifications', { token });
      setItems(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      // Ignore transient poll errors
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const initial = setTimeout(loadNotifications, 1500);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadNotifications();
      }
    }, 20000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [token, loadNotifications]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markRead = async (item) => {
    if (!item.isRead) {
      try {
        await apiRequest(`/notifications/${item.id}/read`, { method: 'PATCH', token });
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore error
      }
    }
    if (onNavigate) {
      onNavigate(item.type === 'sos_alert' ? 'map' : 'complaints');
    }
    setOpen(false);
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST', token });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore error
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        className="relative p-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-200 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-[10px] font-bold text-white flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-hidden rounded-2xl bg-[#0F1714]/95 backdrop-blur-xl border border-white/15 shadow-2xl z-50 flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] font-semibold text-orange-400 hover:text-orange-300 flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto divide-y divide-white/5 max-h-72">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">You&apos;re all caught up!</div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => markRead(item)}
                  className={`w-full text-left px-4 py-3 hover:bg-white/5 transition-colors space-y-0.5 ${
                    item.isRead ? 'opacity-65' : 'bg-orange-500/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{item.title}</span>
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-orange-400 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-300 line-clamp-2">{item.message}</p>
                  <span className="text-[10px] text-slate-500 block">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
