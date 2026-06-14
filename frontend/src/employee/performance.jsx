import { useState, useEffect } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import EmployeeSidebar from '../components/EmployeeSidebar';

/* ─────────────────────── helpers ─────────────────────── */
const API = '';

function authHeaders() {
  const token = localStorage.getItem('authToken');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

function StarDisplay({ rating, max = 5, size = 'md' }) {
  const sz = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-lg';
  return (
    <span className={`flex gap-0.5 ${sz}`} aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={i < Math.round(rating) ? 'text-orange-500' : 'text-neutral-200'}
        >
          ★
        </span>
      ))}
    </span>
  );
}

function StarPicker({ value, onChange, max = 5 }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Select rating">
      {Array.from({ length: max }).map((_, i) => {
        const star = i + 1;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            className={`transition-transform hover:scale-125 leading-none focus:outline-none ${
              star <= (hover || value) ? 'text-orange-500 drop-shadow-sm' : 'text-neutral-200'
            }`}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}

function ProgressBar({ percent, color = 'black', animate = true }) {
  const colors = {
    black: 'bg-black',
    orange: 'bg-orange-500',
    neutral: 'bg-neutral-300',
  };
  const clamped = Math.min(100, Math.max(0, percent || 0));
  return (
    <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden">
      <div
        className={`h-full rounded-full ${colors[color] || colors.black} ${animate ? 'transition-all duration-700 ease-out' : ''}`}
        style={{ width: `${clamped}%` }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    open:       'bg-neutral-950 text-white border-black',
    closed:     'bg-neutral-50  text-neutral-600 border-neutral-200',
    pending:    'bg-orange-50   text-orange-600  border-orange-200',
    completed:  'bg-neutral-950 text-white border-black',
    active:     'bg-neutral-950 text-white border-black',
    inactive:   'bg-neutral-50  text-neutral-400 border-neutral-200',
  };
  const cls = map[(status || '').toLowerCase()] || map.inactive;
  return (
    <span className={`inline-block px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border shadow-sm ${cls}`}>
      {status || 'N/A'}
    </span>
  );
}

function Skeleton({ lines = 3 }) {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`h-4 bg-neutral-100 rounded-full ${i % 3 === 2 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

function EmptyState({ icon, title, sub }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center bg-white rounded-3xl border border-neutral-200 shadow-sm">
      <span className="text-5xl opacity-40">{icon}</span>
      <div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{title}</p>
        {sub && <p className="text-xs text-gray-400 font-bold max-w-xs mt-1">{sub}</p>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════ */
/*                       TAB 1 — GOALS                    */
/* ══════════════════════════════════════════════════════════════════════════════ */
function GoalsTab() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('authToken');
      if (!token) { window.location.href = '/'; return; }
      setLoading(true);
      try {
        const res = await fetch(`${API}/api/performance/my-kpis`, {
          headers: authHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setGoals(Array.isArray(data) ? data : data.goals || []);
        } else {
          const r2 = await fetch(`${API}/api/performance/reviews?self=true`, {
            headers: authHeaders(),
          });
          if (r2.ok) {
            const d2 = await r2.json();
            setGoals(Array.isArray(d2) ? d2 : d2.goals || d2.reviews || []);
          } else {
            toast.error('Failed to load goals.');
          }
        }
      } catch {
        toast.error('Network error while fetching goals.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const colorByPercent = (p) => {
    if (p >= 50) return 'black';
    if (p >= 25) return 'neutral';
    return 'orange';
  };

  return (
    <section aria-label="My Goals and KPIs" className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-black tracking-tight">My Goals & KPIs</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">
            Live progress against your assigned performance targets
          </p>
        </div>
        <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest bg-neutral-50 px-3 py-1.5 rounded-md border border-neutral-200">
          <span className="w-2.5 h-2.5 rounded-full bg-black inline-block" />
          <span className="text-gray-500">50%+ On track</span>
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block ml-2" />
          <span className="text-gray-500">At risk</span>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-8">
              <Skeleton lines={4} />
            </div>
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState icon="🎯" title="No goals assigned yet" sub="Your manager hasn't assigned KPI goals for this cycle." />
      ) : (
        <div className="space-y-6">
          {goals.map((goal, idx) => {
            const pct = goal.targetValue ? Math.round((goal.currentValue || 0) / goal.targetValue * 100) : Number(goal.completionPercent ?? goal.completion ?? goal.progress ?? 0);
            const col = colorByPercent(pct);
            return (
              <div
                key={goal._id || goal.id || idx}
                className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 sm:p-8 hover:shadow-md hover:scale-[1.01] hover:border-neutral-300 transition-all duration-300 group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-black text-black truncate tracking-tight">{goal.title || goal.name || 'Untitled Goal'}</h3>
                    {goal.description && (
                      <p className="text-sm text-gray-500 mt-2 font-bold line-clamp-2 max-w-2xl">{goal.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusBadge status={goal.status} />
                  </div>
                </div>

                {/* KPI Metrics row */}
                <div className="grid grid-cols-3 gap-4 mb-8 text-center">
                  <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200 group-hover:border-black transition-colors">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Target</p>
                    <p className="text-lg font-black text-black font-mono">{goal.targetValue ?? goal.target ?? '—'}</p>
                  </div>
                  <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200 group-hover:border-black transition-colors">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Current</p>
                    <p className="text-lg font-black text-black font-mono">{goal.currentValue ?? goal.current ?? '—'}</p>
                  </div>
                  <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200 group-hover:border-black transition-colors">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Due Date</p>
                    <p className="text-[10px] font-black text-black font-mono mt-2">
                      {goal.dueDate ? new Date(goal.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-100">
                  <div className="flex justify-between items-center mb-2.5">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Completion</span>
                    <span className={`text-[11px] font-black font-mono ${col === 'black' ? 'text-black' : col === 'orange' ? 'text-orange-500' : 'text-neutral-500'}`}>
                      {pct}%
                    </span>
                  </div>
                  <ProgressBar percent={pct} color={col} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════ */
/*                  TAB 2 — APPRAISALS                    */
/* ══════════════════════════════════════════════════════════════════════════════ */
function AppraisalsTab() {
  const [cycles, setCycles]         = useState([]);
  const [pips, setPips]             = useState([]);
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(null); // cycleId being submitted
  const [forms, setForms]           = useState({});   // { [cycleId]: { selfRating, selfComments } }

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('authToken');
      if (!token) { window.location.href = '/'; return; }
      setLoading(true);
      try {
        const [cyclesRes, pipsRes] = await Promise.all([
          fetch(`${API}/api/performance/cycles`, { headers: authHeaders() }),
          fetch(`${API}/api/performance/pips?employee=me`, { headers: authHeaders() }),
        ]);

        if (cyclesRes.ok) {
          const d = await cyclesRes.json();
          const arr = Array.isArray(d) ? d : d.cycles || [];
          setCycles(arr);
          const initForms = {};
          arr.forEach((c) => {
            initForms[c._id || c.id] = { selfRating: 0, selfComments: '' };
          });
          setForms(initForms);
        } else {
          toast.error('Failed to load appraisal cycles.');
        }

        if (pipsRes.ok) {
          const pd = await pipsRes.json();
          setPips(Array.isArray(pd) ? pd : pd.pips || []);
        }
      } catch {
        toast.error('Network error while fetching appraisals.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updateForm = (cycleId, field, value) => {
    setForms((prev) => ({ ...prev, [cycleId]: { ...prev[cycleId], [field]: value } }));
  };

  async function handleSelfAppraisalSubmit(cycle) {
    const cycleId = cycle._id || cycle.id;
    const { selfRating, selfComments } = forms[cycleId] || {};
    if (!selfRating || selfRating < 1) {
      toast.warning('⚠️ Please select a self-rating before submitting.');
      return;
    }
    setSubmitting(cycleId);
    try {
      const res = await fetch(`${API}/api/performance/reviews`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ cycleId, selfRating, selfComments, type: 'self' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Submission failed.');
      toast.success('🎉 Self-appraisal submitted successfully!');
      setCycles((prev) =>
        prev.map((c) =>
          (c._id || c.id) === cycleId
            ? { ...c, selfAppraisalSubmitted: true, myReview: data.review || data }
            : c
        )
      );
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setSubmitting(null);
    }
  };

  const pipColors = {
    active:   'border-black bg-neutral-950 text-white',
    closed:   'border-neutral-200 bg-neutral-50 text-black',
    completed:'border-neutral-200 bg-white text-black',
  };

  return (
    <section aria-label="Appraisal History" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-black tracking-tight">Appraisal History</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Your performance cycle records and self-assessment submissions</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2].map((k) => (
            <div key={k} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-8">
              <Skeleton lines={5} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* ── Appraisal Cycles ── */}
          {cycles.length === 0 ? (
            <EmptyState icon="📋" title="No appraisal cycles found" sub="You haven't participated in any appraisal cycles yet." />
          ) : (
            <div className="space-y-6 mb-10">
              {cycles.map((cycle, idx) => {
                const cycleId = cycle._id || cycle.id;
                const myRating = cycle.myRating ?? cycle.selfRating ?? null;
                const isOpen = (cycle.status || '').toLowerCase() === 'open';
                const selfPending = isOpen && !cycle.selfAppraisalSubmitted && myRating === null;
                const form = forms[cycleId] || { selfRating: 0, selfComments: '' };

                return (
                  <div
                    key={cycleId || idx}
                    className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden hover:shadow-md hover:border-neutral-300 transition-all duration-300"
                  >
                    {/* Cycle header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 border-b border-neutral-100 bg-neutral-50/50">
                      <div>
                        <h3 className="text-lg font-black text-black tracking-tight">{cycle.name || cycle.cycleName || `Cycle ${idx + 1}`}</h3>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                          {cycle.startDate ? new Date(cycle.startDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : ''}
                          {cycle.endDate ? ` — ${new Date(cycle.endDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        {myRating !== null && <StarDisplay rating={myRating} size="md" />}
                        <StatusBadge status={cycle.status} />
                      </div>
                    </div>

                    {/* Cycle details */}
                    <div className="px-6 py-5 sm:px-8 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center border-b border-neutral-100">
                      {[
                        { label: 'Cycle Type', val: cycle.type || cycle.cycleType || '—' },
                        { label: 'My Rating', val: myRating !== null ? `${myRating}/5` : 'Pending' },
                        { label: 'Mgr Rating', val: cycle.managerRating != null ? `${cycle.managerRating}/5` : '—' },
                        { label: 'Final Score', val: cycle.finalScore != null ? `${cycle.finalScore}/5` : '—' },
                      ].map(({ label, val }) => (
                        <div key={label} className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200">
                          <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</p>
                          <p className="text-sm font-black text-black font-mono">{val}</p>
                        </div>
                      ))}
                    </div>

                    {/* Self-appraisal form for open + pending cycles */}
                    {selfPending && (
                      <div className="p-6 sm:p-8 bg-neutral-50/30">
                        <div className="flex items-center gap-3 mb-6 bg-orange-50 border border-orange-200 p-4 rounded-2xl">
                          <span className="text-orange-500 text-xl">⚠️</span>
                          <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">
                            Self-Appraisal Pending — Complete Before Deadline
                          </p>
                        </div>

                        <div className="space-y-6">
                          <div>
                            <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">
                              Your Self Rating
                            </label>
                            <StarPicker
                              value={form.selfRating}
                              onChange={(v) => updateForm(cycleId, 'selfRating', v)}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`self-comments-${cycleId}`}
                              className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3"
                            >
                              Comments & Highlights
                            </label>
                            <textarea
                              id={`self-comments-${cycleId}`}
                              rows={5}
                              placeholder="Describe your key achievements, contributions, and areas for improvement..."
                              value={form.selfComments}
                              onChange={(e) => updateForm(cycleId, 'selfComments', e.target.value)}
                              className="w-full px-5 py-4 rounded-2xl border border-neutral-200 text-sm font-bold text-black placeholder-gray-400 bg-white focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 resize-none transition-all shadow-sm"
                            />
                          </div>
                          <button
                            type="button"
                            id={`submit-self-appraisal-${cycleId}`}
                            disabled={submitting === cycleId}
                            onClick={() => handleSelfAppraisalSubmit(cycle)}
                            className="px-8 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-white text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all active:scale-[0.98] shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 w-full sm:w-auto"
                          >
                            {submitting === cycleId ? (
                              <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Submitting...
                              </>
                            ) : (
                              '✅ Submit Self-Appraisal'
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Submitted confirmation */}
                    {isOpen && cycle.selfAppraisalSubmitted && (
                      <div className="p-6 sm:p-8">
                        <div className="px-6 py-4 rounded-2xl border border-neutral-950 bg-black flex items-center gap-3">
                          <span className="text-white text-lg">✅</span>
                          <p className="text-[9px] font-black text-white uppercase tracking-widest">Self-appraisal submitted successfully</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── PIP Status ── */}
          {pips.length > 0 && (
            <div className="mt-10">
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest mb-4">Performance Improvement Plans (PIP)</h3>
              <div className="space-y-4">
                {pips.map((pip, idx) => {
                  const colorClass = pipColors[(pip.status || '').toLowerCase()] || pipColors.closed;
                  return (
                    <div key={pip._id || pip.id || idx} className={`rounded-3xl border p-6 sm:p-8 shadow-sm ${colorClass}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div>
                          <p className={`text-lg font-black tracking-tight ${colorClass.includes('bg-neutral-950') ? 'text-white' : 'text-black'}`}>{pip.title || pip.name || 'Performance Improvement Plan'}</p>
                          <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${colorClass.includes('bg-neutral-950') ? 'text-gray-400' : 'text-gray-500'}`}>
                            {pip.startDate ? `Started: ${new Date(pip.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
                            {pip.endDate ? ` • Due: ${new Date(pip.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
                          </p>
                        </div>
                        <StatusBadge status={pip.status} />
                      </div>
                      {pip.description && <p className={`text-sm font-bold ${colorClass.includes('bg-neutral-950') ? 'text-gray-300' : 'text-gray-600'}`}>{pip.description}</p>}
                      {pip.goals && pip.goals.length > 0 && (
                        <ul className="mt-4 space-y-2 bg-white/10 p-4 rounded-2xl border border-white/20">
                          {pip.goals.map((g, gi) => (
                            <li key={gi} className={`text-sm font-bold flex gap-3 ${colorClass.includes('bg-neutral-950') ? 'text-white' : 'text-black'}`}>
                              <span className={`flex-shrink-0 ${colorClass.includes('bg-neutral-950') ? 'text-gray-500' : 'text-gray-400'}`}>→</span> {g}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════ */
/*                TAB 3 — MANAGER FEEDBACK                */
/* ══════════════════════════════════════════════════════════════════════════════ */
function FeedbackTab() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('authToken');
      if (!token) { window.location.href = '/'; return; }
      setLoading(true);
      try {
        const res = await fetch(`${API}/api/performance/reviews?type=manager&employee=me`, {
          headers: authHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setReviews(Array.isArray(data) ? data : data.reviews || []);
        } else {
          toast.error('Failed to load manager feedback.');
        }
      } catch {
        toast.error('Network error while fetching manager feedback.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const sentimentColor = (rating) => {
    if (rating >= 4) return { bg: 'bg-black text-white', border: 'border-black', dot: 'bg-white', label: 'text-gray-300', text: 'text-white' };
    if (rating >= 3) return { bg: 'bg-white text-black', border: 'border-neutral-200', dot: 'bg-black', label: 'text-gray-500', text: 'text-black' };
    return { bg: 'bg-orange-50 text-black', border: 'border-orange-200', dot: 'bg-orange-500', label: 'text-orange-600', text: 'text-black' };
  };

  const ratingLabel = (r) => {
    if (r >= 5) return 'Exceptional';
    if (r >= 4) return 'Exceeds Expectations';
    if (r >= 3) return 'Meets Expectations';
    if (r >= 2) return 'Needs Improvement';
    return 'Unsatisfactory';
  };

  return (
    <section aria-label="Manager Feedback" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-black tracking-tight">Manager Feedback</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Reviews and evaluations submitted by your reporting manager</p>
        </div>
        <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest bg-neutral-50 px-4 py-2 rounded-xl border border-neutral-200">
          {reviews.length} Review{reviews.length !== 1 ? 's' : ''} Found
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2].map((k) => (
            <div key={k} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-8">
              <Skeleton lines={5} />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon="💬"
          title="No manager reviews yet"
          sub="Your manager hasn't submitted a review for you yet. Check back after your appraisal cycle closes."
        />
      ) : (
        <div className="space-y-6">
          {reviews.map((review, idx) => {
            const rating = review.managerRating ?? review.rating ?? 0;
            const sentiment = sentimentColor(rating);
            const managerName = review.managerName || review.reviewerName || review.reviewer?.name || 'Manager';
            const managerAvatar = managerName.charAt(0).toUpperCase();
            const reviewDate = review.submittedAt || review.createdAt || review.date;

            return (
              <div
                key={review._id || review.id || idx}
                className={`rounded-3xl border shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200 ${sentiment.border} ${sentiment.bg}`}
              >
                {/* Card header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-6 sm:px-8 sm:py-8">
                  <div className="flex items-center gap-5">
                    {/* Manager avatar */}
                    <div className="w-14 h-14 rounded-2xl bg-neutral-200 flex items-center justify-center text-black font-black text-xl flex-shrink-0">
                      {managerAvatar}
                    </div>
                    <div>
                      <p className={`text-lg font-black tracking-tight ${sentiment.text}`}>{managerName}</p>
                      <p className={`text-[9px] font-black uppercase tracking-widest mt-1 ${sentiment.label}`}>
                        {review.managerTitle || review.reviewerTitle || 'Reporting Manager'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StarDisplay rating={rating} size="lg" />
                    <span className={`text-[10px] font-black uppercase tracking-widest ${sentiment.label}`}>
                      {ratingLabel(rating)}
                    </span>
                  </div>
                </div>

                {/* Divider */}
                <div className={`border-t opacity-20 ${sentiment.border} mx-6 sm:mx-8`} />

                {/* Content body */}
                <div className="px-6 py-6 sm:px-8 sm:py-8 space-y-6">
                  {/* Cycle / period info */}
                  {(review.cycleName || review.cycle?.name || review.period) && (
                    <div className={`flex items-center gap-3 text-[10px] font-black uppercase tracking-widest ${sentiment.label}`}>
                      <span className={`w-2 h-2 rounded-full ${sentiment.dot}`} />
                      {review.cycleName || review.cycle?.name || review.period}
                    </div>
                  )}

                  {/* Main comments */}
                  {(review.comments || review.managerComments || review.feedback) && (
                    <blockquote className={`border-l-4 pl-5 ${sentiment.border.includes('black') ? 'border-neutral-800' : 'border-neutral-200'}`}>
                      <p className={`text-base font-bold leading-relaxed italic ${sentiment.text}`}>
                        "{review.comments || review.managerComments || review.feedback}"
                      </p>
                    </blockquote>
                  )}

                  {/* Strengths & improvements */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(review.strengths?.length > 0 || review.strengths) && (
                      <div className={`rounded-2xl p-5 border ${sentiment.border.includes('black') ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                        <p className={`text-[9px] font-black uppercase tracking-widest mb-3 ${sentiment.border.includes('black') ? 'text-gray-400' : 'text-gray-500'}`}>Strengths</p>
                        {Array.isArray(review.strengths)
                          ? review.strengths.map((s, si) => (
                              <p key={si} className={`text-sm font-bold flex gap-2.5 mb-2 ${sentiment.text}`}><span className="text-black flex-shrink-0 opacity-50">✓</span>{s}</p>
                            ))
                          : <p className={`text-sm font-bold ${sentiment.text}`}>{review.strengths}</p>
                        }
                      </div>
                    )}
                    {(review.improvements?.length > 0 || review.areasForImprovement?.length > 0) && (
                      <div className={`rounded-2xl p-5 border ${sentiment.border.includes('black') ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                        <p className={`text-[9px] font-black uppercase tracking-widest mb-3 ${sentiment.border.includes('black') ? 'text-orange-500' : 'text-orange-600'}`}>Areas to Improve</p>
                        {(review.improvements || review.areasForImprovement || []).map((s, si) => (
                          <p key={si} className={`text-sm font-bold flex gap-2.5 mb-2 ${sentiment.text}`}><span className="text-orange-500 flex-shrink-0">→</span>{s}</p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer: date + status */}
                  <div className={`flex items-center justify-between pt-4 border-t ${sentiment.border.includes('black') ? 'border-neutral-800' : 'border-neutral-100'}`}>
                    <span className={`text-[9px] font-black uppercase tracking-widest font-mono ${sentiment.label}`}>
                      {reviewDate
                        ? new Date(reviewDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'Date N/A'}
                    </span>
                    <StatusBadge status={review.status || 'submitted'} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════ */
/*                   MAIN PAGE COMPONENT                  */
/* ══════════════════════════════════════════════════════════════════════════════ */
const TABS = [
  { id: 'goals',      label: 'My Goals & KPIs',   icon: '🎯' },
  { id: 'appraisals', label: 'Appraisal History',  icon: '📋' },
  { id: 'feedback',   label: 'Manager Feedback',   icon: '💬' },
];

export default function PerformancePage() {
  const [activeTab, setActiveTab] = useState('goals');

  return (
    <div className="min-h-screen flex bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
        toastClassName="text-xs font-bold"
      />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="performance" />

      {/* Main content */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-white scrollbar-thin scrollbar-thumb-black">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
          <div className="flex items-center gap-3">
             <span className="text-3xl opacity-80">📈</span>
             <div>
               <h1 className="text-3xl font-black text-black tracking-tight uppercase">
                 Performance
               </h1>
               <p className="text-xs text-gray-400 mt-1 font-bold uppercase tracking-wider">
                 Goals, appraisal cycles, self-assessments and manager reviews
               </p>
             </div>
          </div>
          <div className="flex items-center gap-3 bg-neutral-50 px-5 py-3 rounded-2xl border border-neutral-200 shadow-sm h-fit">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-widest text-black">
              Performance Portal
            </span>
          </div>
        </div>

        {/* Tab Bar */}
<div
  className="flex flex-wrap gap-1 bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm w-fit"
  role="tablist"
  aria-label="Performance sections"
>
  {TABS.map((tab) => (
    <button
      key={tab.id}
      id={`perf-tab-${tab.id}`}
      type="button"
      role="tab"
      aria-selected={activeTab === tab.id}
      aria-controls={`perf-panel-${tab.id}`}
      onClick={() => setActiveTab(tab.id)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-150 ${
        activeTab === tab.id
          ? 'bg-zinc-950 text-white shadow-md shadow-zinc-900/20 scale-[1.02]'
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
      }`}
    >
      <span className="text-sm leading-none">{tab.icon}</span>
      {tab.label}
    </button>
  ))}
</div>

        {/* Tab panels */}
        <div
          id={`perf-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`perf-tab-${activeTab}`}
        >
          {activeTab === 'goals'      && <GoalsTab />}
          {activeTab === 'appraisals' && <AppraisalsTab />}
          {activeTab === 'feedback'   && <FeedbackTab />}
        </div>

      </main>
    </div>
  );
}
