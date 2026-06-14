import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, SectionHeader, MiniBarChart, formatRelativeTime, ACTIVITY_CONFIG } from './SharedComponents';

const DepartmentTab = ({ employeeStatus, employees, dashData }) => {
    const [departmentFilter, setDepartmentFilter] = useState('All');
    const [analytics, setAnalytics] = useState([]);
    const [loadingAnalytics, setLoadingAnalytics] = useState(true);

    const [showEmpModal, setShowEmpModal] = useState(false);
    const [showDeptModal, setShowDeptModal] = useState(false);
    const [showAttModal, setShowAttModal] = useState(false);
    const [dailyLog, setDailyLog] = useState([]);
    const [loadingLog, setLoadingLog] = useState(false);

    const token = localStorage.getItem('authToken');

    useEffect(() => {
        async function fetchAnalytics() {
            try {
                const res = await fetch('/api/departments/analytics', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setAnalytics(data);
                }
            } catch (err) {
                console.error("Failed to fetch dept analytics", err);
            } finally {
                setLoadingAnalytics(false);
            }
        };
        fetchAnalytics();
    }, [token]);

    const openAttModal = async () => {
        setShowAttModal(true);
        setLoadingLog(true);
        try {
            const res = await fetch('/api/attendance/daily-log', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) setDailyLog(await res.json());
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingLog(false);
        }
    };

    const attendance = dashData?.attendance || { present: 0, absent: 0, late: 0 };
    const trends = dashData?.trends || { joined: 0, exited: 0 };

    const rawEmployees = employees;

    const filteredEmployees = departmentFilter === 'All'
        ? rawEmployees
        : rawEmployees.filter(emp => emp.department === departmentFilter);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div onClick={() => setShowEmpModal(true)} className="cursor-pointer transition-transform hover:-translate-y-1">
                    <Card className="flex flex-col justify-center h-full">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Total Employees</h3>
                        <p className="text-3xl font-black text-slate-900 mt-2">{employeeStatus.total}</p>
                    </Card>
                </div>
                <div onClick={() => setShowDeptModal(true)} className="cursor-pointer transition-transform hover:-translate-y-1">
                    <Card className="flex flex-col justify-center h-full">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Total Departments</h3>
                        <p className="text-3xl font-black text-slate-900 mt-2">{employeeStatus.byDepartment.length}</p>
                    </Card>
                </div>
                <div onClick={openAttModal} className="cursor-pointer transition-transform hover:-translate-y-1">
                    <Card className="flex flex-col justify-center space-y-3 h-full">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Attendance Today</h3>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-md">
                                <span>Present</span> <span>{attendance.present}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1.5 rounded-md">
                                <span>Absent / Late</span> <span>{attendance.absent} / {attendance.late}</span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <Card className="flex flex-col">
                    <SectionHeader title="Monthly Joining / Exit Trends" subtitle="Net talent flow for the current quarter." />
                    <div className="flex-1 flex flex-col sm:flex-row justify-center gap-4 mt-4">
                        <div className="flex-1 rounded-2xl bg-emerald-50 border border-emerald-100 p-6 relative overflow-hidden transition-transform hover:-translate-y-1">
                            <div className="relative z-10 flex justify-between items-center">
                                <div>
                                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest">Joined</p>
                                    <p className="text-4xl font-black text-emerald-600 mt-1">+{trends.joined}</p>
                                </div>
                                <div className="h-16 w-16 bg-emerald-200 rounded-full flex items-center justify-center opacity-40">
                                    <span className="text-2xl" role="img" aria-hidden="true">📈</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 rounded-2xl bg-rose-50 border border-rose-100 p-6 relative overflow-hidden transition-transform hover:-translate-y-1">
                            <div className="relative z-10 flex justify-between items-center">
                                <div>
                                    <p className="text-xs font-bold text-rose-800 uppercase tracking-widest">Exited</p>
                                    <p className="text-4xl font-black text-rose-500 mt-1">-{trends.exited}</p>
                                </div>
                                <div className="h-16 w-16 bg-rose-200 rounded-full flex items-center justify-center opacity-40">
                                    <span className="text-2xl" role="img" aria-hidden="true">💼</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {/* DEEP ANALYTICS SECTION */}
            <Card>
                <SectionHeader title="Deep Department Analytics" subtitle="Headcount, diversity, attrition, and cost analysis" />
                {loadingAnalytics ? (
                    <div className="h-64 flex items-center justify-center text-slate-400">Loading analytics...</div>
                ) : analytics.length > 0 ? (
                    <div className="mt-6 space-y-8">
                        <MiniBarChart data={analytics} />

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-y border-slate-200">
                                    <tr>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Department</th>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Headcount</th>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Active / Inactive</th>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Diversity (M/F)</th>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Avg Salary</th>
                                        <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-400">Attrition</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {analytics.map((row, i) => (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 font-bold text-slate-800">{row.departmentName || 'Unassigned'}</td>
                                            <td className="px-4 py-3 text-slate-600 font-semibold">{row.headcount}</td>
                                            <td className="px-4 py-3 text-slate-600">
                                                <span className="text-emerald-600 font-bold">{row.active}</span> / <span className="text-rose-500 font-bold">{row.inactive}</span>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600">
                                                <div className="w-full h-2 bg-pink-200 rounded-full overflow-hidden flex">
                                                    <div className="h-full bg-rose-500" style={{ width: `${row.diversity.malePct}%` }} title={`Male: ${row.diversity.malePct.toFixed(1)}%`}></div>
                                                    <div className="h-full bg-pink-500" style={{ width: `${row.diversity.femalePct}%` }} title={`Female: ${row.diversity.femalePct.toFixed(1)}%`}></div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 font-mono">₹{Math.round(row.avgSalary || 0).toLocaleString()}</td>
                                            <td className="px-4 py-3 font-bold text-rose-500">{row.attritionRate.toFixed(1)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="h-64 flex items-center justify-center text-slate-400">No analytics data available</div>
                )}
            </Card>

            {/* MODALS */}

            {showEmpModal && (
                <div className="fixed inset-0 z-100 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <SectionHeader title="Employee Directory" subtitle="Filterable list of all personnel" />
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Filter By:</label>
                                    <select
                                        value={departmentFilter}
                                        onChange={(e) => setDepartmentFilter(e.target.value)}
                                        className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-lg focus:ring-rose-500 focus:border-rose-500 block px-3 py-2 outline-none shadow-sm cursor-pointer"
                                    >
                                        <option value="All">All Departments</option>
                                        {employeeStatus.byDepartment.map(d => (
                                            <option key={d.name} value={d.name}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <button onClick={() => setShowEmpModal(false)} className="text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 w-8 h-8 rounded-full flex items-center justify-center font-bold">✕</button>
                            </div>
                        </div>
                        <div className="overflow-y-auto p-0">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Employee Name</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Role</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Department</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                    {filteredEmployees.length > 0 ? (
                                        filteredEmployees.map((emp) => (
                                            <tr key={emp._id} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">
                                                            {emp.name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-slate-900">{emp.name}</p>
                                                            <p className="text-xs text-slate-400 font-medium">{emp.email || 'N/A'}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 font-semibold text-slate-600">{emp.role || 'Staff'}</td>
                                                <td className="px-6 py-4">
                                                    <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-md text-xs font-bold border border-slate-200 shadow-sm">
                                                        {emp.department}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border shadow-sm ${emp.status === 'Active'
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                                        }`}>
                                                        {emp.status || 'Active'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-10 text-center text-sm font-semibold text-slate-400">
                                                No employees found for the selected department.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {showDeptModal && (
                <div className="fixed inset-0 z-100 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-3xl">
                            <SectionHeader title="Department-wise Headcount" />
                            <button onClick={() => setShowDeptModal(false)} className="text-slate-400 hover:text-slate-600 bg-white border shadow-sm w-8 h-8 rounded-full flex items-center justify-center font-bold">✕</button>
                        </div>
                        <div className="p-6 max-h-[70vh] overflow-y-auto">
                            <div className="space-y-6">
                                {employeeStatus.byDepartment.map((dept, idx) => {
                                    const share = Math.round((dept.count / Math.max(1, dept.capacity)) * 100);
                                    return (
                                        <div key={idx} className="group">
                                            <div className="flex justify-between text-sm font-bold text-slate-700 mb-2 uppercase tracking-tight">
                                                <span>{dept.name}</span>
                                                <span>{dept.count} / {dept.capacity} Staff ({share}%)</span>
                                            </div>
                                            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${dept.color || 'bg-rose-500'} group-hover:opacity-80 transition-opacity`}
                                                    style={{ width: `${share}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showAttModal && (
                <div className="fixed inset-0 z-100 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-3xl">
                            <SectionHeader title="Today's Attendance Overview" subtitle="Daily log for all staff members" />
                            <button onClick={() => setShowAttModal(false)} className="text-slate-400 hover:text-slate-600 bg-white border shadow-sm w-8 h-8 rounded-full flex items-center justify-center font-bold">✕</button>
                        </div>
                        <div className="overflow-y-auto p-0">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Employee Name</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Department</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Check In</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                    {loadingLog ? (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-10 text-center text-sm font-semibold text-slate-400">
                                                Loading attendance records...
                                            </td>
                                        </tr>
                                    ) : dailyLog.length > 0 ? (
                                        dailyLog.map((log, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <p className="font-bold text-slate-900">{log.name || 'Unknown'}</p>
                                                    <p className="text-xs text-slate-400 font-medium">{log.empId}</p>
                                                </td>
                                                <td className="px-6 py-4 font-semibold text-slate-600">{log.department || 'General'}</td>
                                                <td className="px-6 py-4 font-mono text-slate-600">{log.checkIn || '--:--'}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border shadow-sm ${log.status === 'Present' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : log.status === 'Late' ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                            : log.status === 'Early Leave' ? 'bg-sky-50 text-sky-700 border-sky-200'
                                                                : 'bg-rose-50 text-rose-700 border-rose-200'
                                                        }`}>
                                                        {log.status || 'Unknown'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-10 text-center text-sm font-semibold text-slate-400">
                                                No attendance records found for today.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DepartmentTab;
