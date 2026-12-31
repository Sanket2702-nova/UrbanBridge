import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import AmbientBlobs from './components/AmbientBlobs';
import AIChatbot from './components/AIChatbot';
import SOSModule from './components/SOSModule';
import MapModule from './components/MapModule';
import AuditLogModule from './components/AuditLogModule';
import UrbanLoader, { DashboardSkeleton } from './components/UrbanLoader';
import LandingPage from './pages/LandingPage';
import AuthForm from './pages/AuthForm';
import DashboardOverview from './pages/DashboardOverview';
import ComplaintsModule from './pages/ComplaintsModule';
import DepartmentsModule from './pages/DepartmentsModule';
import UsersModule from './pages/UsersModule';
import { apiRequest } from './api';

const DEPT_LABELS = {
  garbage: 'Sanitation & Waste',
  road: 'Roads & Highways',
  traffic: 'Traffic & Parking',
  water: 'Water Leakage / Sewage',
  light: 'Street Lighting',
  parking: 'Parking & Enforcement',
  toilet: 'Public Toilets & Hygiene',
  sewage: 'Sewage & Drainage',
  pollution: 'Environment & Pollution',
  parks: 'Parks & Horticulture',
  electricity: 'Power & Electricity',
  emergency: 'Fire & Disaster Response',
  animal: 'Animal Control & Welfare',
};

function normalizeComplaint(c) {
  return {
    ...c,
    citizenName: c.citizenId?.name || c.citizenName || 'Citizen',
    citizenPhone: c.citizenId?.phone || c.citizenPhone || '',
    officerName: c.officerId?.name || c.officerName || '',
    departmentName: c.departmentId?.name || c.departmentName || c.category,
  };
}

const normalizePath = (p) => (p || '').trim().replace(/\/+$/, '').toLowerCase();
const SUPERADMIN_PATH = normalizePath(
  import.meta.env.VITE_SUPERADMIN_PATH || '/superadmin'
);
const ADMIN_PATH = normalizePath(
  import.meta.env.VITE_ADMIN_PATH || (import.meta.env.DEV ? '/admin' : '')
);
const OFFICER_PATH = normalizePath(
  import.meta.env.VITE_OFFICER_PATH || (import.meta.env.DEV ? '/officer' : '')
);

function getPortalRole(pathname) {
  const normalized = normalizePath(pathname);
  if (SUPERADMIN_PATH && normalized === SUPERADMIN_PATH) return 'superadmin';
  if (ADMIN_PATH && normalized === ADMIN_PATH) return 'admin';
  if (OFFICER_PATH && normalized === OFFICER_PATH) return 'officer';
  return 'citizen';
}

const SESSION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

function getSessionKeys(role) {
  const suffix = role && role !== 'citizen' ? `_${role}` : '';
  return {
    user: `sc_user${suffix}`,
    token: `sc_token${suffix}`,
    lastActive: `sc_last_active${suffix}`,
    cache: `sc_cache${suffix}`,
  };
}

function readCachedData(role) {
  try {
    const raw = localStorage.getItem(getSessionKeys(role).cache);
    if (!raw) return { complaints: [], departments: [], hasCache: false };
    const parsed = JSON.parse(raw);
    return {
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      departments: Array.isArray(parsed.departments) ? parsed.departments : [],
      hasCache: true,
    };
  } catch {
    return { complaints: [], departments: [], hasCache: false };
  }
}

function saveCachedData(role, complaints, departments) {
  try {
    localStorage.setItem(
      getSessionKeys(role).cache,
      JSON.stringify({ complaints, departments })
    );
  } catch {
    // Ignore quota errors (e.g. large base64 photos)
  }
}

function clearStoredSession(role) {
  const keys = getSessionKeys(role);
  localStorage.removeItem(keys.user);
  localStorage.removeItem(keys.token);
  localStorage.removeItem(keys.lastActive);
  localStorage.removeItem(keys.cache);
}

function isSessionExpired(role) {
  const { lastActive: key } = getSessionKeys(role);
  const lastActive = Number(localStorage.getItem(key) || 0);
  return lastActive > 0 && Date.now() - lastActive > SESSION_TIMEOUT_MS;
}

