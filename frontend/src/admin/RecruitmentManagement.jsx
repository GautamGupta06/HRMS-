import { useState, useEffect } from 'react';

const AnimatedNumber = ({ value, prefix = '', suffix = '' }) => {
    const [displayVal, setDisplayVal] = useState(0);
    useEffect(() => {
        let start = 0;
        const end = parseInt(value, 10) || 0;
        if (end === 0) return setDisplayVal(0);
        const duration = 1200;
        const incrementTime = Math.max(Math.floor(duration / end), 20);
        const timer = setInterval(() => {
            start += Math.max(Math.floor(end / 20), 1);
            if (start >= end) {
                clearInterval(timer);
                setDisplayVal(end);
            } else {
                setDisplayVal(start);
            }
        }, incrementTime);
        return () => clearInterval(timer);
    }, [value]);
    return <span>{prefix}{displayVal}{suffix}</span>;
};
import AdminSidebar from '../components/AdminSidebar.jsx';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DocumentGeneratorModal from './DocumentGeneratorModal.jsx';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

// --- Reusable Input Class ---
const inputClass = "w-full text-sm px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-50 focus:bg-white focus:border-rose-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all duration-200 text-black";

export default function RecruitmentManagement() {
    const [activeTab, setActiveTab] = useState('jobs');
    const [jobs, setJobs] = useState([]);
    const [candidates, setCandidates] = useState([]);
    const [interviews, setInterviews] = useState([]);
    const [interviewers, setInterviewers] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [connectedJobBoards, setConnectedJobBoards] = useState([]);
    const [allJobBoards, setAllJobBoards] = useState([
        { name: 'LinkedIn', isConnected: false, apiKey: '' },
        { name: 'Naukri', isConnected: false, apiKey: '' },
        { name: 'Indeed', isConnected: false, apiKey: '' }
    ]);
    const [isLoading, setIsLoading] = useState(true);

    // --- MODAL STATES ---
    const [isJobModalOpen, setIsJobModalOpen] = useState(false);
    const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
    const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(false);
    const [isDocModalOpen, setIsDocModalOpen] = useState(false);
    const [isCandidateInterviewsOpen, setIsCandidateInterviewsOpen] = useState(false);
    const [isFeedbackRatingModalOpen, setIsFeedbackRatingModalOpen] = useState(false);
    const [isAnalyticsConfigModalOpen, setIsAnalyticsConfigModalOpen] = useState(false);
    const [isJobBoardModalOpen, setIsJobBoardModalOpen] = useState(false);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [selectedInterview, setSelectedInterview] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingJobId, setEditingJobId] = useState(null);

    // Candidate-specific interview data
    const [candidateInterviews, setCandidateInterviews] = useState([]);
    const [onboardingData, setOnboardingData] = useState(null);

    // --- FORMS ---
    const [jobForm, setJobForm] = useState({ title: '', description: '', requirements: '', jobType: 'Full-time', experienceRequired: '', salaryRange: '', location: '', deadline: '', status: 'Open', postedTo: [] });
    const [candidateForm, setCandidateForm] = useState({ name: '', email: '', phone: '', jobId: '', resume: null });
    const [interviewForm, setInterviewForm] = useState({ candidateId: '', jobId: '', interviewerId: '', round: 1, interviewType: 'Technical', scheduledDate: '', mode: 'Video Call', meetingLink: '' });
    const [feedbackForm, setFeedbackForm] = useState({ interviewId: null, interviewerName: '', feedbackText: '', rating: 5, recommendedAction: 'Proceed' });
    const [analyticsConfigForm, setAnalyticsConfigForm] = useState({ timeToHire: 14, costPerHire: 4500 });
    const [ratingForm, setRatingForm] = useState({ feedback: '', rating: 5, result: 'Pass', status: 'Completed' });

    async function fetchRecruitmentData() {
        setIsLoading(true);
        const headers = { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` };
        try {
            const [jobsRes, candRes, intRes, statsRes, invsRes, settingsRes] = await Promise.all([
                fetch(`${API_BASE}/recruitment/jobs`, { headers }),
                fetch(`${API_BASE}/recruitment/candidates`, { headers }),
                fetch(`${API_BASE}/recruitment/interviews`, { headers }),
                fetch(`${API_BASE}/recruitment/analytics`, { headers }),
                fetch(`${API_BASE}/recruitment/interviewers`, { headers }),
                fetch(`${API_BASE}/company-settings`, { headers })
            ]);

            if (jobsRes.ok) setJobs(await jobsRes.json());
            if (candRes.ok) setCandidates(await candRes.json());
            if (intRes.ok) setInterviews(await intRes.json());
            if (statsRes.ok) setAnalytics(await statsRes.json());
            if (invsRes.ok) setInterviewers(await invsRes.json());
            if (settingsRes.ok) {
                const settingsData = await settingsRes.json();
                if (settingsData.jobBoards && settingsData.jobBoards.length > 0) {
                    setConnectedJobBoards(settingsData.jobBoards.filter(b => b.isConnected));
                    setAllJobBoards(settingsData.jobBoards);
                } else {
                    setConnectedJobBoards([]);
                }
            }
        } catch (error) {
            toast.error("Network synchronization fault caught.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRecruitmentData();
    }, []);

    // ==========================================
    // JOB HANDLERS
    // ==========================================
    const openNewJobModal = () => {
        setEditingJobId(null);
        setJobForm({ title: '', description: '', requirements: '', jobType: 'Full-time', experienceRequired: '', salaryRange: '', location: '', deadline: '', status: 'Open', postedTo: connectedJobBoards.map(b => b.name) });
        setIsJobModalOpen(true);
    };

    const openEditJobModal = (job) => {
        setEditingJobId(job._id);
        setJobForm({ ...job, deadline: job.deadline ? job.deadline.split('T')[0] : '', postedTo: job.postedTo || [] });
        setIsJobModalOpen(true);
    };

    const handleJobBoardToggle = (boardName) => {
        setJobForm(prev => {
            const current = prev.postedTo || [];
            if (current.includes(boardName)) {
                return { ...prev, postedTo: current.filter(n => n !== boardName) };
            } else {
                return { ...prev, postedTo: [...current, boardName] };
            }
        });
    };

    async function handleJobSubmit(e) {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const method = editingJobId ? 'PUT' : 'POST';
            const url = editingJobId ? `${API_BASE}/recruitment/jobs/${editingJobId}` : `${API_BASE}/recruitment/jobs`;
            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(jobForm)
            });
            if (res.ok) {
                const data = await res.json();
                toast.success(`Job metadata saved successfully.`);
                
                if (data.postingStatus && data.postingStatus.length > 0) {
                    data.postingStatus.forEach(status => {
                        if (status.status === 'Failed') {
                            toast.warning(`${status.board}: ${status.message}`, { autoClose: 10000 });
                        } else {
                            toast.success(`${status.board}: Job published successfully!`);
                        }
                    });
                }
                
                setIsJobModalOpen(false);
                fetchRecruitmentData();
            } else toast.error("Failed to save job data.");
        } catch (err) { toast.error("Network fault while saving job."); } finally { setIsSubmitting(false); }
    };

    async function handleDeleteJob(id) {
        if (!window.confirm("Delete this job posting permanently?")) return;
        try {
            const res = await fetch(`${API_BASE}/recruitment/jobs/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` } });
            if (res.ok) { toast.success("Job removed."); fetchRecruitmentData(); }
        } catch (error) { toast.error("Failed to delete job."); }
    };

    async function handleJobBoardSave(e) {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}/company-settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify({ jobBoards: allJobBoards })
            });
            if (res.ok) {
                toast.success('Job board integrations updated successfully!');
                setIsJobBoardModalOpen(false);
                fetchRecruitmentData();
            } else {
                toast.error('Failed to update job board settings.');
            }
        } catch (err) {
            toast.error('Error updating job board settings.');
        } finally {
            setIsSubmitting(false);
        }
    }

    // ==========================================
    // CANDIDATE HANDLERS
    // ==========================================
    async function handleCandidateSubmit(e) {
        e.preventDefault();
        if (!candidateForm.jobId) return toast.error("Select target role first.");
        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('name', candidateForm.name); formData.append('email', candidateForm.email);
            formData.append('phone', candidateForm.phone); formData.append('jobId', candidateForm.jobId);
            if (candidateForm.resume) formData.append('resume', candidateForm.resume);

            const res = await fetch(`${API_BASE}/recruitment/candidates`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }, body: formData });
            if (res.ok) {
                toast.success("Candidate added.");
                setIsCandidateModalOpen(false);
                setCandidateForm({ name: '', email: '', phone: '', jobId: '', resume: null });
                fetchRecruitmentData();
            }
        } catch (err) { toast.error("File upload failed."); } finally { setIsSubmitting(false); }
    };

    async function handleCandidateStatusChange(id, newStatus) {
        try {
            const res = await fetch(`${API_BASE}/recruitment/candidates/${id}/status`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) { toast.success(`Candidate moved to ${newStatus}`); fetchRecruitmentData(); }
        } catch (error) { toast.error("Status update error."); }
    };

    const generateOfferLetter = (cand) => { setSelectedCandidate(cand); setIsDocModalOpen(true); };

    // ==========================================
    // ONBOARDING HANDLERS (C3)
    // ==========================================
    async function triggerOnboarding(cand) {
        setSelectedCandidate(cand);
        setOnboardingData(null);
        try {
            const headers = { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' };
            // Initialize checklist if not done
            await fetch(`${API_BASE}/recruitment/onboarding/${cand._id}`, { method: 'POST', headers });
            const res = await fetch(`${API_BASE}/recruitment/onboarding/${cand._id}`, { headers });
            if (res.ok) {
                const data = await res.json();
                setOnboardingData(data);
            }
        } catch (err) { toast.error("Failed to load onboarding checklist."); }
        setIsOnboardingModalOpen(true);
    };

    async function toggleOnboardingItem(idx) {
        if (!selectedCandidate || !onboardingData) return;
        try {
            const res = await fetch(`${API_BASE}/recruitment/onboarding/${selectedCandidate._id}/item/${idx}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' }
            });
            if (res.ok) {
                const updated = await res.json();
                setOnboardingData(updated);
            }
        } catch (err) { toast.error("Failed to toggle item."); }
    };

    // ==========================================
    // INTERVIEW HANDLERS (C1)
    // ==========================================
    async function handleInterviewSubmit(e) {
        e.preventDefault();
        if (!interviewForm.candidateId || !interviewForm.interviewerId) return toast.error("Missing candidate or interviewer.");
        setIsSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}/recruitment/interviews`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(interviewForm)
            });
            if (res.ok) {
                toast.success("Interview scheduled.");
                setIsInterviewModalOpen(false);
                fetchRecruitmentData();
                // Refresh candidate interviews if view is open
                if (selectedCandidate) {
                    loadCandidateInterviews(selectedCandidate._id);
                }
            }
        } catch (err) { toast.error("Failed to commit schedule."); } finally { setIsSubmitting(false); }
    };

    async function handleFeedbackSubmit(e) {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}/recruitment/interviews/${feedbackForm.interviewId}/action`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: feedbackForm.interviewStatus, feedback: feedbackForm.feedback, candidateVerdict: feedbackForm.candidateVerdict, candidateId: feedbackForm.candidateId })
            });
            if (res.ok) {
                toast.success("Feedback logged & status updated.");
                setIsFeedbackModalOpen(false);
                fetchRecruitmentData();
            }
        } catch (err) { toast.error("Feedback write failure."); } finally { setIsSubmitting(false); }
    };

    async function handleRatingFeedbackSubmit(e) {
        e.preventDefault();
        if (!selectedInterview) return;
        setIsSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}/recruitment/interviews/${selectedInterview._id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(ratingForm)
            });
            if (res.ok) {
                toast.success("Feedback and rating saved.");
                setIsFeedbackRatingModalOpen(false);
                loadCandidateInterviews(selectedCandidate._id);
                fetchRecruitmentData();
            }
        } catch (err) { toast.error("Failed to save feedback."); } finally { setIsSubmitting(false); }
    };

    const triggerInterviewModal = (cand) => {
        setInterviewForm({ ...interviewForm, candidateId: cand._id, jobId: cand.jobId?._id || '' });
        setIsInterviewModalOpen(true);
    };

    const triggerFeedbackModal = (int) => {
        setFeedbackForm({ interviewId: int._id, candidateId: int.candidateId?._id || '', interviewStatus: 'Completed', candidateVerdict: 'Interviewing', feedback: '' });
        setIsFeedbackModalOpen(true);
    };

    async function loadCandidateInterviews(candidateId) {
        try {
            const res = await fetch(`${API_BASE}/recruitment/interviews/candidate/${candidateId}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (res.ok) setCandidateInterviews(await res.json());
        } catch (err) { toast.error("Failed to load interviews."); }
    };

    const updateAnalyticsConfig = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${API_BASE}/recruitment/analytics/config`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('authToken')}` },
                body: JSON.stringify(analyticsConfigForm)
            });
            if (res.ok) {
                toast.success("Analytics config updated successfully.");
                setIsAnalyticsConfigModalOpen(false);
                fetchRecruitmentData();
            } else {
                toast.error("Failed to update config.");
            }
        } catch (err) { toast.error("Error updating config."); }
    };

    const openCandidateInterviews = (cand) => {
        setSelectedCandidate(cand);
        setCandidateInterviews([]);
        loadCandidateInterviews(cand._id);
        setIsCandidateInterviewsOpen(true);
    };

    const openRatingModal = (interview) => {
        setSelectedInterview(interview);
        setRatingForm({ feedback: interview.feedback || '', rating: interview.rating || 5, result: 'Pass', status: 'Completed' });
        setIsFeedbackRatingModalOpen(true);
    };

    // Status badge color helper
    const getStatusColor = (status) => {
        const map = {
            'Scheduled': 'bg-amber-50 text-amber-700 border-amber-200',
            'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Cancelled': 'bg-rose-50 text-rose-700 border-rose-200',
            'No Show': 'bg-rose-50 text-rose-700 border-rose-200',
        };
        return map[status] || 'bg-neutral-50 text-black border-neutral-200';
    };

    return (
        <div className="min-h-screen flex bg-neutral-50 font-sans text-black selection:bg-orange-100">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            <AdminSidebar activeModule="recruitment" />

            {/* ========================================================
                MODAL 1: JOB CREATION / EDIT 
            ======================================================== */}
            {isJobModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
                    <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden border border-neutral-100 shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">{editingJobId ? 'Edit Job Post' : 'Create New Job Post'}</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Define requirements and compensation for the opening.</p>
                            </div>
                            <button onClick={() => setIsJobModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 hover:text-neutral-600 transition-colors">✕</button>
                        </div>
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-neutral-50/50">
                            <form id="jobForm" onSubmit={handleJobSubmit} className="space-y-5">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Job Title *</label>
                                    <input required type="text" placeholder="e.g. Senior Frontend Developer" value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })} className={inputClass} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Job Description *</label>
                                    <textarea required rows="4" placeholder="Describe the day-to-day responsibilities..." value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })} className={`${inputClass} resize-none`} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Requirements / Qualifications</label>
                                    <textarea rows="3" placeholder="List required skills and degrees..." value={jobForm.requirements} onChange={e => setJobForm({ ...jobForm, requirements: e.target.value })} className={`${inputClass} resize-none`} />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Job Type</label>
                                        <select value={jobForm.jobType} onChange={e => setJobForm({ ...jobForm, jobType: e.target.value })} className={inputClass}>
                                            <option value="Full-time">Full-time</option><option value="Part-time">Part-time</option><option value="Contract">Contract</option><option value="Intern">Intern</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Experience</label>
                                        <input type="text" placeholder="e.g. 2-4 Years" value={jobForm.experienceRequired} onChange={e => setJobForm({ ...jobForm, experienceRequired: e.target.value })} className={inputClass} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Salary Range</label>
                                        <input type="text" placeholder="e.g. ₹5L - ₹8L" value={jobForm.salaryRange} onChange={e => setJobForm({ ...jobForm, salaryRange: e.target.value })} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Location</label>
                                        <input type="text" placeholder="e.g. Remote / Mumbai" value={jobForm.location} onChange={e => setJobForm({ ...jobForm, location: e.target.value })} className={inputClass} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Application Deadline</label>
                                        <input type="date" value={jobForm.deadline} onChange={e => setJobForm({ ...jobForm, deadline: e.target.value })} className={inputClass} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Status</label>
                                        <select value={jobForm.status} onChange={e => setJobForm({ ...jobForm, status: e.target.value })} className={inputClass}>
                                            <option value="Open">Open (Active)</option><option value="Closed">Closed</option><option value="Draft">Draft</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="bg-orange-50/50 p-4 rounded-xl border border-rose-100 flex flex-col gap-2">
                                    <span className="text-xs font-black uppercase tracking-wider text-rose-800 mb-1">Publish to Connected Job Boards:</span>
                                    {connectedJobBoards.length === 0 ? (
                                        <p className="text-xs font-semibold text-neutral-500">No job boards connected. Go to Admin Settings &gt; Company Settings to configure APIs.</p>
                                    ) : (
                                        <div className="flex flex-wrap gap-4 items-center">
                                            {connectedJobBoards.map(board => (
                                                <label key={board.name} className="text-sm font-bold text-black flex items-center gap-2 cursor-pointer">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={jobForm.postedTo?.includes(board.name) || false}
                                                        onChange={() => handleJobBoardToggle(board.name)}
                                                        className="w-4 h-4 text-orange-500 rounded border-neutral-300 focus:ring-orange-500" 
                                                    /> 
                                                    {board.name}
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </form>
                        </div>
                        <div className="p-4 border-t border-neutral-100 bg-white flex justify-end gap-3 shrink-0">
                            <button type="button" onClick={() => setIsJobModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                            <button type="submit" form="jobForm" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                                {isSubmitting ? 'Saving...' : 'Save Job Post'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 2: CANDIDATE REGISTRATION 
            ======================================================== */}
            {isCandidateModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Add Applicant</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Manually insert a candidate into the pipeline.</p>
                            </div>
                            <button onClick={() => setIsCandidateModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 hover:text-neutral-600 transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleCandidateSubmit} className="p-6 space-y-5 bg-neutral-50/50">
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Full Name *</label>
                                <input required type="text" value={candidateForm.name} onChange={e => setCandidateForm({ ...candidateForm, name: e.target.value })} className={inputClass} />
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Email *</label>
                                    <input required type="email" value={candidateForm.email} onChange={e => setCandidateForm({ ...candidateForm, email: e.target.value })} className={inputClass} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Phone</label>
                                    <input type="tel" value={candidateForm.phone} onChange={e => setCandidateForm({ ...candidateForm, phone: e.target.value })} className={inputClass} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Posted Job *</label>
                                <select required value={candidateForm.jobId} onChange={e => setCandidateForm({ ...candidateForm, jobId: e.target.value })} className={inputClass}>
                                    <option value="" disabled>Select active opening...</option>
                                    {jobs.filter(j => j.status === 'Open').map(job => (<option key={job._id} value={job._id}>{job.title}</option>))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Upload Resume</label>
                                <input type="file" accept=".pdf" onChange={e => setCandidateForm({ ...candidateForm, resume: e.target.files[0] })}
                                    className="w-full text-sm border border-neutral-200 bg-white rounded-xl file:mr-4 file:py-2.5 file:px-4 file:border-0 file:text-xs file:font-black file:uppercase file:tracking-wider file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100 transition-all outline-none cursor-pointer" />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsCandidateModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50">
                                    {isSubmitting ? 'Uploading...' : 'Save Candidate'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 3: SCHEDULE INTERVIEW 
            ======================================================== */}
            {isInterviewModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Schedule Interview</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Assign an interviewer and set the timeline.</p>
                            </div>
                            <button onClick={() => setIsInterviewModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 hover:text-neutral-600 transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleInterviewSubmit} className="p-6 space-y-5 bg-neutral-50/50">
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Interviewer *</label>
                                <select required value={interviewForm.interviewerId} onChange={e => setInterviewForm({ ...interviewForm, interviewerId: e.target.value })} className={inputClass}>
                                    <option value="" disabled>Select panel member...</option>
                                    {interviewers.map(inv => (<option key={inv._id} value={inv._id}>{inv.name} ({inv.department})</option>))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Round</label>
                                    <select value={interviewForm.round} onChange={e => setInterviewForm({ ...interviewForm, round: Number(e.target.value) })} className={inputClass}>
                                        <option value={1}>1st Round</option>
                                        <option value={2}>2nd Round</option>
                                        <option value={3}>3rd Round</option>
                                        <option value={4}>Final Round</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Type</label>
                                    <select value={interviewForm.interviewType} onChange={e => setInterviewForm({ ...interviewForm, interviewType: e.target.value })} className={inputClass}>
                                        <option value="Technical">Technical</option><option value="HR">HR</option><option value="Managerial">Managerial</option><option value="Task">Task</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Date & Time *</label>
                                    <input required type="datetime-local" value={interviewForm.scheduledDate} onChange={e => setInterviewForm({ ...interviewForm, scheduledDate: e.target.value })} className={inputClass} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Mode</label>
                                    <select value={interviewForm.mode} onChange={e => setInterviewForm({ ...interviewForm, mode: e.target.value })} className={inputClass}>
                                        <option value="Video Call">Video Call</option><option value="In-person">In-person</option><option value="Phone">Phone</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Meeting Link (URI)</label>
                                <input type="url" placeholder="https://meet.google.com/..." value={interviewForm.meetingLink} onChange={e => setInterviewForm({ ...interviewForm, meetingLink: e.target.value })} className={inputClass} />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsInterviewModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50">
                                    {isSubmitting ? 'Saving...' : 'Confirm Schedule'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 4: ACTION / VERDICT LOGGER 
            ======================================================== */}
            {isFeedbackModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Post-Interview Action</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Log feedback and decide next steps.</p>
                            </div>
                            <button onClick={() => setIsFeedbackModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 hover:text-neutral-600 transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleFeedbackSubmit} className="p-6 space-y-5 bg-neutral-50/50">
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Interview Status</label>
                                    <select value={feedbackForm.interviewStatus} onChange={e => setFeedbackForm({ ...feedbackForm, interviewStatus: e.target.value })} className={inputClass}>
                                        <option value="Completed">Completed</option><option value="Cancelled">Cancelled</option><option value="No Show">No Show</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-orange-600 mb-1.5 uppercase tracking-wide">Candidate Verdict *</label>
                                    <select required value={feedbackForm.candidateVerdict} onChange={e => setFeedbackForm({ ...feedbackForm, candidateVerdict: e.target.value })}
                                        className="w-full text-sm px-4 py-2.5 rounded-xl border-2 border-rose-200 bg-orange-50 font-black text-rose-900 focus:ring-4 focus:ring-orange-500/20 outline-none transition-all cursor-pointer">
                                        <option value="Interviewing">Keep Interviewing</option>
                                        <option value="Offered">Make Offer</option>
                                        <option value="Rejected">Reject</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Notes & Feedback</label>
                                <textarea rows="4" value={feedbackForm.feedback} onChange={e => setFeedbackForm({ ...feedbackForm, feedback: e.target.value })} placeholder="Internal notes about candidate performance..." className={`${inputClass} resize-none`} />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsFeedbackModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50">
                                    {isSubmitting ? 'Saving...' : 'Save Action'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 5: DOCUMENTS
            ======================================================== */}
            {isDocModalOpen && selectedCandidate && (
                <DocumentGeneratorModal
                    type="Offer Letter"
                    employee={{ name: selectedCandidate.name, email: selectedCandidate.email, role: selectedCandidate.jobId?.title || 'Selected Candidate' }}
                    onClose={() => { setIsDocModalOpen(false); setSelectedCandidate(null); }}
                />
            )}

            {/* ========================================================
                MODAL X: JOB BOARD SETUP
            ======================================================== */}
            {isJobBoardModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-xl overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Job Board Integrations</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Connect APIs to auto-publish your requisitions.</p>
                            </div>
                            <button onClick={() => setIsJobBoardModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 hover:text-neutral-600 transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleJobBoardSave} className="p-6 space-y-6 bg-neutral-50/50">
                            <div className="space-y-4">
                                {allJobBoards.map((board, idx) => (
                                    <div key={board.name} className="p-4 bg-white border border-neutral-200 rounded-2xl flex flex-col gap-3">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-black text-sm uppercase tracking-wider">{board.name}</h4>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input 
                                                    type="checkbox" 
                                                    className="sr-only peer" 
                                                    checked={board.isConnected}
                                                    onChange={(e) => {
                                                        const newBoards = [...allJobBoards];
                                                        newBoards[idx].isConnected = e.target.checked;
                                                        setAllJobBoards(newBoards);
                                                    }}
                                                />
                                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                                            </label>
                                        </div>
                                        {board.isConnected && (
                                            <div>
                                                <label className="block text-[10px] font-black text-black mb-1 uppercase tracking-wider">API Key / Token</label>
                                                <input 
                                                    type="password" 
                                                    placeholder={`Enter ${board.name} API Key...`} 
                                                    value={board.apiKey} 
                                                    onChange={(e) => {
                                                        const newBoards = [...allJobBoards];
                                                        newBoards[idx].apiKey = e.target.value;
                                                        setAllJobBoards(newBoards);
                                                    }} 
                                                    className={inputClass} 
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsJobBoardModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50">
                                    {isSubmitting ? 'Saving...' : 'Save Connections'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 6: ONBOARDING CHECKLIST (C3) — API-backed
            ======================================================== */}
            {isOnboardingModalOpen && selectedCandidate && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Onboarding Checklist</h3>
                                <p className="text-xs font-bold text-orange-500 mt-1 uppercase tracking-wider">{selectedCandidate.name}</p>
                            </div>
                            <button onClick={() => setIsOnboardingModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 transition-colors">✕</button>
                        </div>
                        <div className="p-6 space-y-3 bg-neutral-50/50 overflow-y-auto custom-scrollbar flex-1">
                            {!onboardingData ? (
                                <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin"></div></div>
                            ) : (
                                <>
                                    {/* Progress bar */}
                                    {(() => {
                                        const total = onboardingData.onboardingChecklist?.length || 0;
                                        const done = onboardingData.onboardingChecklist?.filter(i => i.completed).length || 0;
                                        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                                        return (
                                            <div className="mb-4">
                                                <div className="flex justify-between text-xs font-bold text-neutral-600 mb-1.5">
                                                    <span>Progress</span>
                                                    <span className="text-orange-500">{done}/{total} tasks</span>
                                                </div>
                                                <div className="w-full bg-neutral-50 rounded-full h-2.5 overflow-hidden">
                                                    <div className="bg-orange-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                    {(onboardingData.onboardingChecklist || []).map((task, i) => (
                                        <label key={i} onClick={() => toggleOnboardingItem(i)} className="flex items-center gap-4 p-4 border border-neutral-200 bg-white rounded-xl hover:border-orange-500 hover:shadow-sm transition-all cursor-pointer group">
                                            <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border-2 transition-all ${task.completed ? 'bg-black border-rose-600' : 'border-neutral-300 bg-white'}`}>
                                                {task.completed && <span className="text-white text-xs font-black">✓</span>}
                                            </div>
                                            <div className="flex-1">
                                                <span className={`text-sm font-bold ${task.completed ? 'line-through text-neutral-400' : 'text-black group-hover:text-rose-900'}`}>{task.item}</span>
                                                {task.completed && task.completedAt && (
                                                    <p className="text-[10px] text-neutral-400 mt-0.5">{new Date(task.completedAt).toLocaleDateString()}</p>
                                                )}
                                            </div>
                                        </label>
                                    ))}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 7: CANDIDATE INTERVIEW TIMELINE (C1)
            ======================================================== */}
            {isCandidateInterviewsOpen && selectedCandidate && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Interview Timeline</h3>
                                <p className="text-xs font-bold text-orange-500 mt-1 uppercase tracking-wider">{selectedCandidate.name} • {selectedCandidate.jobId?.title}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button onClick={() => {
                                    setIsInterviewModalOpen(true);
                                    setInterviewForm({ ...interviewForm, candidateId: selectedCandidate._id, jobId: selectedCandidate.jobId?._id || '' });
                                }} className="px-4 py-2 bg-black text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-neutral-800 transition-colors">
                                    + Schedule Round
                                </button>
                                <button onClick={() => setIsCandidateInterviewsOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 transition-colors">✕</button>
                            </div>
                        </div>
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-neutral-50/50">
                            {candidateInterviews.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-neutral-400 font-semibold">No interviews scheduled yet.</p>
                                    <p className="text-neutral-400 text-sm mt-1">Click "Schedule Round" to add one.</p>
                                </div>
                            ) : (
                                <div className="relative">
                                    {/* Timeline line */}
                                    <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-slate-200"></div>
                                    <div className="space-y-6 pl-14">
                                        {candidateInterviews.map((iv, i) => (
                                            <div key={iv._id} className="relative">
                                                {/* Timeline dot */}
                                                <div className={`absolute -left-9 top-4 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border-2 ${iv.status === 'Completed' ? 'bg-emerald-500 border-emerald-500 text-white' : iv.status === 'Cancelled' ? 'bg-rose-400 border-rose-400 text-white' : 'bg-black border-rose-600 text-white'}`}>
                                                    {i + 1}
                                                </div>
                                                <div className="bg-white rounded-2xl border border-neutral-200 p-5 hover:shadow-md transition-shadow">
                                                    <div className="flex justify-between items-start mb-3">
                                                        <div>
                                                            <p className="font-black text-black">Round {iv.round} — {iv.interviewType}</p>
                                                            <p className="text-xs text-neutral-500 mt-0.5">
                                                                {new Date(iv.scheduledDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} • {iv.mode}
                                                            </p>
                                                            {iv.interviewerId && <p className="text-xs text-neutral-600 mt-0.5 font-semibold">Interviewer: {iv.interviewerId.name}</p>}
                                                        </div>
                                                        <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${getStatusColor(iv.status)}`}>{iv.status}</span>
                                                    </div>
                                                    {iv.feedback && (
                                                        <div className="bg-neutral-50 rounded-xl p-3 mt-2">
                                                            <p className="text-xs text-neutral-600 font-medium italic">"{iv.feedback}"</p>
                                                            {iv.rating && <p className="text-xs font-black text-amber-500 mt-1">{'★'.repeat(iv.rating)}{'☆'.repeat(5 - iv.rating)} ({iv.rating}/5)</p>}
                                                        </div>
                                                    )}
                                                    {new Date(iv.scheduledDate) < new Date() && iv.status === 'Scheduled' && (
                                                        <button onClick={() => openRatingModal(iv)} className="mt-3 w-full py-2 bg-orange-50 border border-rose-200 text-orange-600 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-orange-100 transition-colors">
                                                            ✏️ Submit Feedback & Rating
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 8: FEEDBACK & RATING FORM (C1)
            ======================================================== */}
            {isFeedbackRatingModalOpen && selectedInterview && (
                <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden border border-neutral-100 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-neutral-100 bg-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black tracking-tight text-black">Interview Feedback</h3>
                                <p className="text-xs font-semibold text-neutral-500 mt-1">Round {selectedInterview.round} — {selectedInterview.interviewType}</p>
                            </div>
                            <button onClick={() => setIsFeedbackRatingModalOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-neutral-50 text-neutral-400 transition-colors">✖</button>
                        </div>
                        <form onSubmit={handleRatingFeedbackSubmit} className="p-6 space-y-5 bg-neutral-50/50">
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Rating *</label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button key={star} type="button" onClick={() => setRatingForm({ ...ratingForm, rating: star })}
                                            className={`w-10 h-10 rounded-xl text-xl font-black transition-all ${ratingForm.rating >= star ? 'bg-amber-400 text-white shadow-md' : 'bg-neutral-50 text-neutral-400 hover:bg-amber-100'}`}>
                                            ★
                                        </button>
                                    ))}
                                    <span className="ml-2 self-center text-sm font-bold text-neutral-600">{ratingForm.rating}/5</span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Result</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['Pass', 'Hold', 'Fail'].map(r => (
                                        <button key={r} type="button" onClick={() => setRatingForm({ ...ratingForm, result: r })}
                                            className={`py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${ratingForm.result === r
                                                ? r === 'Pass' ? 'bg-emerald-500 text-white border-emerald-500' : r === 'Hold' ? 'bg-amber-500 text-white border-amber-500' : 'bg-rose-500 text-white border-rose-500'
                                                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'}`}>
                                            {r}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">Feedback Notes</label>
                                <textarea rows="4" value={ratingForm.feedback} onChange={e => setRatingForm({ ...ratingForm, feedback: e.target.value })}
                                    placeholder="Detailed interviewer notes and observations..." className={`${inputClass} resize-none`} />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsFeedbackRatingModalOpen(false)} className="px-6 py-2.5 rounded-xl text-sm font-bold text-neutral-600 bg-neutral-50 hover:bg-slate-200 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-xl text-sm font-bold shadow-md shadow-rose-200 transition-all disabled:opacity-50">
                                    {isSubmitting ? 'Saving...' : 'Save Feedback'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MAIN PAGE RENDER 
            ======================================================== */}
            <main className="flex-1 p-4 md:p-10 md:ml-64 overflow-y-auto space-y-8 h-screen custom-scrollbar">

                {/* Header & Tabs */}
                <div className="border-b border-neutral-200/80 pb-6 flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6">
                    <div>
                        <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Recruitment ATS</p>
                        <h1 className="text-3xl md:text-4xl font-black text-black tracking-tight">Hiring Command Center</h1>
                        <p className="text-sm font-medium text-neutral-500 mt-2">Manage jobs, candidates, interviews, and offers in one unified pipeline.</p>
                    </div>

                    {/* Premium Segmented Control Tabs */}
                    <div className="flex w-full xl:w-auto overflow-x-auto custom-scrollbar p-1.5 bg-neutral-50/50 rounded-xl border border-neutral-200/50">
                        {['jobs', 'candidates', 'shortlisted', 'interviews', 'analytics'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 xl:flex-none px-6 py-2.5 text-[11px] font-black uppercase tracking-widest rounded-lg transition-all duration-300 whitespace-nowrap ${activeTab === tab
                                        ? 'bg-white text-orange-500 shadow-sm border border-neutral-200/50'
                                        : 'text-neutral-500 hover:text-black hover:bg-slate-200/50'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                {isLoading ? (
                    <div className="h-64 flex flex-col items-center justify-center space-y-4">
                        <div className="w-8 h-8 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin"></div>
                        <div className="text-orange-500 font-black uppercase tracking-widest text-[10px] animate-pulse">Syncing Database...</div>
                    </div>
                ) : (
                    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">

                        {/* --- TAB 1: JOBS --- */}
                        {activeTab === 'jobs' && (
                            <div className="bg-white rounded-3xl border border-neutral-200/60 shadow-sm overflow-hidden">
                                <div className="p-6 md:p-8 border-b border-neutral-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
                                    <div>
                                        <h3 className="font-black text-black uppercase tracking-widest text-xs mb-1">Job Postings Registry</h3>
                                        <p className="text-xs font-medium text-neutral-500">Create and manage public requisitions.</p>
                                    </div>
                                    <div className="flex gap-3 shrink-0">
                                        <button onClick={() => setIsJobBoardModalOpen(true)} className="bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors shrink-0">
                                            ⚙️ Connect APIs
                                        </button>
                                        <button onClick={openNewJobModal} className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-colors shrink-0">
                                            + Post New Job
                                        </button>
                                    </div>
                                </div>
                                <div className="overflow-x-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-100">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Title / Role</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Type & Exp</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Location</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Status</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 text-black font-medium bg-white">
                                            {jobs.length === 0 ? (
                                                <tr><td colSpan="5" className="p-16 text-center text-neutral-400 text-sm font-semibold">No job postings found. Click "+ Post New Job" to begin.</td></tr>
                                            ) : jobs.map(job => (
                                                <tr key={job._id} className="hover:bg-neutral-50/80 transition-colors group">
                                                    <td className="px-8 py-5">
                                                        <p className="font-black text-black text-base">{job.title}</p>
                                                        <p className="text-[11px] text-neutral-500 max-w-[250px] truncate font-medium mt-0.5">{job.description}</p>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <p className="text-sm font-bold text-black">{job.jobType}</p>
                                                        <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mt-0.5">{job.experienceRequired || 'Fresher'}</p>
                                                    </td>
                                                    <td className="px-8 py-5 text-sm font-bold text-neutral-600">{job.location || 'Remote'}</td>
                                                    <td className="px-8 py-5">
                                                        <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${job.status === 'Open' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-neutral-50 text-neutral-500 border-neutral-200'}`}>
                                                            {job.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-5 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button onClick={() => openEditJobModal(job)} className="text-xs font-black uppercase tracking-wider text-orange-500 hover:text-rose-800 transition-colors">Edit</button>
                                                        <button onClick={() => handleDeleteJob(job._id)} className="text-xs font-black uppercase tracking-wider text-rose-600 hover:text-rose-800 transition-colors">Delete</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- TAB 2: CANDIDATES --- */}
                        {activeTab === 'candidates' && (
                            <div className="bg-white rounded-3xl border border-neutral-200/60 shadow-sm overflow-hidden">
                                <div className="p-6 md:p-8 border-b border-neutral-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
                                    <div>
                                        <h3 className="font-black text-black uppercase tracking-widest text-xs mb-1">Active Application Array</h3>
                                        <p className="text-xs font-medium text-neutral-500">Track and progress candidate files.</p>
                                    </div>
                                    <div className="flex gap-3 shrink-0 flex-wrap">
                                        <button onClick={async () => {
                                            toast.info("🤖 AI Model is processing applications...");
                                            try {
                                                const res = await fetch(`${API_BASE}/recruitment/candidates/ai-shortlist`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }});
                                                if (res.ok) {
                                                    const data = await res.json();
                                                    toast.success(`AI Shortlisting complete! ${data.shortlistedCount} candidates moved to Shortlisted tab.`);
                                                    fetchRecruitmentData();
                                                } else toast.error("AI Model failed to process candidates.");
                                            } catch(err) { toast.error("Network fault connecting to AI service."); }
                                        }} className="bg-orange-100 hover:bg-rose-200 text-rose-800 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all border border-rose-200 flex items-center gap-2">
                                            🤖 AI Auto-Shortlist
                                        </button>
                                        <button onClick={() => setIsCandidateModalOpen(true)} className="bg-black hover:bg-neutral-800 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-md shadow-rose-200 transition-all shrink-0">
                                            + Manually Add Candidate
                                        </button>
                                    </div>
                                </div>
                                <div className="overflow-x-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-100">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Applicant</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Target Role</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Dossier</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Funnel Stage</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Commands</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 text-black bg-white">
                                            {candidates.filter(c => ['Applied', 'Rejected'].includes(c.status)).length === 0 ? (
                                                <tr><td colSpan="5" className="p-16 text-center text-neutral-400 text-sm font-semibold">No new applications. Wait for candidates or use AI Auto-Shortlist.</td></tr>
                                            ) : candidates.filter(c => ['Applied', 'Rejected'].includes(c.status)).sort((a, b) => a.status === 'Applied' ? -1 : 1).map(cand => (
                                                <tr key={cand._id} className="hover:bg-neutral-50/80 transition-colors">
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-black text-neutral-500 shrink-0">
                                                                {cand.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="font-black text-black text-base">{cand.name}</p>
                                                                <p className="text-[11px] font-semibold text-neutral-500">{cand.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5 text-sm font-bold text-black">{cand.jobId?.title || 'Unassigned'}</td>
                                                    <td className="px-8 py-5">
                                                        <div className="flex flex-col gap-1.5 items-start">
                                                            {cand.resumeUrl ? (
                                                                <a href={`${API_BASE.replace('/api', '')}${cand.resumeUrl}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orange-50 border border-rose-100 text-orange-600 font-black text-[10px] uppercase tracking-wider hover:bg-orange-100 transition-all">
                                                                    📄 View CV
                                                                </a>
                                                            ) : (
                                                                <span className="text-neutral-400 text-[10px] italic font-semibold">Missing File</span>
                                                            )}
                                                            {cand.aiScore !== undefined ? (
                                                                <span className={`${cand.status === 'Rejected' ? 'text-red-400' : 'text-emerald-500'} text-[10px] font-black uppercase tracking-wider`}>
                                                                    AI Match: {Math.round(cand.aiScore * 100)}%
                                                                </span>
                                                            ) : (
                                                                <span className="text-neutral-400 text-[10px] italic font-semibold">Awaiting AI</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${cand.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                            {cand.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-5 text-right">
                                                        <span className="text-neutral-400 text-[10px] font-bold uppercase tracking-wider">Awaiting AI Screening</span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- TAB 2.5: SHORTLISTED --- */}
                        {activeTab === 'shortlisted' && (
                            <div className="bg-white rounded-3xl border border-neutral-200/60 shadow-sm overflow-hidden">
                                <div className="p-6 md:p-8 border-b border-neutral-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
                                    <div>
                                        <h3 className="font-black text-black uppercase tracking-widest text-xs mb-1">AI Shortlisted Pipeline</h3>
                                        <p className="text-xs font-medium text-neutral-500">Candidates verified by AI and moved to interview stages.</p>
                                    </div>
                                </div>
                                <div className="overflow-x-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-100">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Applicant</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Target Role</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Dossier</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Funnel Stage</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Commands</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 text-black bg-white">
                                            {candidates.filter(c => !['Applied', 'Rejected'].includes(c.status)).length === 0 ? (
                                                <tr><td colSpan="5" className="p-16 text-center text-neutral-400 text-sm font-semibold">No shortlisted candidates yet. Click AI Auto-Shortlist in Candidates tab.</td></tr>
                                            ) : candidates.filter(c => !['Applied', 'Rejected'].includes(c.status)).map(cand => (
                                                <tr key={cand._id} className="hover:bg-neutral-50/80 transition-colors">
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-black text-neutral-500 shrink-0">
                                                                {cand.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="font-black text-black text-base">{cand.name}</p>
                                                                <p className="text-[11px] font-semibold text-neutral-500">{cand.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5 text-sm font-bold text-black">{cand.jobId?.title || 'Unassigned'}</td>
                                                    <td className="px-8 py-5">
                                                        <div className="flex flex-col gap-1.5 items-start">
                                                            {cand.resumeUrl ? (
                                                                <a href={`${API_BASE.replace('/api', '')}${cand.resumeUrl}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-rose-100 text-orange-600 font-black text-[10px] uppercase tracking-wider hover:bg-orange-100 hover:shadow-sm transition-all">
                                                                    📄 View CV
                                                                </a>
                                                            ) : (
                                                                <span className="text-neutral-400 text-[11px] italic font-semibold">Missing File</span>
                                                            )}
                                                            {cand.aiScore !== undefined && (
                                                                <span className="text-emerald-500 text-[10px] font-black uppercase tracking-wider">
                                                                    AI Match: {Math.round(cand.aiScore * 100)}%
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <select
                                                            value={cand.status}
                                                            onChange={(e) => handleCandidateStatusChange(cand._id, e.target.value)}
                                                            className="text-[10px] font-black border border-neutral-200 rounded-lg px-3 py-2 outline-none bg-neutral-50 hover:bg-neutral-50 uppercase tracking-widest cursor-pointer focus:ring-2 focus:ring-orange-500"
                                                        >
                                                            <option value="Shortlisted">Shortlisted</option>
                                                            <option value="Interviewing">Interviewing</option>
                                                            <option value="Offered">Offered</option>
                                                            <option value="Hired">Hired</option>
                                                            <option value="Rejected">Rejected</option>
                                                        </select>
                                                    </td>
                                                    <td className="px-8 py-5 text-right">
                                                        <div className="flex justify-end gap-2 flex-wrap">
                                                            <button onClick={() => openCandidateInterviews(cand)} className="px-3 py-1.5 bg-neutral-50 border border-neutral-200 hover:bg-neutral-50 transition-all text-black font-black uppercase text-[10px] tracking-wider rounded-xl shadow-sm">
                                                                🗣️ Interviews
                                                            </button>
                                                            {(cand.status === 'Shortlisted' || cand.status === 'Interviewing') && (
                                                                <button onClick={() => triggerInterviewModal(cand)} className="px-3 py-1.5 bg-orange-50 border border-rose-200 hover:bg-black hover:text-white transition-all text-orange-600 font-black uppercase text-[10px] tracking-wider rounded-xl shadow-sm">
                                                                    📅 Schedule
                                                                </button>
                                                            )}
                                                            {cand.status === 'Offered' && (
                                                                <button onClick={() => generateOfferLetter(cand)} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 font-black uppercase text-[10px] tracking-wider rounded-xl border border-emerald-200 hover:bg-emerald-100 shadow-sm transition-all">
                                                                    📄 Offer Letter
                                                                </button>
                                                            )}
                                                            {cand.status === 'Hired' && (
                                                                <button onClick={() => triggerOnboarding(cand)} className="px-3 py-1.5 bg-rose-50 text-rose-700 font-black uppercase text-[10px] tracking-wider rounded-xl border border-rose-200 hover:bg-rose-100 shadow-sm transition-all">
                                                                    ✓ Onboarding
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- TAB 3: INTERVIEWS --- */}
                        {activeTab === 'interviews' && (
                            <div className="bg-white rounded-3xl border border-neutral-200/60 shadow-sm overflow-hidden">
                                <div className="p-6 md:p-8 border-b border-neutral-100 bg-white">
                                    <h3 className="font-black text-black uppercase tracking-widest text-xs mb-1">Interview Session Registry</h3>
                                    <p className="text-xs font-medium text-neutral-500">Upcoming and completed assessments.</p>
                                </div>
                                <div className="overflow-x-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-100">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Candidate & Role</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Timeline</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Interviewer</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400">Interview Status</th>
                                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50 text-black bg-white">
                                            {interviews.length === 0 ? (
                                                <tr><td colSpan="5" className="p-16 text-center text-neutral-400 text-sm font-semibold">No scheduled evaluation runs recorded.</td></tr>
                                            ) : interviews.map(int => (
                                                <tr key={int._id} className="hover:bg-neutral-50/80 transition-colors">
                                                    <td className="px-8 py-5">
                                                        <p className="font-black text-black text-base">{int.candidateId?.name}</p>
                                                        <p className="text-[10px] font-black text-neutral-400 mt-0.5 uppercase tracking-wider">{int.jobId?.title} • ROUND {int.round} ({int.interviewType})</p>
                                                    </td>
                                                    <td className="px-8 py-5 text-xs font-black text-neutral-600 bg-neutral-50/50">
                                                        {new Date(int.scheduledDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                                    </td>
                                                    <td className="px-8 py-5 font-bold text-black">{int.interviewerId?.name}</td>
                                                    <td className="px-8 py-5">
                                                        <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${getStatusColor(int.status)}`}>
                                                            {int.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-5 text-right">
                                                        {int.status === 'Scheduled' ? (
                                                            <button onClick={() => triggerFeedbackModal(int)} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black uppercase text-[10px] tracking-widest rounded-xl shadow-md transition-colors">
                                                                ⚡ Take Action
                                                            </button>
                                                        ) : (
                                                            <div className="text-left max-w-[200px] ml-auto">
                                                                {int.rating && <p className="text-[11px] font-black text-amber-500">{'★'.repeat(int.rating)}{'☆'.repeat(5 - int.rating)}</p>}
                                                                <p className="text-[11px] font-medium text-neutral-500 truncate italic bg-neutral-50 p-2 rounded-lg border border-neutral-100">"{int.feedback || 'No notes left.'}"</p>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- TAB 4: ANALYTICS (C2) --- */}
                        {activeTab === 'analytics' && analytics && (
                            <div className="space-y-6">
                                {/* Funnel Stats Cards */}
                                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                                    {Object.entries(analytics.funnelStats).map(([key, value]) => {
                                        const colors = {
                                            Applied: 'text-neutral-500 border-neutral-200 bg-white',
                                            Shortlisted: 'text-orange-500 border-rose-200 bg-orange-50/30',
                                            Interviewing: 'text-amber-600 border-amber-200 bg-amber-50/30',
                                            Offered: 'text-rose-600 border-rose-200 bg-rose-50/30',
                                            Hired: 'text-emerald-600 border-emerald-200 bg-emerald-50/30',
                                            Rejected: 'text-rose-600 border-rose-200 bg-rose-50/30'
                                        };
                                        return (
                                            <div key={key} className={`p-5 rounded-2xl border shadow-sm text-center ${colors[key] || 'text-neutral-500 border-neutral-200 bg-white'}`}>
                                                <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">{key}</p>
                                                <p className="text-3xl font-black">{value}</p>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* CSS Funnel Visualization */}
                                <div className="bg-white p-8 rounded-3xl border border-neutral-200/60 shadow-sm">
                                    <h4 className="text-xs font-black uppercase text-neutral-400 tracking-widest mb-6">Recruitment Funnel</h4>
                                    <div className="space-y-3 max-w-2xl mx-auto">
                                        {(() => {
                                            const stages = [
                                                { key: 'Applied', color: 'bg-slate-400', label: '📥 Applied' },
                                                { key: 'Shortlisted', color: 'bg-orange-500', label: '⭐ Shortlisted' },
                                                { key: 'Interviewing', color: 'bg-amber-500', label: '🎤 Interviewed' },
                                                { key: 'Offered', color: 'bg-rose-500', label: '📄 Offered' },
                                                { key: 'Hired', color: 'bg-emerald-500', label: '✅ Hired' },
                                            ];
                                            const maxVal = Math.max(...stages.map(s => analytics.funnelStats[s.key] || 0), 1);
                                            return stages.map((s, i) => {
                                                const val = analytics.funnelStats[s.key] || 0;
                                                const pct = (val / maxVal) * 100;
                                                const indent = i * 4;
                                                return (
                                                    <div key={s.key} style={{ marginLeft: `${indent}%`, marginRight: `${indent}%` }}>
                                                        <div className="flex justify-between text-xs font-bold text-neutral-600 mb-1">
                                                            <span>{s.label}</span>
                                                            <span className="font-black">{val}</span>
                                                        </div>
                                                        <div className="w-full bg-neutral-50 rounded-full h-8 overflow-hidden shadow-inner">
                                                            <div className={`${s.color} h-8 rounded-full flex items-center justify-end pr-3 transition-all duration-700`} style={{ width: `${Math.max(pct, 5)}%` }}>
                                                                {val > 0 && <span className="text-white text-xs font-black">{Math.round(pct)}%</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                </div>

                                {/* Metrics */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                                    <button onClick={() => { setAnalyticsConfigForm({ timeToHire: analytics.avgTimeToHire, costPerHire: analytics.costPerHire }); setIsAnalyticsConfigModalOpen(true); }} className="absolute -top-10 right-0 bg-white border border-neutral-200 text-neutral-500 hover:text-orange-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm hover:shadow transition-all">
                                        ✏️ Edit Config
                                    </button>
                                    <div className="bg-white p-8 rounded-3xl border border-neutral-200/60 shadow-sm flex flex-col justify-center">
                                        <h4 className="text-xs font-black uppercase text-neutral-400 tracking-widest mb-4">Time to Hire</h4>
                                        <p className="text-6xl font-black text-orange-500 tracking-tight"><AnimatedNumber value={analytics.avgTimeToHire} /> <span className="text-2xl text-neutral-400">Days</span></p>
                                        <p className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider mt-4">Average duration from apply to hire</p>
                                    </div>
                                    <div className="bg-white p-8 rounded-3xl border border-neutral-200/60 shadow-sm flex flex-col justify-center">
                                        <h4 className="text-xs font-black uppercase text-neutral-400 tracking-widest mb-4">Cost Per Hire</h4>
                                        <p className="text-6xl font-black text-emerald-600 tracking-tight"><AnimatedNumber value={analytics.costPerHire} prefix="₹" /></p>
                                        <p className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider mt-4">Average operational cost allocation</p>
                                    </div>
                                </div>

                                {/* Source Stats */}
                                <div className="bg-white p-8 rounded-3xl border border-neutral-200/60 shadow-sm">
                                    <h4 className="text-xs font-black uppercase text-neutral-400 tracking-widest mb-6">Funnel Conversion Rates</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {(() => {
                                            const f = analytics.funnelStats || { Applied: 0, Shortlisted: 0, Interviewing: 0, Offered: 0, Hired: 0, Rejected: 0 };
                                            
                                            // Cumulative logic for funnel
                                            const totalHired = f.Hired || 0;
                                            const totalOffered = totalHired + (f.Offered || 0);
                                            const totalInterviewing = totalOffered + (f.Interviewing || 0);
                                            const totalShortlisted = totalInterviewing + (f.Shortlisted || 0);
                                            // Include rejected in total applied so the base is correct
                                            const totalApplied = totalShortlisted + (f.Applied || 0) + (f.Rejected || 0);

                                            const metrics = [
                                                { label: 'Apply → Shortlist', val: totalApplied > 0 ? Math.round((totalShortlisted / totalApplied) * 100) : 0, color: 'text-orange-500' },
                                                { label: 'Shortlist → Interview', val: totalShortlisted > 0 ? Math.round((totalInterviewing / totalShortlisted) * 100) : 0, color: 'text-amber-600' },
                                                { label: 'Interview → Offer', val: totalInterviewing > 0 ? Math.round((totalOffered / totalInterviewing) * 100) : 0, color: 'text-rose-600' },
                                                { label: 'Offer → Hire', val: totalOffered > 0 ? Math.round((totalHired / totalOffered) * 100) : 0, color: 'text-emerald-600' },
                                            ];
                                            return metrics.map(m => (
                                                <div key={m.label} className="text-center bg-neutral-50 rounded-2xl p-4 border border-neutral-100">
                                                    <p className={`text-3xl font-black ${m.color}`}><AnimatedNumber value={m.val} suffix="%" /></p>
                                                    <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mt-1">{m.label}</p>
                                                </div>
                                            ));
                                        })()}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Analytics Config Modal */}
            {isAnalyticsConfigModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-fade-in-up">
                        <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
                            <div>
                                <h2 className="text-lg font-black text-black">Edit Analytics Config</h2>
                                <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mt-1">Override calculated metrics</p>
                            </div>
                            <button onClick={() => setIsAnalyticsConfigModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-neutral-600 hover:bg-slate-300 transition-colors">✕</button>
                        </div>
                        <form onSubmit={updateAnalyticsConfig} className="p-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-wider mb-2">Time to Hire (Days)</label>
                                    <input type="number" required min="1" value={analyticsConfigForm.timeToHire} onChange={e => setAnalyticsConfigForm({ ...analyticsConfigForm, timeToHire: e.target.value })} className={inputClass} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-wider mb-2">Cost Per Hire (₹)</label>
                                    <input type="number" required min="0" value={analyticsConfigForm.costPerHire} onChange={e => setAnalyticsConfigForm({ ...analyticsConfigForm, costPerHire: e.target.value })} className={inputClass} />
                                </div>
                            </div>
                            <div className="mt-8 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsAnalyticsConfigModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-neutral-600 hover:bg-neutral-50 transition-colors">Cancel</button>
                                <button type="submit" className="bg-black hover:bg-neutral-800 text-white px-6 py-2.5 rounded-xl text-sm font-black shadow-md shadow-rose-200 transition-all">Save Config</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- SLIM SCROLLBAR CSS --- */}
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background-color: #cbd5e1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background-color: #94a3b8;
                }
            `}</style>
        </div>
    );
}