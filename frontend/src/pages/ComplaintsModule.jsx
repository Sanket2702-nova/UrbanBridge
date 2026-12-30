import React, { useState, useRef, useMemo, useEffect } from 'react';
import { FileSpreadsheet, Plus, X, Sparkles, MapPin, Camera, Trash2, Calendar, Search, RotateCcw, ThumbsUp, Clock, AlertTriangle, Mic, MicOff, Star } from 'lucide-react';
import ComplaintDetailModal from '../components/ComplaintDetailModal';
import LocationPicker from '../components/LocationPicker';
import { apiRequest } from '../api';
import { getSlaInfo, STATUS_FILTER_OPTIONS } from '../utils/sla';

const PRIORITY_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

export default function ComplaintsModule({ user, token, complaints, departments, addComplaint, assignComplaint, resolveComplaint, upvoteComplaint, submitFeedback, reopenComplaint }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [nearbyDuplicates, setNearbyDuplicates] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [voiceLang, setVoiceLang] = useState('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const recognitionRef = useRef(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('garbage');
  const [priority, setPriority] = useState('medium');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(19.076);
  const [lng, setLng] = useState(72.877);

  useEffect(() => {
    if (!showAddForm || !token || !lat || !lng) {
      setNearbyDuplicates([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lng: String(lng),
          radiusKm: '1',
          category,
        });
        const data = await apiRequest(`/complaints/nearby?${params.toString()}`, { token });
        if (!cancelled) {
          setNearbyDuplicates(data.complaints || []);
        }
      } catch {
        if (!cancelled) setNearbyDuplicates([]);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showAddForm, token, lat, lng, category]);
  const [imageUrl, setImageUrl] = useState('');
  const [stampLocation, setStampLocation] = useState(true);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiAutoLocked, setAiAutoLocked] = useState({ category: false, priority: false });
  const typingTimer = useRef(null);

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceStatus('Listening... speak your complaint clearly.');
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setVoiceStatus(event.error === 'not-allowed' ? 'Microphone permission denied.' : `Voice error: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = async (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (!transcript.trim()) return;
      setVoiceStatus('Translating & structuring with AI...');
      try {
        const data = await apiRequest('/ai/voice-parse', {
          method: 'POST',
          token,
          body: { text: transcript, language: voiceLang },
        });
        const parsed = data.parsed;
        if (parsed) {
          setTitle(parsed.title || transcript.slice(0, 60));
          setDescription(parsed.description || transcript);
          if (parsed.category && parsed.category !== 'others') {
            setCategory(parsed.category);
          }
          if (parsed.priority) {
            setPriority(parsed.priority);
          }
          setVoiceStatus(`Captured (${voiceLang}) & auto-filled!`);
        }
      } catch {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setVoiceStatus('Transcribed! (AI structuring unavailable)');
      }
    };

    recognition.start();
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    setPhotoError('');
    setIsProcessingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1024;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        if (stampLocation) {
          const barHeight = Math.max(46, Math.round(height * 0.1));
          ctx.fillStyle = 'rgba(10, 15, 12, 0.72)';
          ctx.fillRect(0, height - barHeight, width, barHeight);

          const fontSize = Math.max(12, Math.round(width * 0.018));
          const locText = address?.trim()
            ? address.trim().slice(0, 72)
            : `Pinned location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          const timeText = new Date().toLocaleString();

          ctx.fillStyle = '#fb923c';
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillText(`Location: ${locText}`, 14, height - barHeight + fontSize + 8);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = `${Math.max(11, fontSize - 2)}px sans-serif`;
          ctx.fillText(`Captured: ${timeText}`, 14, height - 10);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        setImageUrl(dataUrl);
        setIsProcessingPhoto(false);
      };
      img.onerror = () => {
        setPhotoError('Could not read the selected image.');
        setIsProcessingPhoto(false);
      };
      img.src = reader.result;
    };
    reader.onerror = () => {
      setPhotoError('Could not load the selected file.');
      setIsProcessingPhoto(false);
    };
    reader.readAsDataURL(file);
  };

  const runAiTriage = (nextTitle, nextDesc) => {
    clearTimeout(typingTimer.current);
    const combined = `${nextTitle} ${nextDesc}`.trim();
    if (combined.length > 5 && token) {
      typingTimer.current = setTimeout(async () => {
        try {
          const data = await apiRequest('/ai/triage', {
            method: 'POST',
            token,
            body: { description: combined },
          });
          const cls = data.classification;
          if (cls?.category && cls.category !== 'others') {
            if (!aiAutoLocked.category) {
              setCategory(cls.category);
            }
            if (!aiAutoLocked.priority && cls.priority) {
              setPriority(cls.priority);
            }
            setAiSuggestion({
              category: cls.category,
              priority: cls.priority || 'medium',
              confidence: Math.round((cls.confidence || 0.9) * 100),
              departmentName: cls.department?.name || null,
            });
          } else {
            setAiSuggestion(null);
          }
        } catch {
          setAiSuggestion(null);
        }
      }, 450);
    } else {
      setAiSuggestion(null);
    }
  };

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    runAiTriage(nextTitle, description);
  };

  const handleDescChange = (e) => {
    const text = e.target.value;
    setDescription(text);
    runAiTriage(title, text);
  };

  const applyAISuggestion = () => {
    if (aiSuggestion) {
      setCategory(aiSuggestion.category);
      setPriority(aiSuggestion.priority);
      setAiSuggestion(null);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    addComplaint({
      title,
      description,
      category,
      priority,
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=500',
      location: { address, latitude: lat, longitude: lng }
    });
    setTitle('');
    setDescription('');
    setAddress('');
    setImageUrl('');
    setAiSuggestion(null);
    setAiAutoLocked({ category: false, priority: false });
    setShowAddForm(false);
  };

  const exportCSV = () => {
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    let csv = 'ID,Title,Category,Priority,Status,Upvotes,Rating,ReopenCount,Address,CitizenName,CreatedAt,ResolvedAt\n';
    filteredComplaints.forEach(c => {
      csv += [
        escape(c.id),
        escape(c.title),
        escape(c.category),
        escape(c.priority),
        escape(c.status),
        escape(c.upvotes || 0),
        escape(c.rating ?? ''),
        escape(c.reopenCount || 0),
        escape(c.location?.address || ''),
        escape(c.citizenName || ''),
        escape(c.createdAt || ''),
        escape(c.resolutionDetails?.resolvedAt || ''),
      ].join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `urbanbridge_grievances_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    sortBy !== 'newest';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;
    const list = complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter && c.departmentName !== categoryFilter) return false;
      if (fromMs || toMs) {
        const createdMs = c.createdAt ? new Date(c.createdAt).getTime() : NaN;
        if (Number.isNaN(createdMs)) return false;
        if (fromMs && createdMs < fromMs) return false;
        if (toMs && createdMs > toMs) return false;
      }
      if (q) {
        const haystack = `${c.title} ${c.description} ${c.location?.address || ''} ${c.citizenName || ''} ${c.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (sortBy === 'priority') {
        return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [complaints, searchQuery, statusFilter, priorityFilter, categoryFilter, dateFrom, dateTo, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-2xl font-display font-bold text-white">Grievance Registration Desk</h3>
          <p className="text-sm text-slate-300">View and track citizen reported issues or assign department tasks.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={exportCSV}
            className="py-2.5 px-4 rounded-xl bg-white/[0.04] backdrop-blur-sm hover:bg-white/10 border border-white/5 hover:scale-[1.01] transition-all text-sm font-semibold flex items-center gap-2 text-slate-200 shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Export CSV Sheet
          </button>

          {user.role === 'citizen' && (
            <button
              onClick={() => setShowAddForm(true)}
              className="py-2.5 px-4 rounded-xl bg-orange-600/80 hover:bg-orange-600 border border-orange-500/30 hover:scale-[1.01] transition-all text-sm font-semibold flex items-center gap-2 text-white shadow-lg shadow-orange-500/15"
            >
              <Plus className="w-4 h-4" /> File New Complaint
            </button>
          )}
        </div>
      </div>

      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md">
          <div className="w-full max-w-2xl p-8 rounded-2xl glass-modal flex flex-col gap-5 overflow-y-auto max-h-[90vh] no-scrollbar">
            <div className="flex justify-between items-center">
              <h4 className="font-display font-bold text-xl text-white">File Civic Grievance</h4>
              <button type="button" aria-label="Close complaint form" onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Mic className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="font-semibold">Voice Filing</span>
                  <select
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value)}
                    className="py-1 px-2 rounded-lg glass-input text-[11px]"
                  >
                    <option value="en-IN" className="bg-[#141C19] text-white">English (IN)</option>
                    <option value="hi-IN" className="bg-[#141C19] text-white">हिंदी (Hindi)</option>
                    <option value="mr-IN" className="bg-[#141C19] text-white">मराठी (Marathi)</option>
                    <option value="gu-IN" className="bg-[#141C19] text-white">ગુજરાતી (Gujarati)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    isListening
                      ? 'bg-red-600/80 hover:bg-red-600 text-white animate-pulse'
                      : 'bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/30 text-orange-200'
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {isListening ? 'Stop Listening' : 'Speak Complaint'}
                </button>
                {voiceStatus && (
                  <p className="w-full text-[11px] text-emerald-300">{voiceStatus}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Grievance Title</label>
                <input 
                  type="text" required value={title} onChange={handleTitleChange}
                  placeholder="e.g. Broken water pipeline leaking on street corner"
                  className="w-full py-2.5 px-4 rounded-xl glass-input text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Describe the Issue</label>
                <textarea 
                  required value={description} onChange={handleDescChange}
                  rows="3"
                  placeholder="Explain details here. AI triage will recommend categories based on text inputs..."
                  className="w-full py-2.5 px-4 rounded-xl glass-input text-sm"
                />
              </div>

              {aiSuggestion && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between gap-2 text-xs text-emerald-300 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      AI auto-selected: <strong className="text-white capitalize">{aiSuggestion.category}</strong> &bull; Priority <strong className="text-white capitalize">{aiSuggestion.priority}</strong> ({aiSuggestion.confidence}%)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAiAutoLocked({ category: false, priority: false });
                      applyAISuggestion();
                    }}
                    className="shrink-0 py-1 px-2.5 bg-emerald-600/80 hover:bg-emerald-600 text-white rounded-lg text-[11px] font-semibold"
                  >
                    Re-apply
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Category</label>
                  <select 
                    value={category}
                    onChange={e => {
                      setCategory(e.target.value);
                      setAiAutoLocked((prev) => ({ ...prev, category: true }));
                    }}
                    className="w-full py-2.5 px-4 rounded-xl glass-input text-sm capitalize"
                  >
                    <option value="garbage" className="bg-[#141C19] text-white">Garbage / Waste Disposal</option>
                    <option value="road" className="bg-[#141C19] text-white">Road Damage / Potholes</option>
                    <option value="traffic" className="bg-[#141C19] text-white">Traffic Violations</option>
                    <option value="water" className="bg-[#141C19] text-white">Water Leakage / Supply</option>
                    <option value="light" className="bg-[#141C19] text-white">Street Light Faults</option>
                    <option value="parking" className="bg-[#141C19] text-white">Illegal Parking</option>
                    <option value="toilet" className="bg-[#141C19] text-white">Public Toilet Maintenance</option>
                    <option value="sewage" className="bg-[#141C19] text-white">Sewage Blockage</option>
                    <option value="pollution" className="bg-[#141C19] text-white">Industrial Pollution</option>
                    <option value="parks" className="bg-[#141C19] text-white">Parks &amp; Horticulture</option>
                    <option value="electricity" className="bg-[#141C19] text-white">Power &amp; Electricity</option>
                    <option value="emergency" className="bg-[#141C19] text-white">Fire &amp; Disaster Response</option>
                    <option value="animal" className="bg-[#141C19] text-white">Animal Control &amp; Welfare</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Urgency Priority</label>
                  <select 
                    value={priority}
                    onChange={e => {
                      setPriority(e.target.value);
                      setAiAutoLocked((prev) => ({ ...prev, priority: true }));
                    }}
                    className="w-full py-2.5 px-4 rounded-xl glass-input text-sm capitalize"
                  >
                    <option value="low" className="bg-[#141C19] text-white">Low (Standard SLA)</option>
                    <option value="medium" className="bg-[#141C19] text-white">Medium (Moderate Alert)</option>
                    <option value="high" className="bg-[#141C19] text-white">High (High Risk)</option>
                    <option value="critical" className="bg-[#141C19] text-white">Critical (Immediate Repair)</option>
                  </select>
                </div>
              </div>

              <LocationPicker
                address={address}
                lat={lat}
                lng={lng}
                onChange={({ address: nextAddress, lat: nextLat, lng: nextLng }) => {
                  setAddress(nextAddress);
                  setLat(nextLat);
                  setLng(nextLng);
                }}
              />

              {nearbyDuplicates.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Possible duplicate issue(s) reported nearby
                  </div>
                  <div className="space-y-1.5">
                    {nearbyDuplicates.slice(0, 3).map((dup) => (
                      <div key={dup.id} className="flex items-center justify-between gap-2 text-xs bg-black/20 rounded-lg px-2.5 py-1.5">
                        <div className="min-w-0">
                          <p className="text-slate-100 font-semibold truncate">{dup.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {dup.distanceKm} km away &bull; {dup.status} &bull; {dup.upvotes || 0} upvotes
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (upvoteComplaint) {
                              await upvoteComplaint(dup.id);
                            }
                            setShowAddForm(false);
                          }}
                          className="shrink-0 py-1 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 font-semibold flex items-center gap-1"
                        >
                          <ThumbsUp className="w-3 h-3" /> Upvote existing instead
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Photo Evidence
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={stampLocation}
                      onChange={(e) => setStampLocation(e.target.checked)}
                      className="rounded accent-orange-500"
                    />
                    Stamp location &amp; time
                  </label>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                {imageUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/30">
                    <img src={imageUrl} alt="Evidence preview" className="w-full max-h-56 object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/70 hover:bg-red-600/90 text-white transition-colors"
                      title="Remove photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessingPhoto}
                      className="py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-orange-500/15 border border-dashed border-white/20 hover:border-orange-500/50 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                    >
                      <Camera className="w-4 h-4 text-orange-400" />
                      {isProcessingPhoto ? 'Processing...' : 'Upload / Take Photo'}
                    </button>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Or paste image URL (optional)"
                      className="w-full py-2.5 px-4 rounded-xl glass-input text-xs"
                    />
                  </div>
                )}

                {photoError && <p className="text-xs text-amber-300">{photoError}</p>}
              </div>

              <div className="pt-4 border-t border-white/5 flex justify-end gap-3">
                <button 
                  type="button" onClick={() => setShowAddForm(false)}
                  className="py-2.5 px-5 rounded-xl bg-white/[0.04] text-slate-200 hover:bg-white/10 border border-white/5 hover:scale-[1.01] transition-all font-semibold shadow-sm"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="py-2.5 px-5 rounded-xl bg-orange-600/80 text-white hover:bg-orange-600 border border-orange-500/30 hover:scale-[1.01] transition-all font-semibold shadow-lg shadow-orange-500/15"
                >
                  File Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="p-4 rounded-2xl glass-dark space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, description, address, citizen..."
              className="w-full py-2 pl-9 pr-3 rounded-xl glass-input text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-2 px-3 rounded-xl glass-input text-xs"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#141C19] text-white">{opt.label}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="py-2 px-3 rounded-xl glass-input text-xs"
          >
            <option value="all" className="bg-[#141C19] text-white">All Priorities</option>
            <option value="critical" className="bg-[#141C19] text-white">Critical</option>
            <option value="high" className="bg-[#141C19] text-white">High</option>
            <option value="medium" className="bg-[#141C19] text-white">Medium</option>
            <option value="low" className="bg-[#141C19] text-white">Low</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-2 px-3 rounded-xl glass-input text-xs"
          >
            <option value="all" className="bg-[#141C19] text-white">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name} className="bg-[#141C19] text-white">{d.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Showing <strong className="text-slate-200">{filteredComplaints.length}</strong> of {complaints.length} complaints
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
              className="py-1 px-2 rounded-lg glass-input text-xs"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter to date"
              className="py-1 px-2 rounded-lg glass-input text-xs"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-1 px-2.5 rounded-lg glass-input text-xs"
            >
              <option value="newest" className="bg-[#141C19] text-white">Sort: Newest First</option>
              <option value="oldest" className="bg-[#141C19] text-white">Sort: Oldest First</option>
              <option value="priority" className="bg-[#141C19] text-white">Sort: Highest Priority</option>
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="py-1 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-200 flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredComplaints.length === 0 ? (
        <div className="p-10 rounded-2xl glass-dark text-center space-y-2">
          <p className="text-slate-200 font-semibold">No complaints match your filters</p>
          <p className="text-xs text-slate-400">Try clearing the search query or selecting a different status, priority, or department.</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredComplaints.map(c => (
          <div 
            key={c.id} 
            onClick={() => setSelectedComplaint(c)}
            className="group rounded-2xl glass-dark glass-hover overflow-hidden flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="h-44 w-full bg-[#E5E8E4] overflow-hidden relative">
                <img 
                  src={c.imageUrl || 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=500'} 
                  alt={c.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                
                <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                  <span className={`py-0.5 px-2 rounded-lg text-[9px] font-bold uppercase tracking-widest shadow-md ${
                    c.priority === 'critical' || c.priority === 'high'
                      ? 'bg-red-600 text-white'
                      : c.priority === 'medium'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800/85 text-slate-100 backdrop-blur-sm border border-white/15'
                  }`}>
                    {c.priority}
                  </span>
                </div>

                {(() => {
                  const sla = getSlaInfo(c);
                  return (
                    <div className="absolute top-3 right-3">
                      <span className={`py-0.5 px-2 rounded-lg text-[9px] font-bold uppercase tracking-wider shadow-md flex items-center gap-1 backdrop-blur-sm border ${
                        sla.isResolved
                          ? sla.isOverdue
                            ? 'bg-amber-950/90 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-950/90 text-emerald-300 border-emerald-500/30'
                          : sla.isOverdue
                          ? 'bg-red-700/95 text-white border-red-400/40 animate-pulse'
                          : 'bg-slate-900/85 text-slate-200 border-white/15'
                      }`}>
                        {sla.isOverdue && !sla.isResolved ? <AlertTriangle className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                        {sla.label}
                      </span>
                    </div>
                  );
                })()}
                
                <div className="absolute bottom-3 right-3">
                  <span className={`py-1 px-3 rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 border capitalize backdrop-blur-sm ${
                    c.status === 'resolved'
                      ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/30'
                      : c.status === 'assigned' || c.status === 'in-progress'
                      ? 'bg-orange-950/90 text-orange-300 border-orange-500/30'
                      : 'bg-slate-900/85 text-slate-200 border-white/15'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      c.status === 'resolved' ? 'bg-emerald-400' : c.status === 'assigned' || c.status === 'in-progress' ? 'bg-orange-400' : 'bg-slate-400'
                    }`}></span>
                    {c.status}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider">{c.category} department</span>
                <h4 className="font-display font-bold text-white text-base leading-snug line-clamp-1">{c.title}</h4>
                <p className="text-slate-300 text-xs line-clamp-2 leading-relaxed">{c.description}</p>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-transparent flex justify-between items-center gap-2 text-xs text-slate-300">
              <span className="flex items-center gap-1 min-w-0 truncate"><MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />{c.location.address.split(',')[0]}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (upvoteComplaint) upvoteComplaint(c.id);
                  }}
                  title={c.hasUpvoted ? 'Remove upvote' : 'Upvote this issue'}
                  className={`py-0.5 px-2 rounded-md border flex items-center gap-1 text-[11px] font-semibold transition-colors ${
                    c.hasUpvoted
                      ? 'bg-orange-500/20 border-orange-400/40 text-orange-300'
                      : 'bg-white/[0.04] hover:bg-white/10 border-white/10 text-slate-300'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  {c.upvotes || 0}
                </button>
                {c.rating > 0 && (
                  <span className="flex items-center gap-0.5 text-amber-300 font-semibold text-[11px]" title="Citizen Rating">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {c.rating}
                  </span>
                )}
                <span className="flex items-center gap-1 text-slate-300">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {selectedComplaint && (
        <ComplaintDetailModal 
          user={user} 
          token={token}
          complaint={selectedComplaint} 
          departments={departments}
          assignComplaint={assignComplaint}
          resolveComplaint={resolveComplaint}
          submitFeedback={submitFeedback}
          reopenComplaint={reopenComplaint}
          onClose={() => setSelectedComplaint(null)} 
        />
      )}
    </div>
  );
}
