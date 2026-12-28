import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { UserPlus, Users, Trash2, ShieldCheck, Mail, Phone, MapPin, Pencil, Check, X } from 'lucide-react';
import { apiRequest } from '../api';

const ROLE_BADGE = {
  superadmin: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
  admin: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
  officer: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  citizen: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
};

const AREA_SUGGESTIONS = [
  'Andheri West',
  'Santacruz',
  'Juhu',
  'Bandra',
  'Kurla',
  'Dadar',
  'Powai',
  'Borivali',
  'Malad',
  'Ghatkopar',
  'Nava-Vadaj',
  'Navrangpura',
];

export default function UsersModule({ token, currentUser, onUnauthorized }) {
  const isSuperAdmin = currentUser?.role === 'superadmin';
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState(isSuperAdmin ? 'all' : 'officer');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(isSuperAdmin ? '' : currentUser?.area || '');
  const [role, setRole] = useState(isSuperAdmin ? 'admin' : 'officer');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editArea, setEditArea] = useState('');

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
          role: isSuperAdmin ? role : 'officer',
          phone: phone.trim(),
          area: area.trim(),
        },
      });
      setUsers((prev) => [data.user, ...prev]);
      const areaText = data.user.area ? ` in ${data.user.area}` : '';
      setSuccess(`Created ${data.user.role} account for ${data.user.name}${areaText}.`);
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setArea(isSuperAdmin ? '' : currentUser?.area || '');
      setRole(isSuperAdmin ? 'admin' : 'officer');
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

  const handleSaveArea = async (u) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/users/${u.id}`, {
        method: 'PATCH',
        token,
        body: { area: editArea.trim() },
      });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? data.user : item)));
      setEditingId(null);
      setSuccess(`Updated area for ${data.user.name} to ${data.user.area || 'Unassigned'}.`);
    } catch (err) {
      if (err.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(err.message || 'Failed to update area');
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
      <datalist id="urbanbridge-areas">
        {AREA_SUGGESTIONS.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
            {isSuperAdmin ? 'Super Admin — Admins, Officers & Areas' : 'Officer & Area Management'}
          </h3>
          <p className="text-sm text-slate-400">
            {isSuperAdmin
              ? 'Create admins & officers and assign each account to a city area/ward.'
              : `Create and assign field officers${currentUser?.area ? ` for ${currentUser.area}` : ' to city areas/wards'}.`}
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-300 py-1.5 px-3 rounded-full bg-white/[0.04] border border-white/10">
          {users.length} {isSuperAdmin ? 'total accounts' : 'officers'}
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
          <UserPlus className="w-4 h-4 text-orange-400" />
          {isSuperAdmin ? 'Create Admin / Officer Account' : 'Create Officer Account'}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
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
          <input
            type="text"
            list="urbanbridge-areas"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area / Ward (e.g. Andheri West)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <div className="flex gap-2">
            {isSuperAdmin && (
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="flex-1 py-2.5 px-3 rounded-xl glass-input text-xs"
              >
                <option value="admin" className="bg-[#141C19] text-white">Role: Admin</option>
                <option value="officer" className="bg-[#141C19] text-white">Role: Officer</option>
              </select>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 rounded-xl bg-orange-600/80 hover:bg-orange-600 disabled:opacity-60 border border-orange-500/30 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      </form>

      <div className="p-5 rounded-2xl glass-dark space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display font-semibold text-white text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-400" /> Directory
          </h4>
          {isSuperAdmin && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="py-1.5 px-3 rounded-lg glass-input text-xs"
            >
              <option value="all" className="bg-[#141C19] text-white">All Staff</option>
              <option value="superadmin" className="bg-[#141C19] text-white">Super Admins</option>
              <option value="admin" className="bg-[#141C19] text-white">Admins</option>
              <option value="officer" className="bg-[#141C19] text-white">Officers</option>
            </select>
          )}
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
                  <th className="pb-3">Area / Ward</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">Phone</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => {
                  const canEditArea = isSuperAdmin
                    ? u.role === 'admin' || u.role === 'officer'
                    : u.role === 'officer';
                  const canDelete = isSuperAdmin
                    ? u.id !== currentUser?.id && u.role !== 'superadmin'
                    : u.role === 'officer';
                  const isEditing = editingId === u.id;

                  return (
                    <tr key={u.id} className="text-slate-300 hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-white">{u.name}</td>
                      <td className="py-3 pr-4">
                        <span className={`inline-block py-0.5 px-2 rounded-full text-[10px] font-bold uppercase tracking-wider border ${ROLE_BADGE[u.role] || 'bg-white/[0.04] text-slate-300 border-white/10'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              list="urbanbridge-areas"
                              value={editArea}
                              onChange={(e) => setEditArea(e.target.value)}
                              placeholder="Assign area..."
                              className="py-1 px-2 rounded-lg glass-input text-xs w-36"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveArea(u)}
                              title="Save area"
                              className="p-1 rounded bg-emerald-600/80 hover:bg-emerald-600 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              title="Cancel"
                              className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-400" />
                            <span className={u.area ? 'text-slate-200' : 'text-slate-500 italic'}>
                              {u.area || 'All / Unassigned'}
                            </span>
                            {canEditArea && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(u.id);
                                  setEditArea(u.area || '');
                                }}
                                title={u.area ? 'Edit area' : 'Assign area'}
                                className="py-0.5 px-2 rounded-md bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/30 text-orange-300 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                                {u.area ? 'Edit' : 'Assign Area'}
                              </button>
                            )}
                          </span>
                        )}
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
