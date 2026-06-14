import { useState, useEffect } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// ─── Helper: get today's date as YYYY-MM-DD ───────────────────────────────────
const todayStr = () => new Date().toISOString().split('T')[0];

// ─── Status badge configs ──────────────────────────────────────────────────────
const TRAINING_STATUS = {
  Assigned: {
    label: 'Assigned',
    bg: 'bg-neutral-950',
    text: 'text-white',
    border: 'border-black',
    dot: 'bg-white',
  },
  Completed: {
    label: 'Completed',
    bg: 'bg-neutral-950',
    text: 'text-white',
    border: 'border-black',
    dot: 'bg-white',
  },
  Absent: {
    label: 'Absent',
    bg: 'bg-neutral-50',
    text: 'text-neutral-500',
    border: 'border-neutral-200',
    dot: 'bg-neutral-400',
  },
};

const CERT_STATUS = {
  Valid: {
    label: 'Valid',
    bg: 'bg-neutral-950',
    text: 'text-white',
    border: 'border-black',
    icon: '✅',
  },
  Expired: {
    label: 'Expired',
    bg: 'bg-neutral-50',
    text: 'text-neutral-500',
    border: 'border-neutral-200',
    icon: '❌',
  },
  'Expiring Soon': {
    label: 'Expiring Soon',
    bg: 'bg-orange-50',
    text: 'text-orange-600',
    border: 'border-orange-200',
    icon: '⚠️',
  },
};

// ─── Circular Progress Ring ───────────────────────────────────────────────────
function ProgressRing({ pct, size = 112, stroke = 10, color = '#000000' }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f5f5f5" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1)' }}
      />
    </svg>
  );
}

// ─── Star Rating Picker ───────────────────────────────────────────────────────
function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="text-2xl transition-transform duration-100 hover:scale-125 focus:outline-none"
          aria-label={`Rate ${star} stars`}
        >
          <span className={(hovered || value) >= star ? 'text-orange-500' : 'text-neutral-200'}>★</span>
        </button>
      ))}
    </div>
  );
}

