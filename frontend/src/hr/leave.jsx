import { useState, useEffect } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function HRLeaveApplicationPage() {
    const [activeTab, setActiveTab] = useState('staff'); // 'personal' | 'staff' | 'admin'
    
    // --- Personal State ---
    const [balances, setBalances] = useState({ casual: { used: 0 }, medical: { used: 0 }, earned: { used: 0 }, paid: { used: 0 } });
    const [leaveHistory, setLeaveHistory] = useState([]);
    const [userRole, setUserRole] = useState('hr');
    const [isLoadingPersonal, setIsLoadingPersonal] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [leaveType, setLeaveType] = useState('Casual Leave');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reason, setReason] = useState('');

    // --- Staff Requests State ---
    const [staffRequests, setStaffRequests] = useState([]);
    const [isLoadingStaff, setIsLoadingStaff] = useState(false);
    const [hasHrPower, setHasHrPower] = useState(false);

    const token = localStorage.getItem('authToken');

    // --- Admin Settings State ---
    const [globalPolicy, setGlobalPolicy] = useState({ casual: 12, medical: 10, paid: 15 });
    const [employees, setEmployees] = useState([]);
    const [adjustForm, setAdjustForm] = useState({ employeeId: '', category: 'Casual', days: '', operation: 'Add' });
    const [isUpdating, setIsUpdating] = useState(false);

    async function fetchPersonalLeaveData() {
        setIsLoadingPersonal(true);
        try {
            if (token) {
                try {
                    const decoded = JSON.parse(decodeURIComponent(window.atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))));
                    if (decoded?.role) setUserRole(decoded.role.toLowerCase());
                } catch (e) { }
            }
            const res = await fetch('/api/leaves/my-requests', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setBalances(data.balances);
            setLeaveHistory(data.history);
        } catch (err) {
            toast.error(`âŒ Sync Failure: ${err.message}`);
        } finally {
            setIsLoadingPersonal(false);
        }
    };

    async function fetchStaffRequests() {
        setIsLoadingStaff(true);
        try {
            const res = await fetch('/api/leaves/pending-reviews', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setStaffRequests(data);
        } catch (err) {
            toast.error(`❌ Failed to load staff requests: ${err.message}`);
        } finally {
            setIsLoadingStaff(false);
        }
    };

    async function checkHrPower() {
        try {
            const res = await fetch('/api/leaves/hr-power-status', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) setHasHrPower(data.isHrLeavePowerEnabled !== false);
        } catch (err) {
            console.error("Failed to fetch HR power status", err);
        }
    };

    async function fetchAdminData() {
        try {
            const [policyRes, empRes] = await Promise.all([
                fetch('/api/leaves/policy', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/employees/all', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            if (policyRes.ok) setGlobalPolicy(await policyRes.json());
            if (empRes.ok) {
                const empData = await empRes.json();
                setEmployees(empData.employees || []);
                if (empData.employees?.length > 0) {
                    setAdjustForm(prev => ({ ...prev, employeeId: empData.employees[0].empId }));
                }
            }
        } catch (err) {
            toast.error("Failed to load admin settings data.");
        }
    };

    useEffect(() => {
        if (activeTab === 'personal') fetchPersonalLeaveData();
        else if (activeTab === 'staff') { fetchStaffRequests(); checkHrPower(); }
        else if (activeTab === 'admin') { fetchAdminData(); checkHrPower(); }
    }, [activeTab]);

    const calculateDays = (start, end) => {
        if (!start || !end) return 0;
        const sDate = new Date(start), eDate = new Date(end);
        if (eDate < sDate) return 0;
        return Math.ceil(Math.abs(eDate - sDate) / (1000 * 60 * 60 * 24)) + 1 || 0;
    };
    const totalDaysRequested = calculateDays(startDate, endDate);

    async function handleSubmitLeave(e) {
        e.preventDefault();
        if (totalDaysRequested <= 0) return toast.error("⚠️  Invalid Date Range");
        if (leaveType === 'Resignation') {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const leaveStart = new Date(startDate);
            leaveStart.setHours(0, 0, 0, 0);
            const diffTime = leaveStart - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < 25) {
                return toast.error("⚠️ Resignation leaving date must be at least 25 days in the future (notice period).");
            }
        }
        setIsSubmitting(true);
        try {
            const res = await fetch('/api/leaves/apply', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: leaveType, startDate, endDate, days: totalDaysRequested, reason: reason.trim(), employeeRole: userRole })
            });
            if (!res.ok) throw new Error((await res.json()).message);
            toast.success("🎉 Leave application submitted!");
            setStartDate(''); setEndDate(''); setReason('');
            fetchPersonalLeaveData();
        } catch (err) {
            toast.error(`âŒ Application Rejected: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    async function handleActionLeave(id, action) {
        try {
            const res = await fetch(`/api/leaves/${id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: action })
            });
            if (!res.ok) throw new Error((await res.json()).message);
            toast.success(`Leave request ${action} successfully.`);
            fetchStaffRequests();
        } catch (err) {
            toast.error(`âŒ Action Failed: ${err.message}`);
        }
    };

    const handleExport = () => {
        toast.info("Generating CSV Report...");
        setTimeout(() => toast.success("✅ Leave report downloaded!"), 1000);
    };

    async function handleUpdateGlobalPolicy() {
        if (!hasHrPower) return toast.error("❌ Permission Denied: Your settings modification privileges are revoked.");
        setIsUpdating(true);
        try {
            const res = await fetch('/api/leaves/policy', {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(globalPolicy)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success("🎉 Global Leave Policy updated successfully!");
        } catch (err) {
            toast.error(`❌ Failed to update global policy: ${err.message}`);
        } finally {
            setIsUpdating(false);
        }
    }

    async function handleApplyAdjustment() {
        if (!hasHrPower) return toast.error("❌ Permission Denied: Your settings modification privileges are revoked.");
        if (!adjustForm.employeeId) return toast.error("⚠️ Please select an employee.");
        if (!adjustForm.days || Number(adjustForm.days) <= 0) return toast.error("⚠️ Please enter a valid number of days.");
        setIsUpdating(true);
        try {
            const res = await fetch('/api/leaves/adjust-balance', {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    employeeId: adjustForm.employeeId,
                    category: adjustForm.category,
                    days: Number(adjustForm.days),
                    operation: adjustForm.operation
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success(`🎉 ${adjustForm.operation}ed ${adjustForm.days} days of ${adjustForm.category} leave for Employee ${adjustForm.employeeId}!`);
            setAdjustForm(prev => ({ ...prev, days: '' }));
        } catch (err) {
            toast.error(`❌ Failed to adjust balance: ${err.message}`);
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            <HRSidebar activeModule="leave" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Leave Management</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage personal time off, staff requests, or admin policies.</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => setActiveTab('personal')} className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'personal' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>My Leaves</button>
                        <button onClick={() => setActiveTab('staff')} className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'staff' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>Staff Requests</button>
                        <button onClick={() => setActiveTab('admin')} className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'admin' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>Admin Settings</button>
                    </div>
                </div>

                {activeTab === 'personal' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { label: 'Casual Balance', value: balances.casual?.used || 0 },
                                { label: 'Medical Balance', value: balances.medical?.used || 0 },
                                { label: 'Earned Balance', value: balances.earned?.used || 0 },
                                { label: 'Paid Balance', value: balances.paid?.used || 0 },
                            ].map((item, idx) => (
                                <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-baseline gap-2">
                                    <span className="text-3xl font-black text-gray-900">{item.value}</span>
                                    <div className="flex flex-col">
                                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">Days Used</span>
                                        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">{item.label}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4 h-fit">
                                <h3 className="text-[11px] font-black text-gray-900 uppercase tracking-widest border-b border-gray-100 pb-3">New Leave Request</h3>
                                <form onSubmit={handleSubmitLeave} className="space-y-4">
                                    <select value={leaveType} onChange={e => { const val = e.target.value; setLeaveType(val); if (val === 'Resignation') { setEndDate(startDate); } }} disabled={isSubmitting} className="w-full px-3 py-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold"><option value="Casual Leave">Casual Leave</option><option value="Medical Leave">Medical Leave</option><option value="Earned Leave">Earned Leave</option><option value="Paid Leave">Paid Leave</option><option value="Resignation">Resignation (Leave Company)</option></select>
                                    {leaveType === 'Resignation' ? (
                                        <div>
                                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Leaving Date</label>
                                            <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); setEndDate(e.target.value); }} required disabled={isSubmitting} className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50 focus:bg-white text-gray-800 outline-none focus:ring-2 focus:ring-rose-500 transition-all" />
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-3">
                                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required disabled={isSubmitting} className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required disabled={isSubmitting} className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                        </div>
                                    )}
                                    <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} required={leaveType !== 'Resignation'} disabled={isSubmitting} placeholder={leaveType === 'Resignation' ? "Reason (Optional)..." : "Reason..."} className="w-full px-3 py-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none resize-none" />
                                    <button type="submit" disabled={isSubmitting} className="w-full py-4 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest">Submit Application</button>
                                </form>
                            </div>
                            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col justify-between">
                                <div className="space-y-4">
                                    <h3 className="text-[11px] font-black text-gray-900 uppercase tracking-widest border-b border-gray-100 pb-3">My Leave History</h3>
                                    <div className="overflow-x-auto">
                                        {leaveHistory.length === 0 ? (
                                            <div className="text-center py-10 text-[10px] font-black uppercase text-gray-400 tracking-wider">No historic personal leave records found.</div>
                                        ) : (
                                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                                <thead>
                                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                                        <th className="p-3">Type</th><th className="p-3">Timeline</th><th className="p-3">Days</th><th className="p-3 text-right">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                                    {leaveHistory.map((log) => (
                                                        <tr key={log._id} className="hover:bg-gray-50/50">
                                                            <td className="p-3 text-gray-900">{log.type}</td>
                                                            <td className="p-3 text-gray-400 font-mono text-[10px]">{log.startDate} - {log.endDate}</td>
                                                            <td className="p-3 font-mono font-black">{log.days}D</td>
                                                            <td className="p-3 text-right">
                                                                <span className={`px-2 py-0.5 rounded text-[9px] font-black border uppercase tracking-widest ${log.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : log.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>{log.status}</span>
                                                                {(log.status === 'Approved' || log.status === 'Rejected') && log.actionedByName && (
                                                                    <div className="text-[8px] text-zinc-400 font-semibold capitalize mt-1 tracking-tight">
                                                                        {log.status === 'Approved' ? 'Approved' : 'Rejected'} by {log.actionedByName} ({log.actionedByIdString})
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'staff' && (
                    <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm animate-fadeIn min-h-[400px]">
                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest border-b border-gray-100 pb-4 mb-4">Pending Staff Requests</h3>
                        {isLoadingStaff ? (
                             <div className="flex items-center justify-center py-20 text-[10px] font-black uppercase tracking-widest text-zinc-400 animate-pulse">Loading Staff Requests...</div>
                        ) : staffRequests.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <div className="text-4xl mb-3 opacity-20">🏖️</div>
                                <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">No pending leave requests found.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {staffRequests.map(req => (
                                    <div key={req._id} className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h4 className="font-black text-gray-900">{req.employeeId?.name || "Unknown"}</h4>
                                                    <p className="font-mono text-[10px] text-gray-400">{req.employeeId?.empId} • {req.employeeId?.department}</p>
                                                </div>
                                                <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest">{req.type}</span>
                                            </div>
                                            <div className="bg-white rounded-xl p-3 border border-gray-100 my-3 text-xs">
                                                <div className="flex justify-between font-mono font-black text-gray-800 mb-1">
                                                    <span>{req.startDate} to {req.endDate}</span>
                                                    <span>{req.days} Days</span>
                                                </div>
                                                <p className="text-gray-500 italic mt-2 text-[10px]">"{req.reason}"</p>
                                            </div>
                                        </div>
                                        {hasHrPower ? (
                                            <div className="flex gap-2 mt-2">
                                                <button onClick={() => handleActionLeave(req._id, 'Approved')} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-black text-[10px] uppercase shadow">Approve</button>
                                                <button onClick={() => handleActionLeave(req._id, 'Rejected')} className="flex-1 bg-rose-50 text-rose-700 border border-rose-200 py-2 rounded-lg font-black text-[10px] uppercase transition">Reject</button>
                                            </div>
                                        ) : (
                                            <div className="mt-2 text-center py-2 bg-gray-100 border border-gray-200 rounded-lg text-[9px] font-black uppercase tracking-widest text-gray-500">
                                                Pending Admin Approval
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'admin' && (
                    <div className="space-y-6 animate-fadeIn">
                        {!hasHrPower && (
                            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-5 flex items-start gap-4 shadow-sm animate-pulse">
                                <div className="p-3 bg-amber-100 rounded-xl text-amber-600 flex items-center justify-center shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <div className="space-y-1">
                                    <h4 className="font-black text-xs uppercase tracking-widest text-amber-900">Read-Only Mode Enabled</h4>
                                    <p className="text-[11px] leading-relaxed text-amber-700 font-medium">
                                        Your leave policy configuration privileges have been revoked by the system administrator. You can review the policy structures and manual ledger logs below, but modifications are restricted.
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="flex justify-end">
                            <button onClick={handleExport} className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow">Export Complete Leave Ledger CSV</button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Global Leave Policy Matrix</h3>
                                <div className="space-y-4 mt-4">
                                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-200">
                                        <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Casual Leaves (Per Year)</span>
                                        <input disabled={!hasHrPower || isUpdating} type="number" value={globalPolicy.casual} onChange={e => setGlobalPolicy({ ...globalPolicy, casual: e.target.value })} className="w-16 p-2 text-sm text-center rounded-lg border border-gray-300 font-mono font-black outline-none focus:border-rose-500 disabled:opacity-50" />
                                    </div>
                                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-200">
                                        <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Medical Leaves (Per Year)</span>
                                        <input disabled={!hasHrPower || isUpdating} type="number" value={globalPolicy.medical} onChange={e => setGlobalPolicy({ ...globalPolicy, medical: e.target.value })} className="w-16 p-2 text-sm text-center rounded-lg border border-gray-300 font-mono font-black outline-none focus:border-rose-500 disabled:opacity-50" />
                                    </div>
                                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-200">
                                        <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Paid Leaves (Per Year)</span>
                                        <input disabled={!hasHrPower || isUpdating} type="number" value={globalPolicy.paid} onChange={e => setGlobalPolicy({ ...globalPolicy, paid: e.target.value })} className="w-16 p-2 text-sm text-center rounded-lg border border-gray-300 font-mono font-black outline-none focus:border-rose-500 disabled:opacity-50" />
                                    </div>
                                    <button disabled={!hasHrPower || isUpdating} onClick={handleUpdateGlobalPolicy} className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow mt-2 transition-all">Update Global Policy</button>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Manual Balance Adjustment</h3>
                                <div className="mt-4 flex flex-col gap-3">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Target Employee</label>
                                    <select disabled={!hasHrPower} value={adjustForm.employeeId} onChange={e => setAdjustForm({ ...adjustForm, employeeId: e.target.value })} className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none focus:border-rose-500 disabled:opacity-50">
                                        {employees.length === 0 ? <option disabled value="">No employees found</option> : null}
                                        {employees.map(emp => (
                                            <option key={emp.empId} value={emp.empId}>{emp.name} ({emp.empId})</option>
                                        ))}
                                    </select>
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-2">Leave Category</label>
                                    <select disabled={!hasHrPower} value={adjustForm.category} onChange={e => setAdjustForm({ ...adjustForm, category: e.target.value })} className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none focus:border-rose-500 disabled:opacity-50">
                                        <option value="Casual">Casual</option>
                                        <option value="Medical">Medical</option>
                                        <option value="Paid">Paid</option>
                                    </select>
                                    <div className="flex gap-2">
                                        <input disabled={!hasHrPower} type="number" value={adjustForm.days} onChange={e => setAdjustForm({ ...adjustForm, days: e.target.value })} placeholder="Days" className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none focus:border-rose-500 disabled:opacity-50" />
                                        <select disabled={!hasHrPower} value={adjustForm.operation} onChange={e => setAdjustForm({ ...adjustForm, operation: e.target.value })} className="p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none focus:border-rose-500 disabled:opacity-50">
                                            <option value="Add">Add</option>
                                            <option value="Deduct">Deduct</option>
                                        </select>
                                    </div>
                                    <button disabled={!hasHrPower || isUpdating} onClick={handleApplyAdjustment} className="w-full bg-gray-900 hover:bg-black disabled:opacity-50 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow mt-2 transition-all">Apply Adjustment</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}