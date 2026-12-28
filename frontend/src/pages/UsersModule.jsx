import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UserPlus, Users, Trash2, ShieldCheck, Mail, Phone } from 'lucide-react';
import { apiRequest } from '../api';

const ROLE_BADGE = {
  superadmin: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
  admin: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
  officer: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  citizen: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
};

export default function UsersModule({ token, currentUser, onUnauthorized }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('admin');
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/users', { token });
      setUsers(data.users || []);
      setError('');
    } catch (err) {
      if (err.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/users', {
        method: 'POST',
        token,
        body: {
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          phone: phone.trim(),
        },
      });
      setUsers((prev) => [data.user, ...prev]);
      setSuccess(`Created ${data.user.role} account for ${data.user.name} (${data.user.email}).`);
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setRole('admin');
    } catch (err) {
      if (err.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete ${u.role} account "${u.name}" (${u.email})?`)) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/users/${u.id}`, {
        method: 'DELETE',
        token,
      });
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      setSuccess(`Removed ${u.name} (${u.email}).`);
    } catch (err) {
      if (err.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to delete user');
    }
  };

  const filteredUsers = useMemo(
    () => (roleFilter === 'all' ? users : users.filter((u) => u.role === roleFilter)),
    [users, roleFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
            Super Admin — Manage Admins &amp; Officers
          </h3>
          <p className="text-sm text-slate-400">
            Create new administrator and field officer accounts and manage portal access.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-300 py-1.5 px-3 rounded-full bg-white/[0.04] border border-white/10">
          {users.length} total accounts
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-sm">
          {success}
        </div>
      )}

      <form onSubmit={handleCreate} className="p-5 rounded-2xl glass-dark space-y-4">
        <h4 className="font-display font-semibold text-white text-sm uppercase tracking-wider flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-orange-400" /> Create Admin / Officer Account
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (e.g. name@smartcity.gov)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          >
            <option value="admin" className="bg-[#141C19] text-white">Role: Admin</option>
            <option value="officer" className="bg-[#141C19] text-white">Role: Officer</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="py-2.5 px-4 rounded-xl bg-orange-600/80 hover:bg-orange-600 disabled:opacity-60 border border-orange-500/30 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating...' : 'Create Account'}
          </button>
        </div>
      </form>

      <div className="p-5 rounded-2xl glass-dark space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display font-semibold text-white text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-400" /> Directory
          </h4>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="py-1.5 px-3 rounded-lg glass-input text-xs"
          >
            <option value="all" className="bg-[#141C19] text-white">All Roles</option>
            <option value="superadmin" className="bg-[#141C19] text-white">Super Admins</option>
            <option value="admin" className="bg-[#141C19] text-white">Admins</option>
            <option value="officer" className="bg-[#141C19] text-white">Officers</option>
            <option value="citizen" className="bg-[#141C19] text-white">Citizens</option>
          </select>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400">Loading accounts...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-slate-400 font-semibold text-xs">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">Phone</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => {
                  const canDelete = u.id !== currentUser?.id && u.role !== 'superadmin';
                  return (
                    <tr key={u.id} className="text-slate-300 hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-white">{u.name}</td>
                      <td className="py-3 pr-4">
                        <span className={`inline-block py-0.5 px-2 rounded-full text-[10px] font-bold uppercase tracking-wider border ${ROLE_BADGE[u.role] || 'bg-white/[0.04] text-slate-300 border-white/10'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {u.email}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                          <Phone className="w-3.5 h-3.5" />
                          {u.phone || '—'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            title={`Delete ${u.name}`}
                            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-slate-300 hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
