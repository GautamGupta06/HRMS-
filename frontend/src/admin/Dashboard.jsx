/* eslint-disable no-unused-vars */
import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import NotificationBell from '../components/NotificationBell';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { usePersistentTab } from '../hooks/usePersistentTab';

const parseJwt = (token) => {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch (e) {
        return null;
    }
};

import OverviewTab from './tabs/OverviewTab';
import DepartmentTab from './tabs/DepartmentTab';
import ReportTab from './tabs/ReportTab';
import DesignationsTab from './tabs/DesignationsTab';
import { Card, SectionHeader } from './tabs/SharedComponents';

export default function AdminDashboard() {
    const [tab, setTab] = usePersistentTab('adminDashboardTab', 'overview', ['overview', 'department', 'designations', 'report']);
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // A1: Activity feed
    const [activityFeed, setActivityFeed] = useState([]);
    const [activityLoading, setActivityLoading] = useState(true);

    // A2: Salary trend
    const [salaryTrend, setSalaryTrend] = useState([]);

    // A7: Dept head warning
    const [deptHeadWarning, setDeptHeadWarning] = useState({ count: 0, names: [] });

    // Dashboard overview data
    const [dashData, setDashData] = useState(null);

    useEffect(() => {
        async function fetchDashboardData() {
            setIsLoading(true);
            try {
                const token = localStorage.getItem('authToken');
                const [employeeRes, departmentRes, dashRes] = await Promise.all([
                    fetch('/api/employees', { headers: { Authorization: `Bearer ${token}` } }),
                    fetch('/api/departments', { headers: { Authorization: `Bearer ${token}` } }),
                    fetch('/api/reports/dashboard-overview', { headers: { Authorization: `Bearer ${token}` } })
                ]);

                if (!employeeRes.ok || !departmentRes.ok) throw new Error('Failed to load dashboard data.');

                const [employeeData, departmentData, dashboardOverviewData] = await Promise.all([
                    employeeRes.json(),
                    departmentRes.json(),
                    dashRes.ok ? dashRes.json() : null
                ]);

                setEmployees(employeeData);
                setDepartments(departmentData);

                // A7: Check for departments with no head
                const unheadedDepts = departmentData.filter(d => !d.head);
                setDeptHeadWarning({
                    count: unheadedDepts.length,
                    names: unheadedDepts.map(d => d.name)
                });

                setDashData(dashboardOverviewData);

            } catch (err) {
                console.error('Dashboard fetch error:', err);
            } finally {
                setIsLoading(false);
            }
        };

        // A1: Fetch activity feed
        async function fetchActivityFeed() {
            setActivityLoading(true);
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/dashboard/activity-feed', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setActivityFeed(data);
                }
            } catch (err) {
                console.error('Activity feed fetch error:', err);
            } finally {
                setActivityLoading(false);
            }
        };

        // A2: Fetch salary trend
        async function fetchSalaryTrend() {
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/dashboard/salary-trend', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setSalaryTrend(data);
                }
            } catch (err) {
                console.error('Salary trend fetch error:', err);
            }
        };

        fetchDashboardData();
        fetchActivityFeed();
        fetchSalaryTrend();
    }, []);

    // Derived Data Calculation
    const employeeStatus = useMemo(() => ({
        total: employees.length,
        active: employees.filter(emp => emp.status === 'Active').length,
        inactive: employees.filter(emp => emp.status !== 'Active').length,
        byDepartment: departments.map((dept) => ({
            name: dept.name,
            capacity: dept.capacity || 1,
            color: 'bg-rose-500',
            count: employees.filter(emp => emp.department === dept.name).length
        }))
    }), [employees, departments]);



    return (
        <>
        {isLoading && (
            <div style={{
                position: 'fixed', inset: 0, zIndex: 9999,
                background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: '24px'
            }}>
                <div style={{ position: 'relative', width: '72px', height: '72px' }}>
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        border: '3px solid rgba(99,102,241,0.15)',
                        borderTopColor: '#6366f1',
                        animation: 'admin-spin 0.9s linear infinite'
                    }} />
                    <div style={{
                        position: 'absolute', inset: '10px', borderRadius: '50%',
                        border: '3px solid rgba(139,92,246,0.15)',
                        borderTopColor: '#8b5cf6',
                        animation: 'admin-spin 1.4s linear infinite reverse'
                    }} />
                    <div style={{
                        position: 'absolute', inset: '22px', borderRadius: '50%',
                        background: 'radial-gradient(circle, #6366f1 0%, #4f46e5 100%)',
                        boxShadow: '0 0 20px rgba(99,102,241,0.6)'
                    }} />
                </div>
                <div style={{ textAlign: 'center' }}>
                    <p style={{ color: '#e2e8f0', fontWeight: 800, fontSize: '16px', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>Admin Dashboard</p>
                    <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 500, marginTop: '6px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Loading intelligence matrix...</p>
                </div>
                <style>{`@keyframes admin-spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        )}
        <div className="min-h-screen flex bg-[#f8fafc] font-sans text-slate-900 selection:bg-rose-100 selection:text-rose-900">
            {/* CSS for Ring Animation */}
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

            <ToastContainer position="top-right" autoClose={4000} theme="light" />
            <AdminSidebar activeModule="dashboard" />

            <main className="flex-1 px-4 py-8 md:px-10 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">

                    {/* --- HEADER & TABS --- */}
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200/80 pb-6">
                        <div>
                            <p className="text-xs font-black text-rose-600 uppercase tracking-[0.35em]">Command Center</p>
                            <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-900">Admin Dashboard</h1>
                            <p className="mt-2 text-sm text-slate-500 font-medium">Live telemetry across payroll, recruitment, and organizational structure.</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                            {/* Tabs Switcher */}
                            <div className="flex bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/60 shadow-inner text-sm font-bold overflow-x-auto">
                                <button
                                    onClick={() => setTab('overview')}
                                    className={`px-6 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap ${tab === 'overview' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Overview
                                </button>
                                <button
                                    onClick={() => setTab('department')}
                                    className={`px-6 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap ${tab === 'department' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Department
                                </button>
                                <button
                                    onClick={() => setTab('designations')}
                                    className={`px-6 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap ${tab === 'designations' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Designations
                                </button>
                                <button
                                    onClick={() => setTab('report')}
                                    className={`px-6 py-2.5 rounded-lg transition-all duration-200 whitespace-nowrap ${tab === 'report' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Reports
                                </button>
                            </div>

                            {/* Notifications Container */}
                            <NotificationBell />
                        </div>
                    </div>

                    {/* --- TAB CONTENT RENDERER --- */}
                    {isLoading ? (
                        <div className="p-20 flex flex-col items-center justify-center space-y-4">
                            <div className="h-8 w-8 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin"></div>
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                Loading intelligence matrix...
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-auto bg-slate-100/50 p-6 md:p-8 lg:p-10 relative">
                            {tab === 'overview' && <OverviewTab dashData={dashData} activityFeed={activityFeed} activityLoading={activityLoading} salaryTrend={salaryTrend} deptHeadWarning={deptHeadWarning} employees={employees} setTab={setTab} />}
                            {tab === 'department' && <DepartmentTab employeeStatus={employeeStatus} employees={employees} dashData={dashData} />}
                            {tab === 'designations' && <DesignationsTab employees={employees} />}
                            {tab === 'report' && <ReportTab employeeStatus={employeeStatus} employees={employees} />}
                        </div>
                    )}
                </div>
            </main>
        </div>
        </>
    );
}