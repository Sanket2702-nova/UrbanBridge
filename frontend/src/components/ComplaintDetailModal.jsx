import React, { useState, useEffect } from 'react';
import { X, MapPin, CheckCircle2, Clock, UserCheck, FilePlus2, Sparkles, AlertTriangle, Star, RotateCcw } from 'lucide-react';
import { apiRequest } from '../api';
import { getSlaInfo } from '../utils/sla';
import BeforeAfterSlider from './BeforeAfterSlider';

export default function ComplaintDetailModal({ user, token, complaint, departments, assignComplaint, resolveComplaint, submitFeedback, reopenComplaint, onClose }) {
  const initialDept = (() => {
    const candidates = [complaint.departmentName, complaint.category];
    const match = candidates.find((name) => name && departments.some((d) => d.name === name));
    return match || departments[0]?.name || '';
  })();
  const [selectedDept, setSelectedDept] = useState(initialDept);
  const [officerName, setOfficerName] = useState(complaint.officerName || 'Ramesh Kumar');
  const [priority, setPriority] = useState(complaint.priority || 'medium');
  const [showAssign, setShowAssign] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const isAdmin = user.role === 'admin' || user.role === 'superadmin';

  useEffect(() => {
    if (!isAdmin || complaint.status === 'resolved' || !token) return;
    let cancelled = false;

    const runAiTriage = async () => {
      setAiLoading(true);
      try {
        const text = `${complaint.title || ''} ${complaint.description || ''}`.trim();
        if (!text) return;
        const data = await apiRequest('/ai/triage', {
          method: 'POST',
          token,
          body: { description: text },
        });
        if (cancelled) return;
        const cls = data.classification;
        if (!cls) return;

        const suggestedKey = cls.department?.name || cls.category;
        const matchedDept = departments.find((d) => d.name === suggestedKey);
        if (matchedDept) {
          setSelectedDept(matchedDept.name);
        }
        if (cls.priority) {
          setPriority(cls.priority);
        }
        setAiRecommendation({
          deptLabel: matchedDept?.label || suggestedKey,
          priority: cls.priority || complaint.priority,
          confidence: Math.round((cls.confidence || 0.9) * 100),
        });
      } catch {
        // Leave default selection if AI triage fails
      } finally {
        if (!cancelled) setAiLoading(false);
      }
    };

    runAiTriage();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, token, complaint.id, complaint.title, complaint.description, complaint.status, complaint.priority, departments]);

  const [notes, setNotes] = useState('');
  const [compImage, setCompImage] = useState('');
  const [showResolve, setShowResolve] = useState(false);

  const [rating, setRating] = useState(complaint.rating || 0);
  const [feedbackNotes, setFeedbackNotes] = useState(complaint.feedbackNotes || '');
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [showReopen, setShowReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!submitFeedback || rating < 1) return;
    setFeedbackSaving(true);
    try {
      await submitFeedback(complaint.id, rating, feedbackNotes);
      onClose();
    } finally {
      setFeedbackSaving(false);
    }
  };

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    if (!reopenComplaint || !reopenReason.trim()) return;
    setReopening(true);
    try {
      await reopenComplaint(complaint.id, reopenReason.trim());
      setShowReopen(false);
      onClose();
    } finally {
      setReopening(false);
    }
  };

  const handleInstantDispatch = async () => {
    if (aiLoading || assigning || !selectedDept) return;
    setAssigning(true);
    try {
      await assignComplaint(complaint.id, selectedDept, officerName, priority);
      setShowAssign(false);
      onClose();
    } finally {
      setAssigning(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    await handleInstantDispatch();
  };

  const handleResolveSubmit = (e) => {
    e.preventDefault();
    resolveComplaint(complaint.id, notes, compImage);
    setShowResolve(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md">
      <div className="w-full max-w-3xl p-8 rounded-2xl glass-modal flex flex-col gap-6 overflow-y-auto max-h-[90vh] no-scrollbar">
        <div className="flex justify-between items-start gap-4">
          <div>
            <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider capitalize">{complaint.category} Grievance Details</span>
            <h3 className="text-2xl font-display font-extrabold text-white mt-1">{complaint.title}</h3>
            <div className="flex gap-2.5 items-center mt-2 flex-wrap">
              <span className="py-0.5 px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-widest text-slate-200 bg-white/[0.04] border border-white/5">
                Priority: {complaint.priority}
              </span>
              <span className="py-0.5 px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-widest text-slate-200 bg-white/[0.04] border border-white/5">
                Status: {complaint.status}
              </span>
              {(() => {
                const sla = getSlaInfo(complaint);
                return (
                  <span className={`py-0.5 px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-widest border flex items-center gap-1 ${
                    sla.isResolved
                      ? sla.isOverdue
                        ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      : sla.isOverdue
                      ? 'bg-red-500/20 text-red-300 border-red-400/40'
                      : 'bg-white/[0.04] text-slate-200 border-white/5'
                  }`}>
                    {sla.isOverdue && !sla.isResolved ? <AlertTriangle className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                    {sla.label}
                  </span>
                );
              })()}
              <span className="text-xs text-slate-400 font-medium">Filed by {complaint.citizenName} on {new Date(complaint.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <button type="button" aria-label="Close complaint details" onClick={onClose} className="p-1.5 rounded bg-white/[0.04] border border-white/5 hover:bg-white/10 text-slate-200 transition-all hover:scale-105 shadow-sm">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <div className="w-full h-56 rounded-xl overflow-hidden border border-white/5 bg-[#141C19]">
              <img src={complaint.imageUrl} alt={complaint.title} className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1">Grievance Description</span>
              <p className="text-sm text-slate-200 leading-relaxed bg-white/[0.02] p-4 rounded-xl border border-white/5 shadow-sm">{complaint.description}</p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col gap-1.5 text-sm shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-orange-400" />GPS Location Coordinates</span>
                <strong className="text-white">{complaint.location.address}</strong>
                <span className="text-xs text-slate-400">Lat: {complaint.location.latitude} &bull; Lng: {complaint.location.longitude}</span>
              </div>

              {complaint.departmentName && (
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-1 text-sm shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Assigned Cell & Officer</span>
                  <div className="flex justify-between items-center text-white font-semibold">
                    <span className="capitalize">{complaint.departmentName} Department</span>
                    <span className="text-xs text-slate-400">Officer: {complaint.officerName}</span>
                  </div>
                </div>
              )}

              {complaint.status === 'resolved' && complaint.resolutionDetails && (
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/30 space-y-3 shadow-sm">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Resolution Proof</span>
                  <p className="text-xs text-emerald-300 italic">"{complaint.resolutionDetails.completionNotes}"</p>
                  {complaint.resolutionDetails.completionImageUrl && (
                    complaint.imageUrl ? (
                      <BeforeAfterSlider
                        beforeSrc={complaint.imageUrl}
                        afterSrc={complaint.resolutionDetails.completionImageUrl}
                        alt={complaint.title}
                      />
                    ) : (
                      <div className="h-28 rounded-lg overflow-hidden border border-emerald-900/20 bg-[#141C19]">
                        <img src={complaint.resolutionDetails.completionImageUrl} className="w-full h-full object-cover" alt="Resolution" />
                      </div>
                    )
                  )}
                </div>
              )}

              {complaint.reopenCount > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 space-y-1">
                  <span className="font-bold uppercase tracking-wider text-[10px] flex items-center gap-1 text-amber-300">
                    <RotateCcw className="w-3 h-3" /> Reopened {complaint.reopenCount}x
                  </span>
                  {complaint.reopenedReason && <p className="italic">"{complaint.reopenedReason}"</p>}
                </div>
              )}

              {user.role === 'citizen' && complaint.status === 'resolved' && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Verify &amp; Rate Resolution</span>
                    {complaint.rating && (
                      <span className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {complaint.rating}/5 Saved
                      </span>
                    )}
                  </div>

                  {!showReopen ? (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1 transition-transform hover:scale-110"
                            aria-label={`Rate ${star} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-600 hover:text-amber-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs text-slate-400 ml-1">
                          {rating > 0 ? `${rating} / 5` : 'Tap to rate'}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={feedbackNotes}
                        onChange={(e) => setFeedbackNotes(e.target.value)}
                        placeholder="Optional comment about the fix..."
                        className="w-full py-1.5 px-3 rounded-lg glass-input text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={rating < 1 || feedbackSaving}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                        >
                          {feedbackSaving ? 'Saving...' : 'Confirm & Save Rating'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowReopen(true)}
                          className="py-1.5 px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 text-xs font-semibold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> Not Fixed
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleReopenSubmit} className="space-y-2.5">
                      <textarea
                        required
                        rows="2"
                        value={reopenReason}
                        onChange={(e) => setReopenReason(e.target.value)}
                        placeholder="Explain why this issue still needs attention..."
                        className="w-full py-1.5 px-3 rounded-lg glass-input text-xs"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={reopening}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-red-600/80 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          {reopening ? 'Reopening...' : 'Reopen Complaint'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowReopen(false)}
                          className="py-1.5 px-3 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-300 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {user.role !== 'citizen' && complaint.rating && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/20 text-xs text-amber-200 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    Citizen Rating: {complaint.rating}/5
                  </span>
                  {complaint.feedbackNotes && <span className="text-slate-300 italic truncate max-w-[180px]">"{complaint.feedbackNotes}"</span>}
                </div>
              )}

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-orange-400" />
                  Status Timeline
                </span>
                <ol className="relative border-l border-white/10 ml-2 space-y-3 pl-4 text-xs">
                  <li className="relative">
                    <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-orange-500 ring-4 ring-[#141C19] flex items-center justify-center" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white flex items-center gap-1"><FilePlus2 className="w-3 h-3 text-orange-400" />Complaint Registered</span>
                      <span className="text-[11px] text-slate-400">{complaint.createdAt ? new Date(complaint.createdAt).toLocaleString() : '—'}</span>
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5">Filed by {complaint.citizenName || 'Citizen'}</p>
                  </li>
                  <li className="relative">
                    <span className={`absolute -left-[21px] top-0.5 w-3 h-3 rounded-full ring-4 ring-[#141C19] ${
                      complaint.status === 'assigned' || complaint.status === 'in-progress' || complaint.status === 'resolved'
                        ? 'bg-sky-400'
                        : 'bg-slate-600'
                    }`} />
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold flex items-center gap-1 ${
                        complaint.status === 'pending' ? 'text-slate-500' : 'text-white'
                      }`}>
                        <UserCheck className="w-3 h-3 text-sky-400" />Assigned to Department
                      </span>
                      {(complaint.status !== 'pending' && complaint.updatedAt) && (
                        <span className="text-[11px] text-slate-400">{new Date(complaint.updatedAt).toLocaleDateString()}</span>
                      )}
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      {complaint.departmentName ? (
                        <span className="capitalize">{complaint.departmentName} Department{complaint.officerName ? ` • ${complaint.officerName}` : ''}</span>
                      ) : 'Awaiting dispatch'}
                    </p>
                  </li>
                  <li className="relative">
                    <span className={`absolute -left-[21px] top-0.5 w-3 h-3 rounded-full ring-4 ring-[#141C19] ${
                      complaint.status === 'resolved' ? 'bg-emerald-400' : 'bg-slate-600'
                    }`} />
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold flex items-center gap-1 ${
                        complaint.status === 'resolved' ? 'text-emerald-300' : 'text-slate-500'
                      }`}>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />Resolved
                      </span>
                      {complaint.resolutionDetails?.resolvedAt && (
                        <span className="text-[11px] text-slate-400">{new Date(complaint.resolutionDetails.resolvedAt).toLocaleString()}</span>
                      )}
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      {complaint.status === 'resolved'
                        ? (complaint.resolutionDetails?.completionNotes || 'Marked resolved')
                        : 'Pending resolution'}
                    </p>
                  </li>
                </ol>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 flex flex-col gap-2">
              {isAdmin && complaint.status !== 'resolved' && (
                <>
                  {aiLoading && (
                    <div className="p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-[11px] text-orange-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse shrink-0" />
                      Running AI triage to select department &amp; priority...
                    </div>
                  )}
                  {!aiLoading && aiRecommendation && (
                    <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        AI ready: <strong className="text-white">{aiRecommendation.deptLabel}</strong> &bull; Priority <strong className="text-white capitalize">{aiRecommendation.priority}</strong> ({aiRecommendation.confidence}%)
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={aiLoading || assigning || !selectedDept}
                    onClick={handleInstantDispatch}
                    className="w-full py-2.5 px-4 rounded-xl bg-orange-600/80 hover:bg-orange-600 disabled:opacity-60 border border-orange-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 hover:scale-[1.01] transition-all font-semibold text-white text-sm shadow-md"
                  >
                    {assigning
                      ? 'Dispatching...'
                      : aiLoading
                      ? 'Analyzing with AI...'
                      : 'Assign Department / Dispatch Officer'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAssign(!showAssign)}
                    className="self-center text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-2 transition-colors focus:outline-none"
                  >
                    {showAssign ? 'Hide manual override' : 'Override department / officer manually'}
                  </button>

                  {showAssign && (
                    <form onSubmit={handleAssignSubmit} className="p-4 rounded-xl bg-[#141C19]/50 border border-white/5 mt-1 space-y-3 text-sm shadow-inner">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Target Department</label>
                        <select 
                          value={selectedDept} onChange={e => setSelectedDept(e.target.value)}
                          className="w-full py-1.5 px-3 rounded glass-input text-xs capitalize"
                        >
                          {departments.map(d => (
                            <option key={d.id} value={d.name} className="bg-[#141C19] text-white">{d.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Officer Name</label>
                        <input 
                          type="text" required value={officerName} onChange={e => setOfficerName(e.target.value)}
                          className="w-full py-1.5 px-3 rounded glass-input text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Set Priority</label>
                        <select 
                          value={priority} onChange={e => setPriority(e.target.value)}
                          className="w-full py-1.5 px-3 rounded glass-input text-xs"
                        >
                          <option value="low" className="bg-[#141C19] text-white">Low</option>
                          <option value="medium" className="bg-[#141C19] text-white">Medium</option>
                          <option value="high" className="bg-[#141C19] text-white">High</option>
                          <option value="critical" className="bg-[#141C19] text-white">Critical</option>
                        </select>
                      </div>
                      <button type="submit" className="w-full py-2 rounded bg-orange-600/80 hover:bg-orange-600 border border-orange-500/30 hover:scale-[1.01] transition-all text-white text-xs font-semibold shadow-sm">
                        Confirm Assign Dispatch
                      </button>
                    </form>
                  )}
                </>
              )}

              {user.role === 'officer' && complaint.status === 'assigned' && (
                <>
                  <button 
                    onClick={() => setShowResolve(!showResolve)}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 border border-emerald-500/30 hover:scale-[1.01] transition-all text-white font-semibold text-sm shadow-md"
                  >
                    Mark Resolved / Upload Proof
                  </button>

                  {showResolve && (
                    <form onSubmit={handleResolveSubmit} className="p-4 rounded-xl bg-[#141C19]/50 border border-white/5 mt-2 space-y-3 text-sm shadow-inner">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Resolution Actions Notes</label>
                        <textarea 
                          required value={notes} onChange={e => setNotes(e.target.value)}
                          rows="2" placeholder="Describe how the issue was fixed..."
                          className="w-full py-1.5 px-3 rounded glass-input text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Proof Image URL</label>
                        <input 
                          type="text" value={compImage} onChange={e => setCompImage(e.target.value)}
                          placeholder="e.g. Image showing cleanup"
                          className="w-full py-1.5 px-3 rounded glass-input text-xs"
                        />
                      </div>
                      <button type="submit" className="w-full py-2 rounded bg-emerald-600/85 hover:bg-emerald-600 border border-emerald-500/30 hover:scale-[1.01] transition-all text-white text-xs font-semibold shadow-sm">
                        Submit Resolution Evidence
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
