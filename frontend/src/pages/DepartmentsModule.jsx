import React, { useState } from 'react';
import { Building2, Plus, Pencil, Trash2, Mail, Phone, X, Check } from 'lucide-react';

export default function DepartmentsModule({
  departments,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
}) {
  const [name, setName] = useState('');
  const [headEmail, setHeadEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', headEmail: '', phone: '' });

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onCreateDepartment({ name: name.trim().toLowerCase(), headEmail: headEmail.trim(), phone: phone.trim() });
      setName('');
      setHeadEmail('');
      setPhone('');
    } catch (err) {
      setError(err.message || 'Failed to add department');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (dept) => {
    setError('');
    setEditingId(dept.id);
    setEditForm({ name: dept.name, headEmail: dept.headEmail, phone: dept.phone });
  };

  const saveEdit = async (id) => {
    setError('');
    try {
      await onUpdateDepartment(id, {
        name: editForm.name.trim().toLowerCase(),
        headEmail: editForm.headEmail.trim(),
        phone: editForm.phone.trim(),
      });
      setEditingId(null);
    } catch (err) {
      setError(err.message || 'Failed to update department');
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.label || dept.name}"?`)) return;
    setError('');
    try {
      await onDeleteDepartment(dept.id);
    } catch (err) {
      setError(err.message || 'Failed to delete department');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-orange-400" />
            Department Management
          </h3>
          <p className="text-sm text-slate-400">
            Add, edit, or remove municipal departments available for complaint dispatch.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-300 py-1.5 px-3 rounded-full bg-white/[0.04] border border-white/10">
          {departments.length} departments
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="p-5 rounded-2xl glass-dark space-y-4">
        <h4 className="font-display font-semibold text-white text-sm uppercase tracking-wider flex items-center gap-2">
          <Plus className="w-4 h-4 text-orange-400" /> Add New Department
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key (e.g. drainage)"
            pattern="[a-zA-Z0-9_-]+"
            title="Use letters, numbers, hyphens, or underscores"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <input
            type="email"
            required
            value={headEmail}
            onChange={(e) => setHeadEmail(e.target.value)}
            placeholder="Head Email (e.g. head@smartcity.gov)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <input
            type="text"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (e.g. +919999988894)"
            className="py-2.5 px-3 rounded-xl glass-input text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="py-2.5 px-4 rounded-xl bg-orange-600/80 hover:bg-orange-600 disabled:opacity-60 border border-orange-500/30 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Adding...' : 'Add Department'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => {
          const isEditing = editingId === dept.id;
          return (
            <div key={dept.id} className="p-5 rounded-2xl glass-dark space-y-3 flex flex-col justify-between">
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full py-2 px-3 rounded-lg glass-input text-xs"
                  />
                  <input
                    type="email"
                    value={editForm.headEmail}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, headEmail: e.target.value }))}
                    className="w-full py-2 px-3 rounded-lg glass-input text-xs"
                  />
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full py-2 px-3 rounded-lg glass-input text-xs"
                  />
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => saveEdit(dept.id)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-white/[0.06] hover:bg-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-white text-base capitalize">
                          {dept.label || dept.name}
                        </h4>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-orange-400">
                          {dept.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(dept)}
                          title="Edit department"
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(dept)}
                          title="Delete department"
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-slate-300 hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-white/5 text-xs text-slate-300">
                      <p className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{dept.headEmail}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{dept.phone}</span>
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
