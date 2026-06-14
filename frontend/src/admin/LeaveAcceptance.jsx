import { useState, useEffect, useMemo } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

// Dynamically handle Create React App or Vite Env Vars
// Vite specific environment variable handling
const API_BASE = import.meta.env.VITE_API_BASE || '/api';

const Card = ({ children, className = '' }) => (
    <div className={`rounded-2xl border border-neutral-200/60 bg-white p-6 shadow-sm hover:shadow-md transition-shadow duration-300 ${className}`}>
        {children}
    </div>
);

const SectionHeader = ({ title, subtitle, action }) => (
    <div className="mb-5 flex justify-between items-start">
        <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-neutral-400">{title}</h3>
            {subtitle && <p className="text-sm font-semibold text-neutral-600 mt-1">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
    </div>
);

export default function LeaveManagement() {
    const [subTab, setSubTab] = useState('requests');
    const [statusFilter, setStatusFilter] = useState('All');

    // --- DYNAMIC DATA STATES ---
    const [leaves, setLeaves] = useState([]);
    const [policies, setPolicies] = useState([]);
    const [employees, setEmployees] = useState([]);

    // --- PAGINATION STATE ---
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // --- UI & LOADING STATES ---
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessingId, setIsProcessingId] = useState(null);
    const [isHrLeavePowerEnabled, setIsHrLeavePowerEnabled] = useState(true);
    const [isTogglingPower, setIsTogglingPower] = useState(false);

    // --- POLICY MODAL STATES ---
    const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
    const [isSavingPolicy, setIsSavingPolicy] = useState(false);
    const [policyForm, setPolicyForm] = useState({ _id: null, type: '', annualQuota: '', accrual: 'Yearly upfront', carryForward: 'No', encashment: 'No', gender: 'All', carryForwardLimit: 0, encashmentAllowed: false, accrualType: 'None' });

    // --- CALENDAR STATE ---
    const [currentDate, setCurrentDate] = useState(new Date());
    const [calendarEvents, setCalendarEvents] = useState([]);

    const authHeaders = useMemo(() => ({
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json'
    }), []);

    // --- 📥 FETCH FROM DB ---
    async function fetchDashboardData(page = 1) {
        setIsLoading(true);
        try {
            const [leavesRes, policiesRes, empRes, calRes, powerRes] = await Promise.all([
                fetch(`${API_BASE}/leaves/all?page=${page}&limit=20`, { headers: authHeaders }),
                fetch(`${API_BASE}/leave-policies`, { headers: authHeaders }),
                fetch(`${API_BASE}/employees`, { headers: authHeaders }),
                fetch(`${API_BASE}/leaves/calendar`, { headers: authHeaders }),
                fetch(`${API_BASE}/leaves/hr-power-status`, { headers: authHeaders })
            ]);

            if (leavesRes.ok) {
                const leavesPayload = await leavesRes.json();
                const leavesData = leavesPayload.data || [];
                setCurrentPage(leavesPayload.currentPage);
                setTotalPages(leavesPayload.totalPages);

                const formattedLeaves = leavesData.map(leave => ({
                    ...leave,
                    employeeName: leave.employeeId?.name || 'Unknown Employee',
                    empId: leave.employeeId?.empId || 'N/A',
                    department: leave.employeeId?.department || 'General',
                }));
                setLeaves(formattedLeaves);
            }

            if (policiesRes.ok) {
                const policiesData = await policiesRes.json();
                setPolicies(policiesData);
            }

            if (empRes.ok) {
                const empData = await empRes.json();
                setEmployees(empData.filter(e => e.status !== 'Archived'));
            }

            if (calRes.ok) {
                const calData = await calRes.json();
                const formattedEvents = calData.map(e => ({
                    ...e,
                    start: new Date(e.start),
                    end: new Date(e.end)
                }));
                setCalendarEvents(formattedEvents);
            }

            if (powerRes.ok) {
                const powerData = await powerRes.json();
                setIsHrLeavePowerEnabled(powerData.isHrLeavePowerEnabled);
            }

        } catch (error) {
            console.error("Fetch Error:", error);
            toast.error("Failed to sync data.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData(currentPage);
    }, [authHeaders, currentPage]);

    async function handleToggleHrPower() {
        setIsTogglingPower(true);
        try {
            const res = await fetch(`${API_BASE}/leaves/toggle-hr-power`, {
                method: 'PATCH',
                headers: authHeaders,
                body: JSON.stringify({ enablePower: !isHrLeavePowerEnabled })
            });
            if (!res.ok) throw new Error("Failed to toggle HR leave power.");
            const data = await res.json();
            setIsHrLeavePowerEnabled(data.isHrLeavePowerEnabled);
            toast.success(data.message);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsTogglingPower(false);
        }
    };

    // --- 📤 UPDATE LEAVE REQUEST DB (APPROVE / REJECT) ---
    async function handleLeaveAction(id, actionType) {
        setIsProcessingId(id);
        try {
            const res = await fetch(`${API_BASE}/leaves/${id}/action`, {
                method: 'PATCH',
                headers: authHeaders,
                body: JSON.stringify({ action: actionType })
            });

            if (!res.ok) throw new Error("Failed to process leave action.");

            const newStatus = actionType === 'Approve' ? 'Approved' : 'Rejected';
            setLeaves(prev => prev.map(l => l._id === id ? { ...l, status: newStatus } : l));
            toast.success(`Leave ${newStatus.toLowerCase()}!`);

        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsProcessingId(null);
        }
    };

    // --- ⚙️Â POLICY CRUD HANDLERS ---
    const openNewPolicyModal = () => {
        setPolicyForm({ _id: null, type: '', annualQuota: '', accrual: 'Yearly upfront', carryForward: 'No', encashment: 'No', gender: 'All', carryForwardLimit: 0, encashmentAllowed: false, accrualType: 'None' });
        setIsPolicyModalOpen(true);
    };

    const openEditPolicyModal = (policy) => {
        setPolicyForm(policy);
        setIsPolicyModalOpen(true);
    };

    async function handleSavePolicy(e) {
        e.preventDefault();
        setIsSavingPolicy(true);
        const isEditing = !!policyForm._id;
        const method = isEditing ? 'PUT' : 'POST';
        const url = isEditing ? `${API_BASE}/leave-policies/${policyForm._id}` : `${API_BASE}/leave-policies`;

        try {
            const res = await fetch(url, {
                method,
                headers: authHeaders,
                body: JSON.stringify(policyForm)
            });

            if (!res.ok) throw new Error("Failed to save policy configuration.");

            toast.success(isEditing ? "Policy updated successfully!" : "New leave policy created!");
            setIsPolicyModalOpen(false);
            fetchDashboardData(currentPage);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsSavingPolicy(false);
        }
    };

    async function handleDeletePolicy(id) {
        if (!window.confirm("Are you sure you want to permanently delete this leave policy?")) return;

        try {
            const res = await fetch(`${API_BASE}/leave-policies/${id}`, {
                method: 'DELETE',
                headers: authHeaders
            });
            if (!res.ok) throw new Error("Failed to delete policy.");

            setPolicies(prev => prev.filter(p => p._id !== id));
            toast.info("Policy deleted successfully.");
        } catch (error) {
            toast.error(error.message);
        }
    };

    // --- DERIVED DATA & COMPUTATIONS ---
    const filteredLeaves = useMemo(() => {
        if (statusFilter === 'All') return leaves;
        return leaves.filter(l => l.status === statusFilter);
    }, [leaves, statusFilter]);

    const stats = useMemo(() => {
        return {
            pending: leaves.filter(l => l.status === 'Pending').length,
            approved: leaves.filter(l => l.status === 'Approved').length,
            rejected: leaves.filter(l => l.status === 'Rejected').length,
            lopDays: leaves.filter(l => l.isLossOfPay && l.status === 'Approved').reduce((acc, curr) => acc + curr.days, 0)
        };
    }, [leaves]);

    const departmentStats = useMemo(() => {
        const statsObj = {};
        leaves.filter(l => l.status === 'Approved').forEach(l => {
            const dept = l.department;
            if (!statsObj[dept]) statsObj[dept] = 0;
            statsObj[dept] += l.days;
        });
        return statsObj;
    }, [leaves]);

    const employeeBalances = useMemo(() => {
        const balances = [];
        employees.forEach(emp => {
            const empLeaves = leaves.filter(l => l.employeeId?._id === emp._id && l.status === 'Approved');
            const empBalances = policies.map(policy => {
                const consumed = empLeaves.filter(l => l.type === policy.type).reduce((acc, curr) => acc + curr.days, 0);
                const quota = isNaN(Number(policy.annualQuota)) ? 0 : Number(policy.annualQuota);
                return { type: policy.type, quota, consumed, remaining: quota - consumed };
            });
            balances.push({ employee: emp, balances: empBalances });
        });
        return balances;
    }, [employees, leaves, policies]);

    const calendarDays = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const days = [];
        for (let i = 0; i < firstDay; i++) days.push(null);
        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const overlapping = leaves.filter(l => {
                if (l.status !== 'Approved') return false;
                const s = new Date(l.startDate);
                const e = new Date(l.endDate);
                const d = new Date(dateStr);
                return d >= s && d <= e;
            });
            days.push({ day: i, dateStr, leaves: overlapping });
        }
        return days;
    }, [currentDate, leaves]);

    const changeMonth = (offset) => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
    };

    const eventStyleGetter = (event) => {
        let backgroundColor = '#4f46e5'; // rose-600
        if (event.type === 'holiday') {
            backgroundColor = '#059669'; // emerald-600
        } else if (event.resource && event.resource.isLossOfPay) {
            backgroundColor = '#e11d48'; // rose-600
        }
        return { style: { backgroundColor, borderRadius: '5px', opacity: 0.9, color: 'white', border: '0px', display: 'block', padding: '2px 5px', fontSize: '12px', fontWeight: 'bold' } };
    };

    return (
        <div className="min-h-screen flex bg-[#f8fafc] font-sans text-black selection:bg-orange-100 selection:text-rose-900">
            <ToastContainer position="top-right" autoClose={4000} theme="light" />
            <AdminSidebar activeModule="leaves" />

            <main className="flex-1 px-4 py-8 md:px-10 md:py-10 overflow-y-auto md:ml-64 relative">

                {/* --- MODAL OVERLAY FOR POLICIES --- */}
                {isPolicyModalOpen && (
                    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
                                <div>
                                    <h3 className="text-xl font-black text-black">{policyForm._id ? 'Edit Leave Policy' : 'Create Leave Policy'}</h3>
                                    <p className="text-xs font-semibold text-neutral-500 mt-1">Configure limits, accruals, and encashment rules.</p>
                                </div>
                                <button onClick={() => setIsPolicyModalOpen(false)} className="h-8 w-8 bg-white border border-neutral-200 rounded-full text-neutral-500 hover:bg-neutral-50 font-bold">✕</button>
                            </div>

                            <form onSubmit={handleSavePolicy} className="p-6 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Leave Type Name *</label>
                                        <input required type="text" placeholder="e.g., Sick Leave" value={policyForm.type} onChange={e => setPolicyForm({ ...policyForm, type: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Annual Quota (Days) *</label>
                                        <input required type="text" placeholder="e.g., 12 or 'Dynamic'" value={policyForm.annualQuota} onChange={e => setPolicyForm({ ...policyForm, annualQuota: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Accrual Rule</label>
                                        <select value={policyForm.accrual} onChange={e => setPolicyForm({ ...policyForm, accrual: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none bg-white">
                                            <option value="Yearly upfront">Yearly upfront</option>
                                            <option value="Monthly prorated">Monthly prorated</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Carry Forward Policy</label>
                                        <input type="text" placeholder="e.g., Max 5 days or No" value={policyForm.carryForward} onChange={e => setPolicyForm({ ...policyForm, carryForward: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Encashment Rules</label>
                                        <input type="text" placeholder="e.g., Yes (Above 15 days) or No" value={policyForm.encashment} onChange={e => setPolicyForm({ ...policyForm, encashment: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Gender Restriction</label>
                                        <select value={policyForm.gender} onChange={e => setPolicyForm({ ...policyForm, gender: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none bg-white">
                                            <option value="All">All</option>
                                            <option value="Male">Male Only</option>
                                            <option value="Female">Female Only</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Accrual Type</label>
                                        <select value={policyForm.accrualType || 'None'} onChange={e => setPolicyForm({ ...policyForm, accrualType: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none bg-white">
                                            <option value="None">None (Fixed)</option>
                                            <option value="Monthly">Monthly Accrual</option>
                                            <option value="Yearly">Yearly Accrual</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Carry Forward Limit (Days)</label>
                                        <input type="number" min="0" max="365" value={policyForm.carryForwardLimit || 0} onChange={e => setPolicyForm({ ...policyForm, carryForwardLimit: Number(e.target.value) })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" placeholder="0 = no carry forward" />
                                    </div>
                                    <div className="flex items-center gap-3 py-2">
                                        <input type="checkbox" id="encashmentAllowed" checked={policyForm.encashmentAllowed || false} onChange={e => setPolicyForm({ ...policyForm, encashmentAllowed: e.target.checked })} className="w-4 h-4 accent-rose-600" />
                                        <label htmlFor="encashmentAllowed" className="text-xs font-bold text-black cursor-pointer">Allow Leave Encashment</label>
                                    </div>
                                </div>
                                <div className="border-t border-neutral-100 pt-6 flex justify-end gap-3">
                                    <button type="button" onClick={() => setIsPolicyModalOpen(false)} className="px-5 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                    <button type="submit" disabled={isSavingPolicy} className="px-6 py-2 text-sm font-bold text-white bg-black rounded-xl shadow-md hover:bg-neutral-800 disabled:bg-rose-300 transition">
                                        {isSavingPolicy ? 'Saving Database...' : policyForm._id ? 'Update Policy' : 'Create Policy'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                <div className="max-w-7xl mx-auto space-y-8">
                    {/* --- HEADER & NAVIGATION --- */}
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-neutral-200/80 pb-6">
                        <div>
                            <p className="text-xs font-black text-orange-500 uppercase tracking-widest">Command Center</p>
                            <h1 className="mt-2 text-4xl font-black tracking-tight text-black">Leave Management</h1>
                            <p className="mt-2 text-sm text-neutral-500 font-medium">Review requests, manage policies, view calendars, and analyze reports.</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex bg-neutral-50/80 p-1.5 rounded-xl border border-neutral-200/60 shadow-inner text-sm font-bold overflow-x-auto">
                                {['requests', 'policies', 'calendar', 'reports'].map((st) => (
                                    <button
                                        key={st} onClick={() => setSubTab(st)}
                                        className={`px-6 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap flex items-center gap-2 ${subTab === st ? 'bg-white text-black shadow-sm border border-neutral-200/50' : 'text-neutral-500 hover:text-black'}`}
                                    >
                                        <span className="capitalize">{st}</span>
                                        {st === 'requests' && stats.pending > 0 && (
                                            <span className="bg-rose-500 text-white px-2 py-0.5 rounded-full text-[9px] shadow-sm">{stats.pending}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                            {subTab === 'requests' && (
                                <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border border-neutral-200">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-black">HR Approval Power</span>
                                        <span className="text-[9px] font-semibold text-neutral-400">{isHrLeavePowerEnabled ? 'Enabled' : 'Disabled'}</span>
                                    </div>
                                    <button
                                        onClick={handleToggleHrPower}
                                        disabled={isTogglingPower}
                                        className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 ${isHrLeavePowerEnabled ? 'bg-orange-500' : 'bg-slate-300'}`}
                                    >
                                        <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${isHrLeavePowerEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                    </button>
                                </div>
                            )}
                            {subTab === 'policies' && (
                                <button onClick={openNewPolicyModal} className="bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md hover:bg-slate-800 transition whitespace-nowrap">
                                    + New Policy
                                </button>
                            )}
                        </div>
                    </div>

                    {/* ==========================================
                        TAB 1: REQUESTS
                    ========================================== */}
                    {subTab === 'requests' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                <Card className="flex flex-col gap-2 bg-amber-50/50 border-amber-100">
                                    <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Pending Action</p>
                                    <p className="text-4xl font-black text-amber-600">{stats.pending}</p>
                                </Card>
                                <Card className="flex flex-col gap-2 bg-emerald-50/50 border-emerald-100">
                                    <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Approved Leaves</p>
                                    <p className="text-4xl font-black text-emerald-600">{stats.approved}</p>
                                </Card>
                                <Card className="flex flex-col gap-2 bg-rose-50/50 border-rose-100">
                                    <p className="text-[10px] font-black text-rose-800 uppercase tracking-widest">Rejected Leaves</p>
                                    <p className="text-4xl font-black text-rose-600">{stats.rejected}</p>
                                </Card>
                                <Card className="flex flex-col gap-2 bg-orange-50/50 border-rose-100">
                                    <p className="text-[10px] font-black text-rose-800 uppercase tracking-widest">Total LOP Days</p>
                                    <p className="text-4xl font-black text-orange-500">{stats.lopDays}</p>
                                </Card>
                            </div>

                            <Card className="p-0! overflow-hidden">
                                <div className="p-6 border-b border-neutral-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white">
                                    <SectionHeader title="Leave Roster" subtitle={`Page ${currentPage} of ${totalPages}`} />
                                    <div className="flex bg-neutral-50 p-1 rounded-lg border border-neutral-200 shadow-inner">
                                        {['All', 'Pending', 'Approved', 'Rejected'].map(filter => (
                                            <button
                                                key={filter} onClick={() => setStatusFilter(filter)}
                                                className={`px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition-all ${statusFilter === filter ? 'bg-white shadow-sm text-orange-500 border border-neutral-200/50' : 'text-neutral-400 hover:text-neutral-600'}`}
                                            >
                                                {filter}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="overflow-x-auto bg-white">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-200">
                                            <tr>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Employee</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Leave Type & Reason</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Duration</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Status</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {isLoading ? (
                                                <tr><td colSpan="5" className="text-center py-16 text-orange-500 text-sm font-bold animate-pulse">Syncing Database...</td></tr>
                                            ) : filteredLeaves.length === 0 ? (
                                                <tr><td colSpan="5" className="text-center py-16 text-neutral-400 text-sm font-semibold">No leave requests found.</td></tr>
                                            ) : filteredLeaves.map(leave => (
                                                <tr key={leave._id} className={`hover:bg-neutral-50/60 transition-colors ${isProcessingId === leave._id ? 'opacity-50 pointer-events-none' : ''}`}>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-9 w-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-neutral-600 text-xs">
                                                                {leave.employeeName?.charAt(0) || 'U'}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-black">{leave.employeeName}</p>
                                                                <p className="text-[10px] text-neutral-500 font-mono mt-0.5 uppercase tracking-wider">{leave.empId} • {leave.department}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border shadow-sm ${leave.isLossOfPay ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-orange-50 text-orange-600 border-rose-200'}`}>
                                                                {leave.type}
                                                            </span>
                                                            {leave.isLossOfPay && <span className="text-[9px] font-black text-rose-500 uppercase">LOP</span>}
                                                        </div>
                                                        <p className="text-xs text-neutral-500 max-w-62.5 truncate italic" title={leave.reason}>"{leave.reason}"</p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="font-mono text-xs font-bold text-black">{new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</p>
                                                        <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400 mt-1">{leave.days} Day(s)</p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border shadow-sm ${leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                            leave.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                                                'bg-amber-50 text-amber-700 border-amber-200'
                                                            }`}>
                                                            {leave.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        {leave.status === 'Pending' ? (
                                                            <div className="flex justify-end gap-2">
                                                                <button onClick={() => handleLeaveAction(leave._id, 'Reject')} className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 hover:bg-rose-100 transition border border-rose-100 shadow-sm">Reject</button>
                                                                <button onClick={() => handleLeaveAction(leave._id, 'Approve')} className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition border border-emerald-100 shadow-sm">Approve</button>
                                                            </div>
                                                        ) : (
                                                            <div className="text-right">
                                                                <span className="text-xs text-neutral-400 font-semibold italic border border-neutral-100 bg-neutral-50 px-3 py-1.5 rounded-lg">Processed</span>
                                                                {leave.actionedByName && (
                                                                    <div className="text-[9px] text-zinc-400 font-bold capitalize mt-1">
                                                                        by {leave.actionedByName} ({leave.actionedByIdString})
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {totalPages > 1 && (
                                    <div className="p-4 border-t border-neutral-100 flex justify-end gap-2 bg-neutral-50">
                                        <button
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            className="px-4 py-2 text-xs font-bold bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 disabled:opacity-50"
                                        >
                                            Previous
                                        </button>
                                        <button
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(p => p + 1)}
                                            className="px-4 py-2 text-xs font-bold bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 disabled:opacity-50"
                                        >
                                            Next
                                        </button>
                                    </div>
                                )}
                            </Card>
                        </div>
                    )}

                    {/* ==========================================
                        TAB 2: POLICIES
                    ========================================== */}
                    {subTab === 'policies' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in">
                            <Card>
                                <SectionHeader title="Active Leave Policies" subtitle="Global organizational time-off configurations" />

                                {isLoading ? (
                                    <div className="py-10 text-center text-sm font-bold text-orange-500 animate-pulse">Syncing Policies...</div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {policies.map(policy => (
                                            <div key={policy._id} className="group border border-neutral-200 rounded-2xl p-6 bg-white hover:shadow-xl hover:border-orange-500 transition-all duration-300 cursor-pointer relative overflow-hidden">
                                                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                                    <button onClick={() => openEditPolicyModal(policy)} className="bg-neutral-50 text-neutral-600 p-2 rounded-lg shadow hover:bg-orange-50 hover:text-orange-500 transition" title="Edit">
                                                        ✏️
                                                    </button>
                                                    <button onClick={() => handleDeletePolicy(policy._id)} className="bg-neutral-50 text-neutral-600 p-2 rounded-lg shadow hover:bg-rose-50 hover:text-rose-600 transition" title="Delete">
                                                        🗑️
                                                    </button>
                                                </div>

                                                <div className="flex flex-col gap-2 mb-6">
                                                    <h4 className="text-lg font-black text-black tracking-tight">{policy.type}</h4>
                                                    <span className="self-start bg-orange-50 text-orange-600 border border-rose-100 px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-sm">
                                                        {policy.annualQuota} {isNaN(Number(policy.annualQuota)) ? '' : 'Days / Year'}
                                                    </span>
                                                </div>

                                                <div className="space-y-3 text-sm">
                                                    <div className="flex justify-between border-b border-slate-50 pb-2"><span className="text-neutral-500 font-semibold text-xs uppercase tracking-wider">Accrual</span> <span className="font-bold text-black text-right">{policy.accrual}</span></div>
                                                    <div className="flex justify-between border-b border-slate-50 pb-2"><span className="text-neutral-500 font-semibold text-xs uppercase tracking-wider">Carry Fwd</span> <span className="font-bold text-black text-right">{policy.carryForward}</span></div>
                                                    <div className="flex justify-between pb-2 border-b border-slate-50"><span className="text-neutral-500 font-semibold text-xs uppercase tracking-wider">Encashment</span> <span className="font-bold text-black text-right">{policy.encashment}</span></div>
                                                    <div className="flex justify-between pb-2"><span className="text-neutral-500 font-semibold text-xs uppercase tracking-wider">Gender Req</span> <span className={`font-bold text-right ${policy.gender !== 'All' ? 'text-rose-600' : 'text-black'}`}>{policy.gender}</span></div>
                                                </div>
                                            </div>
                                        ))}
                                        {policies.length === 0 && !isLoading && (
                                            <div className="col-span-full py-12 text-center text-neutral-400 text-sm font-semibold border-2 border-dashed border-neutral-200 rounded-2xl">No policies configured yet. Click "+ New Policy" to begin.</div>
                                        )}
                                    </div>
                                )}
                            </Card>
                        </div>
                    )}

                    {/* ==========================================
                        TAB 3: CALENDAR
                    ========================================== */}
                    {subTab === 'calendar' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in">
                            <Card className="flex flex-col">
                                <SectionHeader title="Visual Leave & Holiday Calendar" subtitle="Interactive calendar displaying overlapping employee leaves and company holidays." />
                                <div className="h-150 mt-4">
                                    <Calendar
                                        localizer={localizer}
                                        events={calendarEvents}
                                        startAccessor="start"
                                        endAccessor="end"
                                        style={{ height: '100%', fontFamily: 'inherit' }}
                                        eventPropGetter={eventStyleGetter}
                                        views={['month', 'week', 'day']}
                                        popup
                                        tooltipAccessor={e => `${e.title}\n${e.type === 'holiday' ? 'Company Holiday' : (e.resource?.reason || 'No Reason provided')}`}
                                    />
                                </div>
                                <div className="mt-6 flex flex-wrap gap-4 border-t border-neutral-100 pt-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-black"></div>
                                        <span className="text-xs font-bold text-neutral-600">Approved Leave</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-emerald-600"></div>
                                        <span className="text-xs font-bold text-neutral-600">Company Holiday</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-rose-600"></div>
                                        <span className="text-xs font-bold text-neutral-600">Loss of Pay (LOP)</span>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    )}

                    {/* ==========================================
                        TAB 4: REPORTS
                    ========================================== */}
                    {subTab === 'reports' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <Card className="bg-linear-to-br from-rose-50 to-white border-rose-200 shadow-sm lg:col-span-1 flex flex-col justify-center">
                                    <SectionHeader title="Loss of Pay (LOP) Tracker" subtitle="Current payroll cycle impact" />
                                    <div className="mt-4 flex items-end gap-4">
                                        <div>
                                            <p className="text-6xl font-black text-rose-600 tracking-tighter">{stats.lopDays}</p>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400 mt-2">Total LOP Days Logged</p>
                                        </div>
                                    </div>
                                    <p className="text-xs text-rose-500 mt-4 font-medium">These days must be deducted from the upcoming payroll run.</p>
                                </Card>

                                <Card className="lg:col-span-2">
                                    <SectionHeader title="Department-wise Leave Usage" subtitle="Total approved leave days historically taken by department" />
                                    <div className="mt-6 space-y-5">
                                        {Object.entries(departmentStats).length === 0 ? (
                                            <p className="text-sm text-neutral-400 font-semibold text-center py-8">No approved leaves yet.</p>
                                        ) : (
                                            Object.entries(departmentStats).sort((a, b) => b[1] - a[1]).map(([dept, days]) => {
                                                const max = Math.max(...Object.values(departmentStats));
                                                const percent = (days / max) * 100;
                                                return (
                                                    <div key={dept} className="group">
                                                        <div className="flex justify-between text-xs font-bold text-black mb-2 uppercase tracking-tight">
                                                            <span>{dept}</span>
                                                            <span className="text-orange-500">{days} Days</span>
                                                        </div>
                                                        <div className="w-full h-3 bg-neutral-50 rounded-full overflow-hidden shadow-inner">
                                                            <div className="h-full rounded-full bg-orange-500 group-hover:opacity-80 transition-opacity" style={{ width: `${percent}%` }} />
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </Card>
                            </div>

                            <Card className="p-0! overflow-hidden">
                                <div className="p-6 border-b border-neutral-100 bg-white">
                                    <SectionHeader title="Employee Leave Balances" subtitle="Remaining quotas based on active policies and historical approved usage" />
                                </div>
                                <div className="overflow-x-auto bg-white p-6">
                                    {policies.length === 0 ? (
                                        <div className="text-center py-10 text-neutral-400 text-sm font-semibold">Please configure Leave Policies first.</div>
                                    ) : (
                                        <table className="w-full text-left text-sm whitespace-nowrap border-collapse border border-neutral-200 rounded-lg">
                                            <thead className="bg-neutral-50">
                                                <tr>
                                                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-neutral-500 border border-neutral-200">Employee</th>
                                                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-neutral-500 border border-neutral-200">Dept</th>
                                                    {policies.map(p => (
                                                        <th key={p._id} className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.15em] text-neutral-500 border border-neutral-200 text-center">
                                                            {p.type} <br /><span className="text-[8px] text-neutral-400">Total: {p.annualQuota}</span>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {employeeBalances.length === 0 ? (
                                                    <tr><td colSpan={policies.length + 2} className="text-center py-10 text-neutral-400 text-sm font-semibold">No employees found.</td></tr>
                                                ) : (
                                                    employeeBalances.map((eb, idx) => (
                                                        <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                                                            <td className="px-4 py-3 border border-neutral-200 font-bold text-black">{eb.employee.name}</td>
                                                            <td className="px-4 py-3 border border-neutral-200 text-xs text-neutral-500 font-mono">{eb.employee.department}</td>
                                                            {eb.balances.map((b, i) => (
                                                                <td key={i} className="px-4 py-3 border border-neutral-200 text-center">
                                                                    <div className="flex flex-col items-center gap-1">
                                                                        <span className={`text-xs font-black ${b.remaining <= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                                            {b.remaining} Left
                                                                        </span>
                                                                        <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest">{b.consumed} Used</span>
                                                                    </div>
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </Card>
                        </div>
                    )}
                </div>
            </main>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
            `}</style>
        </div>
    );
}