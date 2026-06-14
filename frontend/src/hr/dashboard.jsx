import { useState, useEffect, useCallback } from 'react';
import HRSidebar from '../components/HRSidebar';
import NotificationBell from '../components/NotificationBell';

import { usePersistentTab } from '../hooks/usePersistentTab';

export default function HRDashboard() {
    const [employees, setEmployees] = useState([]);
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [vacancies, setVacancies] = useState([]);
    const [hrAttendance, setHrAttendance] = useState(null);
    const [isHrPowerEnabled, setIsHrPowerEnabled] = useState(true);
    const [hrMetrics, setHrMetrics] = useState(null);
    const [departments, setDepartments] = useState([]);
    const [selectedDeptFilter, setSelectedDeptFilter] = useState('');

    const [viewTab, setViewTab] = usePersistentTab('hrDashboardTab', 'overview', ['overview', 'employees', 'leaves', 'attendance']);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const token = localStorage.getItem('authToken');
    const API_BASE_URL = '/api';

    // 1. ASYNCHRONOUS DATA FETCH CHANNELS
    const fetchDashboardData = useCallback(async () => {
        setIsLoading(true);
        setError('');

        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        try {
            const [empRes, vacanciesRes, attRes, leaveRes, metricsRes, deptRes] = await Promise.all([
                fetch(`${API_BASE_URL}/employees`, { method: 'GET', headers }),
                fetch(`${API_BASE_URL}/vacancies`, { method: 'GET', headers }),
                fetch(`${API_BASE_URL}/attendance/hr-profile`, { method: 'GET', headers }),
                fetch(`${API_BASE_URL}/leaves/pending`, { method: 'GET', headers }),
                fetch(`${API_BASE_URL}/dashboard/hr-metrics`, { method: 'GET', headers }),
                fetch(`${API_BASE_URL}/departments`, { method: 'GET', headers })
            ]);

            if (!empRes.ok || !vacanciesRes.ok || !attRes.ok || !leaveRes.ok || !metricsRes.ok || !deptRes.ok) {
                throw new Error('Database server sync failure: One or more data tables are unresponsive.');
            }

            const [empData, vacData, attData, leaveData, metricsData, deptData] = await Promise.all([
                empRes.json(), vacanciesRes.json(), attRes.json(), leaveRes.json(), metricsRes.json(), deptRes.json()
            ]);

            setEmployees(empData || []);
            setVacancies(vacData || []);
            setHrAttendance(attData || null);
            setLeaveRequests(leaveData.leaves || []);
            setIsHrPowerEnabled(leaveData.isHrLeavePowerEnabled !== false);
            setHrMetrics(metricsData);
            setDepartments(deptData || []);
        } catch (err) {
            console.error("Database Core Connectivity Fault Exception:", err);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (token) {
            fetchDashboardData();
        } else {
            setError('Authentication secure session token missing.');
        }
    }, [fetchDashboardData, token]);

    // MATRIX AGGREGATIONS
    const hrsCount = employees.filter(emp => emp.role === 'hr' || emp.department?.toLowerCase().includes('hr') || emp.department?.toLowerCase().includes('resource')).length;
    const devsCount = employees.filter(emp => emp.department?.toLowerCase().includes('engineer') || emp.department?.toLowerCase().includes('dev')).length;
    const designCount = employees.filter(emp => emp.department?.toLowerCase().includes('design') || emp.department?.toLowerCase().includes('ux') || emp.department?.toLowerCase().includes('ui')).length;
    const otherCount = Math.max(0, employees.length - (hrsCount + devsCount + designCount));

    const totalOpenVacancies = vacancies.reduce((acc, v) => acc + (v.target - v.filled > 0 ? v.target - v.filled : 0), 0);

    async function handleLeaveAction(id, action) {
        setError('');
        try {
            const res = await fetch(`${API_BASE_URL}/leaves/${id}/action`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ action })
            });
            if (!res.ok) throw new Error(`Failed to modify leave state workflow.`);
            alert(`Leave tracking block modified successfully.`);
            fetchDashboardData();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <>
        {isLoading && (
            <div style={{
                position: 'fixed', inset: 0, zIndex: 9999,
                background: 'linear-gradient(135deg, #0f172a 0%, #042f2e 50%, #0f172a 100%)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: '24px'
            }}>
                <div style={{ position: 'relative', width: '72px', height: '72px' }}>
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        border: '3px solid rgba(16,185,129,0.15)',
                        borderTopColor: '#10b981',
                        animation: 'hr-spin 0.9s linear infinite'
                    }} />
                    <div style={{
                        position: 'absolute', inset: '10px', borderRadius: '50%',
                        border: '3px solid rgba(52,211,153,0.15)',
                        borderTopColor: '#34d399',
                        animation: 'hr-spin 1.4s linear infinite reverse'
                    }} />
                    <div style={{
                        position: 'absolute', inset: '22px', borderRadius: '50%',
                        background: 'radial-gradient(circle, #10b981 0%, #059669 100%)',
                        boxShadow: '0 0 20px rgba(16,185,129,0.6)'
                    }} />
                </div>
                <div style={{ textAlign: 'center' }}>
                    <p style={{ color: '#e2e8f0', fontWeight: 800, fontSize: '16px', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>HR Management</p>
                    <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 500, marginTop: '6px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Synchronizing workforce data...</p>
                </div>
                <style>{`@keyframes hr-spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        )}
        <div className="min-h-screen flex bg-[#f8fafc] font-sans">
            <HRSidebar activeModule={viewTab === 'employees' ? 'ledger' : 'dashboard'} />

            {/* Injects the vibration keyframe rules safely for the alert icon wrapper */}
            <style>{`
                @keyframes vibrate {
                    0% { transform: rotate(0deg); }
                    10% { transform: rotate(15deg); }
                    20% { transform: rotate(-15deg); }
                    30% { transform: rotate(10deg); }
                    40% { transform: rotate(-10deg); }
                    50% { transform: rotate(5deg); }
                    60% { transform: rotate(-5deg); }
                    70% { transform: rotate(0deg); }
                    100% { transform: rotate(0deg); }
                }
                .animate-vibrate {
                    animation: vibrate 0.6s cubic-bezier(.36,.07,.19,.97) infinite;
                }
            `}</style>

            <main className="flex-1 p-6 md:p-10 overflow-y-auto space-y-8 md:ml-64">

                {/* HEADER CONTROL LAYER */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">HR Management Deck</h1>
                        <p className="text-sm text-gray-500 mt-1">Audit organizational headcounts, vacancy limits, and track verified personal payout metrics</p>
                    </div>

                    <div className="flex items-center space-x-6 self-end sm:self-auto">
                        {/* Tab Switcher Elements */}
                        <div className="flex bg-white p-1 rounded-xl border border-[#e2e8f0] shadow-sm text-xs font-semibold">
                            <button onClick={() => setViewTab('overview')} className={`px-4 py-2 rounded-lg transition-all ${viewTab === 'overview' ? 'bg-[#161e2e] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1e293b]'}`}>Overview</button>
                            <button onClick={() => setViewTab('employees')} className={`px-4 py-2 rounded-lg transition-all ${viewTab === 'employees' ? 'bg-[#161e2e] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1e293b]'}`}>Employees</button>
                            <button onClick={() => setViewTab('attendance')} className={`px-4 py-2 rounded-lg transition-all ${viewTab === 'attendance' ? 'bg-[#161e2e] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1e293b]'}`}>HR Audit Logs</button>
                            <button onClick={() => setViewTab('leaves')} className={`px-4 py-2 rounded-lg transition-all ${viewTab === 'leaves' ? 'bg-[#161e2e] text-white shadow-sm' : 'text-[#64748b] hover:text-[#1e293b]'}`}>Leaves ({leaveRequests.length})</button>
                        </div>

                        <NotificationBell />
                    </div>
                </div>

                {error && (
                    <div className="p-4 text-xs font-bold bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl uppercase tracking-wider">
                        ⚠️ Data Matrix Alert: {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="p-12 text-center text-xs font-semibold text-[#94a3b8] uppercase tracking-widest animate-pulse">
                        Synchronizing dynamic cloud connection grids...
                    </div>
                ) : (
                    <>
                        {/* VIEW A: OVERVIEW CORE METRICS SUMMARY */}
                        {viewTab === 'overview' && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Core Real-time Metrics</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {[
                                            { 
                                                label: "Today's Attendance", 
                                                value: hrMetrics ? `${hrMetrics.attendance.present} Present / ${hrMetrics.attendance.absent} Absent` : 'Loading...', 
                                                context: hrMetrics?.attendance.late > 0 ? `${hrMetrics.attendance.late} Late Arrivals` : 'All on time',
                                                color: 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                            },
                                            { 
                                                label: 'Pending Leaves', 
                                                value: hrMetrics ? hrMetrics.pendingLeaves : '0', 
                                                context: 'Awaiting Action',
                                                color: 'border-amber-200 bg-amber-50 text-amber-900'
                                            },
                                            { 
                                                label: 'Open Vacancies', 
                                                value: hrMetrics ? hrMetrics.openPositions : '0', 
                                                context: 'Active Jobs',
                                                color: 'border-rose-200 bg-rose-50 text-rose-900'
                                            },
                                            { 
                                                label: 'Interviews Today', 
                                                value: hrMetrics ? hrMetrics.interviewsToday : '0', 
                                                context: 'Scheduled Meetings',
                                                color: 'border-rose-200 bg-rose-50 text-rose-900'
                                            },
                                            { 
                                                label: 'New Joiners (Month)', 
                                                value: hrMetrics ? hrMetrics.newJoiners : '0', 
                                                context: 'Recently Onboarded',
                                                color: 'border-purple-200 bg-purple-50 text-purple-900'
                                            },
                                            { 
                                                label: 'On Probation', 
                                                value: hrMetrics ? hrMetrics.onProbation : '0', 
                                                context: 'Active Employees',
                                                color: 'border-rose-200 bg-rose-50 text-rose-900'
                                            },
                                            { 
                                                label: 'Appraisal Cycles', 
                                                value: hrMetrics ? hrMetrics.activeAppraisals : '0', 
                                                context: 'Active / Planned',
                                                color: 'border-pink-200 bg-pink-50 text-pink-900'
                                            },
                                            { 
                                                label: 'Training Rate', 
                                                value: hrMetrics ? `${hrMetrics.trainingRate}%` : '0%', 
                                                context: 'Completion Rate',
                                                color: 'border-rose-200 bg-rose-50 text-rose-900'
                                            }
                                        ].map((card, idx) => (
                                            <div key={idx} className={`p-5 rounded-2xl border ${card.color} shadow-sm flex flex-col justify-between`}>
                                                <div>
                                                    <span className="block text-[10px] font-black uppercase tracking-widest mb-1 opacity-70">{card.label}</span>
                                                    <span className="text-xl font-black block tracking-tight">{card.value}</span>
                                                </div>
                                                <span className="block text-[9px] font-bold mt-2 uppercase opacity-60">{card.context}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-white p-6 rounded-[24px] border border-gray-200 shadow-sm">
                                    <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-4">Quick Action Menu</h3>
                                    <div className="flex flex-wrap gap-4 items-center">
                                        <button onClick={() => setViewTab('leaves')} className="px-6 py-3 bg-white border border-gray-200 text-gray-700 text-xs font-bold uppercase rounded-xl shadow-sm hover:border-rose-300 hover:text-rose-600 hover:shadow-md transition-all">
                                            📋 Review Leaves
                                        </button>
                                        <button onClick={() => window.location.href='/hr/recruitment'} className="px-6 py-3 bg-white border border-gray-200 text-gray-700 text-xs font-bold uppercase rounded-xl shadow-sm hover:border-rose-300 hover:text-rose-600 hover:shadow-md transition-all">
                                            🚀 Post a Job
                                        </button>
                                        <button onClick={() => setViewTab('employees')} className="px-6 py-3 bg-white border border-gray-200 text-gray-700 text-xs font-bold uppercase rounded-xl shadow-sm hover:border-rose-300 hover:text-rose-600 hover:shadow-md transition-all">
                                            👥 Employee Directory
                                        </button>
                                        <div className="flex items-center space-x-2 border-l border-gray-200 pl-4 ml-2">
                                            <span className="text-xs font-bold text-gray-500 uppercase">Filter Dept:</span>
                                            <select 
                                                value={selectedDeptFilter}
                                                onChange={(e) => {
                                                    setSelectedDeptFilter(e.target.value);
                                                    setViewTab('employees');
                                                }}
                                                className="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-bold rounded-xl px-3 py-2 outline-none hover:border-rose-300 transition-all cursor-pointer"
                                            >
                                                <option value="">All Departments</option>
                                                {departments.map(dept => (
                                                    <option key={dept._id} value={dept.name}>{dept.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW B: COMPLIANCE ROSTER LEDGER */}
                        {viewTab === 'employees' && (
                            <div className="space-y-4">
                                {selectedDeptFilter && (
                                    <div className="flex items-center justify-between bg-rose-50 border border-rose-100 px-6 py-3 rounded-2xl">
                                        <span className="text-xs font-bold text-rose-800">Showing roster for: <span className="font-black uppercase">{selectedDeptFilter}</span></span>
                                        <button onClick={() => setSelectedDeptFilter('')} className="text-xs font-black text-rose-600 hover:underline">Clear Filter</button>
                                    </div>
                                )}
                                <div className="bg-white rounded-[24px] border border-[#e2e8f0] shadow-sm overflow-hidden">
                                    <table className="w-full text-left text-xs tracking-tight">
                                        <thead>
                                            <tr className="border-b border-[#e2e8f0] text-[#64748b] font-semibold bg-slate-50"><th className="p-4">Staff ID</th><th className="p-4">Name</th><th className="p-4">System Role</th><th className="p-4">Department Division</th><th className="p-4">Email Contact</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#f1f5f9] font-medium text-[#1e293b]">
                                            {(selectedDeptFilter ? employees.filter(e => e.department === selectedDeptFilter) : employees).map(emp => (
                                                <tr key={emp.empId || emp._id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="p-4 font-mono">{emp.empId}</td>
                                                    <td className="p-4 font-bold text-gray-900">{emp.name}</td>
                                                    <td className="p-4"><span className="px-2.5 py-1 text-[10px] font-semibold rounded-lg bg-rose-50 text-rose-700 border border-rose-100 uppercase tracking-wider">{emp.role}</span></td>
                                                    <td className="p-4 text-[#64748b]">{emp.department}</td>
                                                    <td className="p-4 text-[#94a3b8] lowercase font-normal">{emp.email}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* VIEW C: SECURE APPLICATION REQUEST AUTHORIZATIONS */}
                        {viewTab === 'leaves' && (
                            <div className="space-y-6">
                                {!isHrPowerEnabled && (
                                    <div className="p-4 bg-rose-50 border border border-rose-200 text-rose-700 text-xs font-bold rounded-xl uppercase tracking-wide shadow-sm">
                                        🚫 Overruled: Leave status modifications are frozen by the root admin.
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {leaveRequests.map(req => (
                                        <div key={req.id || req._id} className="bg-white p-6 rounded-[24px] border border-[#e2e8f0] shadow-sm flex flex-col justify-between space-y-4">
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h4 className="text-base font-bold text-[#1e293b] tracking-tight">{req.name}</h4>
                                                        <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-100 rounded-md">{req.type}</span>
                                                    </div>
                                                    <span className="font-mono text-xs font-bold text-[#94a3b8]">{req.days} Days Requested</span>
                                                </div>
                                                <div className="p-3.5 bg-slate-50 rounded-xl border border-[#e2e8f0] text-xs font-normal text-[#64748b]"><div className="text-[10px] uppercase font-bold text-[#94a3b8] tracking-wider mb-1">Reason Statement</div>"{req.reason}"</div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-3 pt-2">
                                                <button type="button" disabled={!isHrPowerEnabled} onClick={() => handleLeaveAction(req.id || req._id, 'Reject')} className="py-2.5 rounded-xl text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all">Decline</button>
                                                <button type="button" disabled={!isHrPowerEnabled} onClick={() => handleLeaveAction(req.id || req._id, 'Approve')} className="py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed transition-all shadow-md shadow-rose-100">Approve Leave</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* VIEW D: HR ATTENDANCE AUDIT */}
                        {viewTab === 'attendance' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="bg-white border border-gray-200 p-6 rounded-3xl shadow-sm">
                                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Pending Regularizations</h3>
                                        <p className="text-3xl font-black mt-2 text-rose-600">{hrAttendance?.pendingRegularizations || 0}</p>
                                    </div>
                                    <div className="bg-white border border-gray-200 p-6 rounded-3xl shadow-sm">
                                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Recent Absences</h3>
                                        <p className="text-3xl font-black mt-2 text-rose-600">{hrAttendance?.recentAbsences || 0}</p>
                                    </div>
                                    <div className="bg-white border border-gray-200 p-6 rounded-3xl shadow-sm">
                                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Monthly Overtime (Hrs)</h3>
                                        <p className="text-3xl font-black mt-2 text-emerald-600">{hrAttendance?.monthlyOvertime || 0}</p>
                                    </div>
                                </div>

                                {/* Dynamic Attendance Audit Log Table */}
                                <div className="bg-white rounded-[24px] border border-gray-200 shadow-sm overflow-hidden">
                                    <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-black text-gray-900 uppercase tracking-tight">Attendance Audit Telemetry</h3>
                                            <p className="text-xs text-gray-500 mt-0.5">Real-time trace logs containing location tracking coordinates and validation keys</p>
                                        </div>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs tracking-tight">
                                            <thead>
                                                <tr className="border-b border-gray-200 text-gray-500 font-semibold bg-gray-50">
                                                    <th className="p-4">Employee</th>
                                                    <th className="p-4">Date</th>
                                                    <th className="p-4">Status</th>
                                                    <th className="p-4">Check-In</th>
                                                    <th className="p-4">Check-Out</th>
                                                    <th className="p-4">Hours</th>
                                                    <th className="p-4">GPS Maps Link</th>
                                                    <th className="p-4">Punch Snapshot</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 font-medium text-gray-800">
                                                {hrAttendance?.auditLogs && hrAttendance.auditLogs.length > 0 ? (
                                                    hrAttendance.auditLogs.map((log) => {
                                                        const emp = log.employeeId || {};
                                                        return (
                                                            <tr key={log._id} className="hover:bg-slate-50/50 transition-colors">
                                                                <td className="p-4">
                                                                    <div>
                                                                        <span className="font-bold text-gray-900 block">{emp.name || 'Unknown'}</span>
                                                                        <span className="text-[10px] text-gray-400 font-bold uppercase">{emp.department || 'N/A'} · {emp.role || 'Staff'}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="p-4 font-mono text-gray-600">{log.date}</td>
                                                                <td className="p-4">
                                                                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider ${
                                                                        log.status === 'Present' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                                                        log.status === 'Late' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                                                        'bg-rose-50 text-rose-700 border border-rose-100'
                                                                    }`}>
                                                                        {log.status}
                                                                    </span>
                                                                </td>
                                                                <td className="p-4">
                                                                    <div>
                                                                        <span className="font-bold text-gray-900 block">{log.checkIn || '--:--'}</span>
                                                                        <span className="text-[9px] text-rose-600 font-black uppercase tracking-wider">{log.checkInMethod || 'N/A'}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="p-4">
                                                                    <div>
                                                                        <span className="font-bold text-gray-900 block">{log.checkOut || '--:--'}</span>
                                                                        <span className="text-[9px] text-rose-600 font-black uppercase tracking-wider">{log.checkOutMethod || 'N/A'}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="p-4 font-mono font-bold text-gray-900">{log.hoursWorked?.toFixed(1) || '0.0'} hrs</td>
                                                                <td className="p-4">
                                                                    {log.checkInCoordinates ? (
                                                                        <a 
                                                                            href={`https://www.google.com/maps/search/?api=1&query=${log.checkInCoordinates}`} 
                                                                            target="_blank" 
                                                                            rel="noreferrer" 
                                                                            className="text-rose-600 hover:text-rose-800 hover:underline font-bold text-xs flex items-center gap-1"
                                                                        >
                                                                            📍 Check-In GPS
                                                                        </a>
                                                                    ) : (
                                                                        <span className="text-gray-400 italic">No coordinates</span>
                                                                    )}
                                                                </td>
                                                                <td className="p-4">
                                                                    {log.checkInImage ? (
                                                                        <a 
                                                                            href={log.checkInImage} 
                                                                            target="_blank" 
                                                                            rel="noreferrer"
                                                                            className="text-xs font-bold text-rose-600 hover:underline"
                                                                        >
                                                                            📷 View Photo
                                                                        </a>
                                                                    ) : (
                                                                        <span className="text-gray-400 italic">No image</span>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                ) : (
                                                    <tr>
                                                        <td colSpan="8" className="p-8 text-center text-gray-400 italic font-semibold">
                                                            No attendance audit logs logged for this cycle.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
        </>
    );
}