function readStoredSession(role) {
  const keys = getSessionKeys(role);
  const savedUser = localStorage.getItem(keys.user);
  const savedToken = localStorage.getItem(keys.token);
  if (!savedUser || !savedToken) {
    return { user: null, token: '' };
  }
  if (isSessionExpired(role)) {
    clearStoredSession(role);
    return { user: null, token: '' };
  }
  try {
    const parsedUser = JSON.parse(savedUser);
    if (!parsedUser || parsedUser.role !== role) {
      return { user: null, token: '' };
    }
    localStorage.setItem(keys.lastActive, String(Date.now()));
    return { user: parsedUser, token: savedToken };
  } catch {
    clearStoredSession(role);
    return { user: null, token: '' };
  }
}

function saveStoredSession(role, nextUser, nextToken) {
  const keys = getSessionKeys(role);
  localStorage.setItem(keys.user, JSON.stringify(nextUser));
  localStorage.setItem(keys.token, nextToken);
  localStorage.setItem(keys.lastActive, String(Date.now()));
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const portalRole = getPortalRole(pathname);

  const [session, setSession] = useState(() => readStoredSession(portalRole));
  const user = session.user;
  const token = session.token;
  const setUser = useCallback((nextUser) => {
    setSession((prev) => ({ ...prev, user: typeof nextUser === 'function' ? nextUser(prev.user) : nextUser }));
  }, []);
  const setToken = useCallback((nextToken) => {
    setSession((prev) => ({ ...prev, token: typeof nextToken === 'function' ? nextToken(prev.token) : nextToken }));
  }, []);
  const [complaints, setComplaints] = useState(() => readCachedData(portalRole).complaints);
  const [departments, setDepartments] = useState(() => readCachedData(portalRole).departments);
  const [isInitialLoading, setIsInitialLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [authMode, setAuthMode] = useState(() => (portalRole === 'citizen' ? 'landing' : 'login'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    const handlePopState = () => {
      const nextPath = window.location.pathname;
      const nextRole = getPortalRole(nextPath);
      setPathname(nextPath);
      setSession(readStoredSession(nextRole));
      setAuthMode(nextRole === 'citizen' ? 'landing' : 'login');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (user && token) {
      saveStoredSession(portalRole, user, token);
    } else {
      clearStoredSession(portalRole);
    }
  }, [user, token, portalRole]);

  useEffect(() => {
    if (!user || !token) return;

    const { lastActive: lastActiveKey } = getSessionKeys(portalRole);
    let lastWrite = Date.now();
    const touchActivity = (force = false) => {
      const now = Date.now();
      if (force || now - lastWrite > 10000) {
        lastWrite = now;
        localStorage.setItem(lastActiveKey, String(now));
      }
    };
    const onActivity = () => touchActivity(false);
    const onBeforeUnload = () => touchActivity(true);

    const events = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, onActivity, { passive: true }));
    window.addEventListener('beforeunload', onBeforeUnload);

    const timer = setInterval(() => {
      if (isSessionExpired(portalRole)) {
        clearStoredSession(portalRole);
        setUser(null);
        setToken('');
        setComplaints([]);
        setDepartments([]);
        setApiError('');
        setAuthMode(portalRole === 'citizen' ? 'landing' : 'login');
      }
    }, 30000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onActivity));
      window.removeEventListener('beforeunload', onBeforeUnload);
      clearInterval(timer);
    };
  }, [user, token, portalRole, setUser, setToken]);

  const loadData = useCallback(async (activeToken, showLoader = false) => {
    if (!activeToken) return;
    if (showLoader && !readCachedData(portalRole).hasCache) {
      setIsInitialLoading(true);
    }
    try {
      const compRes = await apiRequest('/complaints', { token: activeToken, timeoutMs: 30000 });
      const nextComplaints = (compRes.complaints || []).map(normalizeComplaint);
      setComplaints(nextComplaints);

      let nextDepartments = readCachedData(portalRole).departments;
      if (showLoader || nextDepartments.length === 0) {
        const deptRes = await apiRequest('/departments', { token: activeToken, timeoutMs: 30000 });
        nextDepartments = (deptRes.departments || []).map((d) => ({
          ...d,
          label: DEPT_LABELS[d.name] || d.name,
        }));
        setDepartments(nextDepartments);
      }

      saveCachedData(portalRole, nextComplaints, nextDepartments);
      setApiError('');
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
        setToken('');
        setComplaints([]);
        setDepartments([]);
        setApiError('');
        setAuthMode(portalRole === 'citizen' ? 'landing' : 'login');
        return;
      }
      setApiError(err.message);
    } finally {
      setIsInitialLoading(false);
    }
  }, [portalRole]);

  useEffect(() => {
    if (!token) return;
    loadData(token, true);

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') {
        loadData(token);
      }
    };

    const interval = setInterval(refreshIfVisible, 30000);
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [token, loadData]);

  const completeAuth = (data) => {
    saveStoredSession(portalRole, data.user, data.token);
    setSession({ user: data.user, token: data.token });
    setActiveTab('dashboard');
  };

  const handleLogin = async (email, password) => {
    setApiError('');
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const accountRole = data.user?.role;
      if (accountRole !== portalRole) {
        apiRequest('/auth/logout', { method: 'POST', token: data.token }).catch(() => {});
        const portalLabel =
          portalRole === 'superadmin'
            ? 'super administrator'
            : portalRole === 'admin'
            ? 'administrator'
            : portalRole === 'officer'
            ? 'officer'
            : 'citizen';
        const msg = `This portal is restricted to ${portalLabel} accounts.`;
        setApiError(msg);
        return;
      }
      completeAuth(data);
    } catch (err) {
      setApiError(err.message);
    }
  };

  const handleRegister = async (name, email, password, role, phone) => {
    setApiError('');
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, password, role: role || 'citizen', phone: phone || '' },
      });
      completeAuth(data);
    } catch (err) {
      setApiError(err.message);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await apiRequest('/auth/logout', { method: 'POST', token });
      }
    } catch {
      // Ignore logout error and clear local state anyway
    }
    setUser(null);
    setToken('');
    setComplaints([]);
    setDepartments([]);
    setAuthMode(portalRole === 'citizen' ? 'landing' : 'login');
  };

  const handleUnauthorized = useCallback(() => {
    clearStoredSession(portalRole);
    setSession({ user: null, token: '' });
    setComplaints([]);
    setDepartments([]);
    setApiError('Your session expired. Please sign in again.');
    setAuthMode(portalRole === 'citizen' ? 'landing' : 'login');
  }, [portalRole]);

  const addComplaint = async (newComplaint) => {
    try {
      const data = await apiRequest('/complaints', {
        method: 'POST',
        token,
        body: newComplaint,
      });
      setComplaints((prev) => [normalizeComplaint(data.complaint), ...prev]);
    } catch (err) {
      if (err.status === 401) {
        handleUnauthorized();
        return;
      }
      alert(err.message);
    }
  };

  const updateComplaint = async (id, path, body, method = 'PATCH') => {
    try {
      const data = await apiRequest(`/complaints/${id}/${path}`, {
        method,
        token,
        body,
      });
      const updated = normalizeComplaint(data.complaint);
      setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } catch (err) {
      if (err.status === 401) {
        handleUnauthorized();
        return;
      }
      alert(err.message);
    }
  };

  const assignComplaint = async (id, deptName, officerName, priority) => {
    const dept = departments.find((d) => d.name === deptName);
    await updateComplaint(id, 'assign', {
      departmentId: dept ? dept.id : null,
      officerName: officerName || undefined,
      priority: priority || undefined,
    });
  };

  const resolveComplaint = async (id, notes, image) => {
    await updateComplaint(id, 'status', {
      status: 'resolved',
      completionNotes: notes,
      completionImageUrl: image || '',
    });
  };

  const upvoteComplaint = async (id) => {
    await updateComplaint(id, 'upvote', undefined, 'POST');
  };

  const submitFeedback = async (id, rating, notes) => {
    await updateComplaint(id, 'feedback', { rating, notes }, 'POST');
  };

  const reopenComplaint = async (id, reason) => {
    await updateComplaint(id, 'reopen', { reason }, 'POST');
  };

  const formatDepartment = (d) => ({
    ...d,
    label: DEPT_LABELS[d.name] || d.name,
  });

  const createDepartment = async (payload) => {
    const data = await apiRequest('/departments', {
      method: 'POST',
      token,
      body: payload,
    });
    const created = formatDepartment(data.department);
    setDepartments((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
  };

  const updateDepartment = async (id, payload) => {
    const data = await apiRequest(`/departments/${id}`, {
      method: 'PATCH',
      token,
      body: payload,
    });
    const updated = formatDepartment(data.department);
    setDepartments((prev) =>
      prev.map((d) => (d.id === id ? updated : d)).sort((a, b) => a.name.localeCompare(b.name))
    );
  };

  const deleteDepartment = async (id) => {
    await apiRequest(`/departments/${id}`, {
      method: 'DELETE',
      token,
    });
    setDepartments((prev) => prev.filter((d) => d.id !== id));
  };

  const canAccessCurrentPortal = Boolean(user) && user.role === portalRole;

  if (!canAccessCurrentPortal) {
    return (
      <div className="min-h-screen bg-[#141C19] bg-grid text-slate-100 flex flex-col justify-between relative overflow-x-hidden z-0">
        <AmbientBlobs />

        <div className="relative z-10 flex-1 flex flex-col justify-center items-center">
          {portalRole === 'citizen' && authMode === 'landing' ? (
            <LandingPage onEnter={(mode) => setAuthMode(mode)} />
          ) : (
            <AuthForm
              mode={portalRole === 'citizen' ? authMode : 'login'}
              portalRole={portalRole}
              error={apiError}
              onClearError={() => setApiError('')}
              onSwitch={(mode) => {
                setApiError('');
                setAuthMode(mode);
              }}
              onLogin={handleLogin}
              onRegister={handleRegister}
            />
          )}
        </div>
        <footer className="relative z-10 py-6 border-t border-slate-800/10 text-center text-sm text-slate-500 bg-white/20 backdrop-blur-md">
          <p>© 2026 UrbanBridge. Designed as IM.Sc. IT Capstone Project by Sanket Gala.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen bg-[#141415] text-[#ededed] overflow-hidden font-sans z-0">
      <Sidebar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSidebarOpen={isSidebarOpen}
        handleLogout={handleLogout}
      />

      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-transparent relative z-10">
        <Header
          activeTab={activeTab}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          token={token}
          onNavigate={setActiveTab}
        />

        <div className={`flex-1 min-h-0 p-6 ${activeTab === 'ai-chatbot' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto'}`}>
          <div className={activeTab === 'ai-chatbot' ? 'flex-1 min-h-0 flex flex-col max-w-[1440px] w-full mx-auto' : 'max-w-[1440px] w-full mx-auto space-y-6'}>
          {apiError && (
            <div className="p-3 rounded-lg bg-[#e5484d]/10 border border-[#e5484d]/25 text-[#f2a2a4] text-sm">
              API error: {apiError}
            </div>
          )}
          <div key={activeTab} className={activeTab === 'ai-chatbot' ? 'flex-1 min-h-0 flex flex-col ub-fade-up' : 'space-y-6 ub-fade-up'}>
          {isInitialLoading && activeTab === 'dashboard' ? (
            <DashboardSkeleton />
          ) : isInitialLoading ? (
            <UrbanLoader />
          ) : (
          <>
          {activeTab === 'dashboard' && (
            <DashboardOverview user={user} complaints={complaints} />
          )}
          {activeTab === 'complaints' && (
            <ComplaintsModule
              user={user}
              token={token}
              complaints={complaints}
              departments={departments}
              addComplaint={addComplaint}
              assignComplaint={assignComplaint}
              resolveComplaint={resolveComplaint}
              upvoteComplaint={upvoteComplaint}
              submitFeedback={submitFeedback}
              reopenComplaint={reopenComplaint}
            />
          )}
          {activeTab === 'ai-chatbot' && (
            <AIChatbot
              token={token}
              onCreateComplaint={addComplaint}
              onUnauthorized={() => {
                setUser(null);
                setToken('');
                setComplaints([]);
                setDepartments([]);
                setApiError('');
                setAuthMode(portalRole === 'citizen' ? 'landing' : 'login');
              }}
            />
          )}
          {activeTab === 'sos' && <SOSModule user={user} />}
          {activeTab === 'map' && <MapModule complaints={complaints} />}
          {activeTab === 'departments' && (user.role === 'admin' || user.role === 'superadmin') && (
            <DepartmentsModule
              departments={departments}
              onCreateDepartment={createDepartment}
              onUpdateDepartment={updateDepartment}
              onDeleteDepartment={deleteDepartment}
            />
          )}
          {activeTab === 'users' && (user.role === 'admin' || user.role === 'superadmin') && (
            <UsersModule
              token={token}
              currentUser={user}
              onUnauthorized={handleUnauthorized}
            />
          )}
          {activeTab === 'audit' && (user.role === 'admin' || user.role === 'superadmin') && (
            <AuditLogModule
              token={token}
              onUnauthorized={handleUnauthorized}
            />
          )}
          </>
          )}
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