// ─── Mode Badge ───────────────────────────────────────────────────────────────
function ModeBadge({ mode }) {
  const online = mode?.toLowerCase() === 'online';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${
        online
          ? 'bg-neutral-50 text-neutral-600 border-neutral-200'
          : 'bg-neutral-950 text-white border-black'
      }`}
    >
      {online ? '🌐' : '🏢'} {mode || '—'}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState('my-trainings');

  // ── Tab 1: Trainings ──
  const [trainings, setTrainings] = useState([]);
  const [trainingsLoading, setTrainingsLoading] = useState(true);

  // feedback modal state
  const [feedbackTarget, setFeedbackTarget] = useState(null); // assignment id
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);

  // attendance marking in-progress ids
  const [markingIds, setMarkingIds] = useState([]);

  // ── Tab 2: Certifications ──
  const [certs, setCerts] = useState([]);
  const [certsLoading, setCertsLoading] = useState(true);

  // ── Tab 3: Skill Progress ──
  const [profileSkills, setProfileSkills] = useState([]);

  // ── Token ──
  const token = localStorage.getItem('authToken');

  // ── Fetch Profile Skills ──
  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/employees/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.skills) {
          setProfileSkills(data.skills);
        }
      } catch (err) {
        console.error("Failed to load skills:", err);
      }
    }
    fetchProfile();
  }, [token]);

  // ── Fetch Trainings ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab !== 'my-trainings' && activeTab !== 'skill-progress') return;
    async function fetchTrainings() {
      setTrainingsLoading(true);
      try {
        const res = await fetch('/api/training/assignments?employee=me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch trainings');
        setTrainings(data.assignments || data || []);
      } catch (err) {
        toast.error(err.message || 'Could not load training assignments');
      } finally {
        setTrainingsLoading(false);
      }
    };
    fetchTrainings();
  }, [activeTab]);

  // ── Fetch Certifications ─────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab !== 'certifications') return;
    async function fetchCerts() {
      setCertsLoading(true);
      try {
        const res = await fetch('/api/training/certifications?employee=me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch certifications');
        setCerts(data.certifications || data || []);
      } catch (err) {
        toast.error(err.message || 'Could not load certifications');
      } finally {
        setCertsLoading(false);
      }
    };
    fetchCerts();
  }, [activeTab]);

  // ── Mark Attendance ──────────────────────────────────────────────────────────
  async function handleMarkAttendance(assignment) {
    setMarkingIds((prev) => [...prev, assignment._id]);
    try {
      const res = await fetch(`/api/training/assignments/${assignment._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'Completed' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not mark attendance');

      setTrainings((prev) =>
        prev.map((t) =>
          t._id === assignment._id ? { ...t, status: 'Completed' } : t
        )
      );
      toast.success(`✅ Attendance marked for "${assignment.programName || assignment.program}"!`);
      // Open feedback modal
      setFeedbackTarget(assignment._id);
      setFeedbackRating(0);
      setFeedbackComment('');
    } catch (err) {
      toast.error(`❌ ${err.message || 'Failed to mark attendance'}`);
    } finally {
      setMarkingIds((prev) => prev.filter((id) => id !== assignment._id));
    }
  };

  // ── Submit Feedback ──────────────────────────────────────────────────────────
  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (!feedbackRating) {
      toast.warning('⚠️ Please select a rating before submitting.');
      return;
    }
    setFeedbackSubmitting(true);
    try {
      const res = await fetch('/api/training/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assignmentId: feedbackTarget,
          rating: feedbackRating,
          comments: feedbackComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Feedback submission failed');
      toast.success('🎉 Feedback submitted successfully!');
      setFeedbackTarget(null);
    } catch (err) {
      toast.error(`❌ ${err.message || 'Could not submit feedback'}`);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  // ── Computed: progress ───────────────────────────────────────────────────────
  const completedCount = trainings.filter((t) => t.status === 'Completed').length;
  const totalCount = trainings.length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const canMarkAttendance = (assignment) => {
    if (assignment.status !== 'Assigned') return false;
    const scheduled = assignment.scheduledDate || assignment.date;
    if (!scheduled) return false;
    return scheduled.split('T')[0] <= todayStr();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer
        position="top-right"
        autoClose={3500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
        toastClassName="!text-[10px] !font-black !uppercase !tracking-widest !rounded-2xl !shadow-lg"
      />

      {/* ── Sidebar ── */}
      <EmployeeSidebar activeModule="training" />

      {/* ── Main Content ── */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-white scrollbar-thin scrollbar-thumb-black">

        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
          <div className="flex items-center gap-3">
             <span className="text-3xl opacity-80">🎓</span>
             <div>
               <h1 className="text-3xl font-black text-black tracking-tight uppercase">
                 Training & Development
               </h1>
               <p className="text-xs text-gray-400 mt-1 font-bold uppercase tracking-wider">
                 Track your learning assignments, certifications, and growth milestones
               </p>
             </div>
          </div>
          {/* Live clock */}
          <div className="flex items-center gap-3 bg-neutral-50 px-5 py-3 rounded-2xl border border-neutral-200 shadow-sm h-fit">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-widest text-black">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex flex-wrap gap-2 mb-8">
          {[
            { id: 'my-trainings', label: 'My Trainings', icon: '🎓' },
            { id: 'certifications', label: 'My Certifications', icon: '🏅' },
            { id: 'skill-progress', label: 'Skill Progress', icon: '📊' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              id={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 border shadow-sm ${
                activeTab === tab.id
                  ? 'bg-black text-white border-black shadow-black/10'
                  : 'bg-white text-gray-400 border-neutral-200 hover:border-black hover:text-black'
              }`}
            >
              <span className="text-sm leading-none opacity-80">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════════════════
            TAB 1 — MY TRAININGS
        ══════════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'my-trainings' && (
          <div className="space-y-8">

            {/* ── Completion Progress Banner ── */}
            <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 sm:p-8 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-8">
                {/* Ring */}
                <div className="relative flex-shrink-0 flex items-center justify-center bg-neutral-50 rounded-2xl p-4 border border-neutral-100" style={{ width: 144, height: 144 }}>
                  <ProgressRing pct={completionPct} size={112} color="#000000" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-black leading-none font-mono">{completionPct}%</span>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">done</span>
                  </div>
                </div>

                {/* Text summary */}
                <div className="flex-1 space-y-4">
                  <div>
                    <h2 className="text-lg font-black uppercase tracking-tight text-black">
                      Completion Progress
                    </h2>
                    <p className="text-sm text-gray-500 mt-2 font-bold">
                      You've completed <span className="font-black text-black bg-neutral-100 px-2 py-0.5 rounded-md">{completedCount}</span> of{' '}
                      <span className="font-black text-black bg-neutral-100 px-2 py-0.5 rounded-md">{totalCount}</span> assigned training sessions.
                    </p>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-neutral-100 h-3 rounded-full overflow-hidden border border-neutral-200">
                    <div
                      className="h-full rounded-full bg-black transition-all duration-700"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>

                  {/* Stat pills */}
                  <div className="flex flex-wrap gap-3 pt-2">
                    {[
                      { label: 'Completed', count: trainings.filter(t => t.status === 'Completed').length, color: 'bg-black text-white border-black' },
                      { label: 'Assigned', count: trainings.filter(t => t.status === 'Assigned').length, color: 'bg-white text-black border-neutral-300' },
                      { label: 'Absent', count: trainings.filter(t => t.status === 'Absent').length, color: 'bg-neutral-50 text-neutral-500 border-neutral-200' },
                    ].map((pill) => (
                      <span
                        key={pill.label}
                        className={`text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-lg border ${pill.color}`}
                      >
                        {pill.label}: {pill.count}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Training Cards ── */}
            {trainingsLoading ? (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-8 animate-pulse">
                    <div className="flex gap-5">
                      <div className="w-14 h-14 rounded-2xl bg-neutral-100" />
                      <div className="flex-1 space-y-3">
                        <div className="h-4 bg-neutral-100 rounded w-2/5" />
                        <div className="h-3 bg-neutral-100 rounded w-1/3" />
                        <div className="h-3 bg-neutral-100 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : trainings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-3xl border border-neutral-200 shadow-sm">
                <span className="text-6xl mb-5 opacity-40">📭</span>
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No Trainings Assigned</h3>
                <p className="text-sm text-gray-500 mt-2 font-bold max-w-xs">You have no training assignments yet. Check back later.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {trainings.map((assignment) => {
                  const statusCfg = TRAINING_STATUS[assignment.status] || TRAINING_STATUS.Assigned;
                  const showMarkBtn = canMarkAttendance(assignment);
                  const isMarking = markingIds.includes(assignment._id);
                  const isFeedbackOpen = feedbackTarget === assignment._id;

                  return (
                    <div
                      key={assignment._id}
                      className="bg-white rounded-3xl border border-neutral-200 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-neutral-300 transition-all duration-300 overflow-hidden group"
                    >
                      {/* Card header accent */}
                      <div
                        className={`h-2 w-full ${
                          assignment.status === 'Completed'
                            ? 'bg-black'
                            : assignment.status === 'Absent'
                            ? 'bg-neutral-300'
                            : 'bg-orange-500'
                        }`}
                      />

                      <div className="p-6 sm:p-8 space-y-6">
                        {/* Top row */}
                        <div className="flex items-start justify-between gap-4">
                          {/* Icon + title */}
                          <div className="flex items-start gap-4">
                            <div
                              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${statusCfg.bg} border ${statusCfg.border} ${statusCfg.text}`}
                            >
                              🎓
                            </div>
                            <div>
                              <h3 className="text-lg font-black text-black tracking-tight leading-snug">
                                {assignment.programName || assignment.program || 'Untitled Program'}
                              </h3>
                              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mt-1">
                                {assignment.trainer ? `Trainer: ${assignment.trainer}` : 'Trainer: —'}
                              </p>
                            </div>
                          </div>

                          {/* Status badge */}
                          <span
                            className={`flex-shrink-0 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border shadow-sm ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                            {statusCfg.label}
                          </span>
                        </div>

                        {/* Meta row */}
                        <div className="flex flex-wrap items-center gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                          <ModeBadge mode={assignment.mode} />
                          <span className="text-[9px] font-black uppercase tracking-widest text-black bg-white border border-neutral-200 px-3 py-1.5 rounded-md shadow-sm">
                            📅 {formatDate(assignment.scheduledDate || assignment.date)}
                          </span>
                          {assignment.duration && (
                            <span className="text-[9px] font-black uppercase tracking-widest text-black bg-white border border-neutral-200 px-3 py-1.5 rounded-md shadow-sm">
                              ⏳ {assignment.duration}
                            </span>
                          )}
                          {assignment.venue && (
                            <span className="text-[9px] font-black uppercase tracking-widest text-black bg-white border border-neutral-200 px-3 py-1.5 rounded-md shadow-sm">
                              📍 {assignment.venue}
                            </span>
                          )}
                        </div>

                        {/* Mark Attendance button */}
                        {showMarkBtn && (
                          <button
                            type="button"
                            id={`mark-attendance-${assignment._id}`}
                            disabled={isMarking}
                            onClick={() => handleMarkAttendance(assignment)}
                            className="w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                          >
                            {isMarking ? (
                              <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Marking...
                              </>
                            ) : (
                              '✅ Mark Attendance'
                            )}
                          </button>
                        )}

                        {/* Completed confirmation */}
                        {assignment.status === 'Completed' && !isFeedbackOpen && (
                          <div className="flex items-center gap-3 bg-neutral-950 border border-black rounded-2xl px-5 py-4">
                            <span className="text-white text-lg">✅</span>
                            <span className="text-[9px] font-black uppercase tracking-widest text-white">
                              Training completed successfully
                            </span>
                          </div>
                        )}

                        {/* ── Feedback Form (inline, after marking) ── */}
                        {isFeedbackOpen && (
                          <form
                            onSubmit={handleFeedbackSubmit}
                            className="bg-neutral-50 border border-neutral-200 rounded-3xl p-6 space-y-5"
                          >
                            <h4 className="text-[11px] font-black uppercase tracking-widest text-black flex items-center gap-2">
                              📝 Share Your Feedback
                            </h4>

                            {/* Star rating */}
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-widest text-gray-500">
                                Your Rating
                              </label>
                              <div className="bg-white p-3 rounded-2xl border border-neutral-200 w-fit">
                                 <StarRating value={feedbackRating} onChange={setFeedbackRating} />
                              </div>
                            </div>

                            {/* Comments */}
                            <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-widest text-gray-500">
                                Comments <span className="text-gray-400 opacity-50">(optional)</span>
                              </label>
                              <textarea
                                value={feedbackComment}
                                onChange={(e) => setFeedbackComment(e.target.value)}
                                rows={3}
                                placeholder="Share your experience, suggestions..."
                                className="w-full resize-none text-sm font-bold text-black bg-white border border-neutral-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black placeholder:text-gray-400 transition-all shadow-sm"
                              />
                            </div>

                            {/* Buttons */}
                            <div className="flex gap-3 pt-2">
                              <button
                                type="submit"
                                disabled={feedbackSubmitting}
                                className="flex-1 py-3.5 rounded-2xl bg-black hover:bg-neutral-900 text-white text-[10px] font-black uppercase tracking-widest transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                              >
                                {feedbackSubmitting ? (
                                  <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Submitting...
                                  </>
                                ) : (
                                  'Submit Feedback'
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setFeedbackTarget(null)}
                                className="px-6 py-3.5 rounded-2xl border border-neutral-300 text-gray-500 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-black hover:border-black transition-all bg-transparent"
                              >
                                Skip
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════════════════
            TAB 2 — MY CERTIFICATIONS
        ══════════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'certifications' && (
          <div className="space-y-8">

            {/* Summary strip */}
            {!certsLoading && certs.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {[
                  { label: 'Valid', count: certs.filter(c => c.status === 'Valid').length, bg: 'bg-black border-black', text: 'text-white', icon: '✅', iconBg: 'bg-neutral-800' },
                  { label: 'Expiring Soon', count: certs.filter(c => c.status === 'Expiring Soon').length, bg: 'bg-orange-50 border-orange-200', text: 'text-orange-600', icon: '⚠️', iconBg: 'bg-orange-200/50' },
                  { label: 'Expired', count: certs.filter(c => c.status === 'Expired').length, bg: 'bg-neutral-50 border-neutral-200', text: 'text-neutral-500', icon: '❌', iconBg: 'bg-white' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-3xl border ${stat.bg} shadow-sm p-6 flex items-center gap-5 transition-transform hover:-translate-y-1 duration-300`}
                  >
                    <div className={`w-14 h-14 rounded-2xl ${stat.iconBg} flex items-center justify-center text-2xl shadow-sm border border-black/5`}>
                      {stat.icon}
                    </div>
                    <div>
                      <p className={`text-3xl font-black ${stat.text} font-mono leading-none`}>{stat.count}</p>
                      <p className={`text-[9px] font-black uppercase tracking-widest mt-1.5 ${stat.text.includes('white') ? 'text-gray-400' : stat.text}`}>{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── Certification Cards ── */}
            {certsLoading ? (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-8 animate-pulse">
                    <div className="flex gap-5">
                      <div className="w-14 h-14 rounded-2xl bg-neutral-100" />
                      <div className="flex-1 space-y-3">
                        <div className="h-4 bg-neutral-100 rounded w-2/5" />
                        <div className="h-3 bg-neutral-100 rounded w-1/3" />
                        <div className="h-3 bg-neutral-100 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : certs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-3xl border border-neutral-200 shadow-sm">
                <span className="text-6xl mb-5 opacity-40">🏅</span>
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No Certifications Found</h3>
                <p className="text-sm text-gray-500 mt-2 font-bold max-w-xs">Your earned certifications will appear here once added by HR.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {certs.map((cert) => {
                  const statusKey = cert.status === 'Valid' ? 'Valid' : cert.status === 'Expired' ? 'Expired' : 'Expiring Soon';
                  const statusCfg = CERT_STATUS[statusKey] || CERT_STATUS.Valid;

                  return (
                    <div
                      key={cert._id}
                      className="bg-white rounded-3xl border border-neutral-200 shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-neutral-300 transition-all duration-300 overflow-hidden group"
                    >
                      {/* Accent bar */}
                      <div
                        className={`h-2 w-full ${
                          statusKey === 'Valid'
                            ? 'bg-black'
                            : statusKey === 'Expired'
                            ? 'bg-neutral-300'
                            : 'bg-orange-500'
                        }`}
                      />

                      <div className="p-6 sm:p-8 space-y-6">
                        {/* Top row */}
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div
                              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${statusCfg.bg} border ${statusCfg.border} ${statusCfg.text}`}
                            >
                              🏅
                            </div>
                            <div>
                              <h3 className="text-lg font-black text-black tracking-tight leading-snug">
                                {cert.name || cert.certName || 'Unnamed Certificate'}
                              </h3>
                              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mt-1">
                                {cert.issuingBody || cert.issuer || '—'}
                              </p>
                            </div>
                          </div>

                          {/* Status badge */}
                          <span
                            className={`flex-shrink-0 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border shadow-sm ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            {statusCfg.icon} {statusCfg.label}
                          </span>
                        </div>

                        {/* Dates grid */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl px-4 py-3 group-hover:border-black transition-colors">
                            <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">Issue Date</p>
                            <p className="text-sm font-black text-black mt-1 font-mono">{formatDate(cert.issueDate)}</p>
                          </div>
                          <div
                            className={`rounded-2xl px-4 py-3 border transition-colors ${
                              statusKey === 'Valid'
                                ? 'bg-black border-black text-white'
                                : statusKey === 'Expired'
                                ? 'bg-neutral-50 border-neutral-200 group-hover:border-neutral-400'
                                : 'bg-orange-50 border-orange-200 group-hover:border-orange-400'
                            }`}
                          >
                            <p className={`text-[9px] font-black uppercase tracking-widest ${statusKey === 'Valid' ? 'text-gray-400' : 'text-gray-500'}`}>Expiry Date</p>
                            <p
                              className={`text-sm font-black mt-1 font-mono ${
                                statusKey === 'Valid'
                                  ? 'text-white'
                                  : statusKey === 'Expired'
                                  ? 'text-neutral-500'
                                  : 'text-orange-600'
                              }`}
                            >
                              {formatDate(cert.expiryDate)}
                            </p>
                          </div>
                        </div>

                        {/* Download button */}
                        {cert.certificateUrl ? (
                          <a
                            href={cert.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            id={`download-cert-${cert._id}`}
                            className="flex items-center justify-center gap-3 w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-white border-2 border-neutral-200 text-black hover:bg-black hover:text-white hover:border-black transition-all active:scale-[0.98]"
                          >
                            ⬇️ Download Certificate
                          </a>
                        ) : (
                          <div className="flex items-center justify-center gap-3 w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-neutral-50 border border-neutral-200 text-neutral-400 cursor-not-allowed">
                            📄 No File Available
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 3: Skill Progress ── */}
        {activeTab === 'skill-progress' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="bg-white rounded-3xl border border-neutral-200 p-6 md:p-8 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-black text-black uppercase tracking-tight">Skill Development Progress</h2>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Growth hours map vs employee skills portfolio</p>
              </div>

              {profileSkills.length === 0 ? (
                <div className="text-center py-12 text-[10px] font-black uppercase text-neutral-400 tracking-widest bg-neutral-50/50 rounded-2xl border border-dashed border-neutral-200">
                  No skills registered on your profile. Update profile details to see skill tracking metrics.
                </div>
              ) : (
                <div className="space-y-6">
                  {profileSkills.map((skill, index) => {
                    const matchedTrainings = trainings.filter(t => 
                      t.status === 'Completed' && 
                      (t.programName || t.program || '').toLowerCase().includes(skill.toLowerCase())
                    );
                    const completedHours = matchedTrainings.reduce((sum, t) => {
                      const match = (t.duration || '').match(/(\d+)/);
                      return sum + (match ? parseInt(match[1]) : 3);
                    }, 0);

                    const targetHours = 12;
                    const progressPct = Math.min(100, Math.round((completedHours / targetHours) * 100));

                    return (
                      <div key={index} className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200 hover:border-black transition-all">
                        <div className="flex justify-between items-center mb-3">
                          <div>
                            <span className="text-xs font-black text-black uppercase tracking-tight">{skill}</span>
                            <span className="block text-[8px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                              {completedHours} of {targetHours} development hours completed
                            </span>
                          </div>
                          <span className="text-[10px] font-mono font-black text-orange-500 bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-lg">
                            {progressPct}% Proficiency
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-neutral-200 h-2.5 rounded-full overflow-hidden border border-neutral-300">
                          <div 
                            className="bg-black h-full rounded-full transition-all duration-500" 
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>

                        {/* Detailed subtext */}
                        <div className="mt-3 flex items-center justify-between text-[8px] font-black uppercase tracking-widest text-neutral-400">
                          <span>Target: {targetHours} Hrs</span>
                          <span>{matchedTrainings.length} completed courses</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
