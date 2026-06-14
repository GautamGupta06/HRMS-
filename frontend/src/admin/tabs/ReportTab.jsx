import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Card, SectionHeader, MiniBarChart, formatRelativeTime, ACTIVITY_CONFIG } from './SharedComponents';

const ReportTab = ({ employeeStatus, employees }) => {
    const [departments, setDepartments] = useState([]);
    const [headSelections, setHeadSelections] = useState({});
    const [assigningDept, setAssigningDept] = useState(null);
    const [selectedHead, setSelectedHead] = useState('');

    const token = localStorage.getItem('authToken');

    const fetchDepartments = useCallback(async () => {
        try {
            const res = await fetch('/api/departments', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                setDepartments(await res.json());
            }
        } catch (err) {
            console.error('Failed to fetch departments:', err);
        }
    }, [token]);

    useEffect(() => {
        let active = true;
        async function load() {
            if (active) {
                await fetchDepartments();
            }
        };
        load();
        return () => { active = false; };
    }, [fetchDepartments]);

    async function handleAssignHead(department = null, selectedHeadId = '') {
        const targetDepartment = department || departments.find((dept) => dept.name === assigningDept);
        const targetHeadId = selectedHeadId || (targetDepartment ? headSelections[targetDepartment._id] : selectedHead);

        if (!targetDepartment || !targetHeadId) return toast.error("Please select an employee");

        try {
            const res = await fetch('/api/departments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    id: targetDepartment._id,
                    name: targetDepartment.name,
                    head: targetHeadId
                })
            });
            if (!res.ok) throw new Error("Failed to assign department head");

            toast.success(`Department head assigned for ${targetDepartment.name}`);
            setAssigningDept(null);
            setSelectedHead('');
            setHeadSelections((prev) => {
                const copy = { ...prev };
                delete copy[targetDepartment._id];
                return copy;
            });
            fetchDepartments(); // Refresh list
        } catch (err) {
            toast.error(err.message);
        }
    };

    const unassignedDepartments = departments.filter((dept) => !dept.head);
    const headCandidates = employees.filter((emp) => {
        const level = (emp.positionLevel || '').toLowerCase();
        return emp.status === 'Active' && ['head', 'team leader', 'hr'].includes(level);
    });

    // Use backend departments if available, otherwise fallback to frontend aggregation
    const displayDepts = employeeStatus.byDepartment.map(ed => {
        const backendDept = departments.find(d => d.name.toLowerCase() === ed.name.toLowerCase());
        return {
            ...ed,
            head: backendDept?.head?.name || 'Unassigned'
        };
    });

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <SectionHeader title="Department-wise Reports" subtitle="Aggregate metric overview" />
                    <div className="mt-4 space-y-3">
                        {displayDepts.map((dept, index) => (
                            <div key={index} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100 transition hover:bg-slate-100">
                                <div className="flex items-center gap-3">
                                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-black shadow-sm ${dept.color || 'bg-slate-800'}`}>
                                        {dept.name.charAt(0)}
                                    </div>
                                    <span className="text-sm font-bold text-slate-700">{dept.name}</span>
                                </div>
                                <div className="flex gap-4 text-xs font-semibold text-slate-500">
                                    <div className="text-right">
                                        <p className="text-[9px] uppercase tracking-wider text-slate-400">Headcount</p>
                                        <p className="text-slate-800">{dept.count}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[9px] uppercase tracking-wider text-slate-400">Avg Rating</p>
                                        <p className="text-emerald-600">{(4.0 + (dept.name.charCodeAt(0) % 10) / 10).toFixed(1)}/5.0</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card>
                    <SectionHeader title="Department Head Assignment" subtitle="Manage division leadership" />

                    {unassignedDepartments.length > 0 && (
                        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                <div>
                                    <h3 className="text-sm font-black text-slate-900">Unassigned Department Heads</h3>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-1">Fill gaps before they impact reporting lines.</p>
                                </div>
                                <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] bg-amber-100 text-amber-700">
                                    {unassignedDepartments.length} pending
                                </span>
                            </div>

                            <div className="grid gap-4 xl:grid-cols-2">
                                {unassignedDepartments.map((dept) => (
                                    <div key={dept._id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">{dept.code}</p>
                                                <h3 className="mt-2 text-xl font-black text-slate-900">{dept.name}</h3>
                                                <p className="mt-2 text-sm text-slate-500">{dept.description || 'No department description has been added yet.'}</p>
                                            </div>
                                            <span className="rounded-full bg-rose-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-rose-700">Unassigned</span>
                                        </div>

                                        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                                            <select
                                                value={headSelections[dept._id] || ''}
                                                onChange={(e) => setHeadSelections((prev) => ({ ...prev, [dept._id]: e.target.value }))}
                                                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                                            >
                                                <option value="">Select a department head</option>
                                                {headCandidates.map((employee) => (
                                                    <option key={employee._id} value={employee._id}>
                                                        {employee.name} ({employee.empId}) - {employee.positionLevel || employee.role || 'Staff'}
                                                    </option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => handleAssignHead(dept, headSelections[dept._id])}
                                                className="rounded-2xl bg-rose-600 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-white transition hover:bg-rose-700"
                                            >
                                                Assign Head
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="mt-4 space-y-3">
                        {displayDepts.map((dept, index) => (
                            <div key={index} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100 transition hover:bg-slate-100">
                                <div>
                                    <span className="text-sm font-bold text-slate-700 block">{dept.name}</span>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Current: <span className="font-bold text-slate-900">{dept.head}</span></span>
                                </div>
                                <button onClick={() => setAssigningDept(dept.name)} className="text-xs font-bold bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-rose-600 hover:bg-rose-50 transition-colors">
                                    Assign Head
                                </button>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            {/* Assignment Modal */}
            {assigningDept && (
                <div className="fixed inset-0 z-100 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAssigningDept(null)}>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-black text-slate-900 mb-2">Assign Head for {assigningDept}</h3>
                        <p className="text-sm text-slate-500 mb-6">Select an employee from this department to elevate to leadership.</p>

                        <select
                            value={selectedHead}
                            onChange={(e) => setSelectedHead(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-500 mb-6"
                        >
                            <option value="">-- Select Employee --</option>
                            {employees.filter(e => e.department === assigningDept).map(emp => (
                                <option key={emp._id} value={emp._id}>{emp.name} ({emp.role})</option>
                            ))}
                        </select>

                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setAssigningDept(null)} className="px-4 py-2 font-bold text-slate-500 hover:bg-slate-100 rounded-lg">Cancel</button>
                            <button onClick={handleAssignHead} className="px-4 py-2 font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg">Save Assignment</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ReportTab;
