import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Card, SectionHeader, MiniBarChart, formatRelativeTime, ACTIVITY_CONFIG, OrgChart } from './SharedComponents';

const DesignationsTab = ({ employees }) => {
    const [designations, setDesignations] = useState([]);
    const [selectedDesignation, setSelectedDesignation] = useState(null);
    const [formData, setFormData] = useState({ id: null, title: '', level: '', salaryGrade: '', reportsTo: '', gratuityPercentage: 0 });
    const token = localStorage.getItem('authToken');

    const fetchRoles = useCallback(async () => {
        try {
            const res = await fetch('/api/designations', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setDesignations(data);
            }
        } catch (err) {
            console.error(err);
        }
    }, [token]);

    async function handleAssignRole(employeeId, roleName) {
        try {
            const res = await fetch(`/api/employees/${employeeId}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ role: roleName })
            });
            if (res.ok) {
                toast.success("Designation assigned successfully!");
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } else {
                const data = await res.json();
                toast.error(data.message || "Failed to assign role.");
            }
        } catch (err) {
            console.error(err);
            toast.error("Network error during assignment.");
        }
    };

    useEffect(() => {
        let active = true;
        async function load() {
            if (active) {
                await fetchRoles();
            }
        };
        load();
        return () => { active = false; };
    }, [fetchRoles]);

    async function handleSaveDesignation(e) {
        e.preventDefault();
        if (!formData.title || !formData.level) {
            toast.error("Title and Level are required");
            return;
        }

        try {
            const res = await fetch('/api/designations', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id: formData.id,
                    title: formData.title,
                    level: Number(formData.level),
                    salaryGrade: formData.salaryGrade,
                    reportsTo: formData.reportsTo || null,
                    gratuityPercentage: Number(formData.gratuityPercentage) || 0
                })
            });

            if (res.ok) {
                toast.success("Designation saved!");
                setFormData({ id: null, title: '', level: '', salaryGrade: '', reportsTo: '', gratuityPercentage: 0 });
                fetchRoles();
            } else {
                toast.error("Failed to save designation");
            }
        } catch (err) {
            console.error(err);
        }
    };

    async function handleDeleteDesignation(title) {
        if (window.confirm(`Are you sure you want to delete ${title}?`)) {
            try {
                const res = await fetch('/api/designations', {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ title })
                });
                if (res.ok) {
                    toast.info("Designation deleted.");
                    fetchRoles();
                } else {
                    const data = await res.json();
                    toast.error(data.message || "Failed to delete");
                }
            } catch (err) {
                console.error(err);
            }
        }
    };

    // Legacy tree structure building removed in favor of visually grouped OrgChart

    const stats = useMemo(() => {
        const total = designations.length;
        const assignedCount = designations.reduce((sum, d) => {
            const count = employees.filter(e => e.role === d.title).length;
            return sum + count;
        }, 0);
        return { total, assigned: assignedCount };
    }, [designations, employees]);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-[450px_1fr] gap-6 items-stretch">

                {/* Left Column: Summary + Form */}
                <div className="flex flex-col space-y-6">
                    {/* Summary Card */}
                    <Card>
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.35em] text-slate-400">Overview</p>
                                <h2 className="mt-3 text-xl font-black text-slate-900">Designation Summary</h2>
                            </div>
                            <div className="rounded-full bg-rose-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-rose-700">
                                {stats.total} active
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mt-5">
                            <div className="rounded-3xl bg-slate-50 p-4">
                                <span className="block text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">Total levels</span>
                                <p className="mt-3 text-3xl font-black text-slate-900">{stats.total}</p>
                            </div>
                            <div className="rounded-3xl bg-slate-50 p-4">
                                <span className="block text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">Assigned employees</span>
                                <p className="mt-3 text-3xl font-black text-slate-900">{stats.assigned}</p>
                            </div>
                        </div>
                    </Card>

                    {/* Form Card */}
                    <Card className="flex flex-col">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-slate-400">New / Update Designation</p>
                            <h2 className="mt-3 text-xl font-black text-slate-900">Add a new role level</h2>
                        </div>
                        <form onSubmit={handleSaveDesignation} className="space-y-4 mt-6">
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-[0.24em] text-slate-500 mb-2">Name</label>
                                <input
                                    type="text" placeholder="Designation title"
                                    value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    className={`w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 ${formData.id ? 'bg-slate-100 cursor-not-allowed opacity-70' : 'bg-slate-50'}`}
                                    disabled={!!formData.id}
                                />
                                {formData.id && <p className="text-[10px] text-amber-600 mt-1">Title cannot be changed to prevent breaking employee mappings.</p>}
                            </div>
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-[0.24em] text-slate-500 mb-2">Gratuity Percentage (%)</label>
                                <input
                                    type="number" step="0.1" min="0" placeholder="e.g. 10"
                                    value={formData.gratuityPercentage} onChange={e => setFormData({ ...formData, gratuityPercentage: e.target.value })}
                                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                                />
                                <p className="text-[10px] text-slate-500 mt-1">If set to 0, standard 15/26 rule applies.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-black uppercase tracking-[0.24em] text-slate-500 mb-2">Level</label>
                                    <input
                                        type="number" placeholder="1 = Highest"
                                        value={formData.level} onChange={e => setFormData({ ...formData, level: e.target.value })}
                                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black uppercase tracking-[0.24em] text-slate-500 mb-2">Salary Grade</label>
                                    <input
                                        type="text" placeholder="e.g. G5"
                                        value={formData.salaryGrade} onChange={e => setFormData({ ...formData, salaryGrade: e.target.value })}
                                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-3 mt-4">
                                <button type="submit" className="rounded-2xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-700">
                                    {formData.id ? 'Update Designation' : 'Save Designation'}
                                </button>
                                {formData.id && (
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ id: null, title: '', level: '', salaryGrade: '', reportsTo: '', gratuityPercentage: 0 })}
                                        className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </Card>
                </div>

                {/* Right Column: Hierarchy Chart */}
                <div className="relative w-full h-full min-h-125">
                    <Card className="absolute inset-0 flex flex-col bg-slate-50 overflow-hidden">
                        <SectionHeader title="Organizational Hierarchy" subtitle="Visual structure of levels" />
                        <div className="overflow-auto flex-1 flex items-start justify-center p-6 relative admin-custom-scrollbar">
                            <OrgChart designations={designations} onNodeClick={setSelectedDesignation} />
                        </div>
                    </Card>
                </div>
            </div>

            {/* Active Designations table removed, merged into OrgChart modal */}

            {/* ROW 2: Assign Designations */}
            <Card className="p-0! overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                    <SectionHeader title="Assign Designations" subtitle="Update employee roles and map to salary grades" />
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Employee Name</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Department</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Current Role</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Update Designation</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {employees.map((emp) => (
                                <tr key={emp._id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="px-6 py-4 font-bold text-slate-900">{emp.name}</td>
                                    <td className="px-6 py-4 text-xs font-semibold text-slate-500">{emp.department}</td>
                                    <td className="px-6 py-4">
                                        <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-md text-xs font-bold border border-slate-200 shadow-sm">
                                            {emp.role || 'Unassigned'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={emp.role}
                                            onChange={(e) => handleAssignRole(emp._id, e.target.value)}
                                            className="bg-white border border-slate-300 text-slate-700 text-xs font-bold rounded-lg focus:ring-rose-500 focus:border-rose-500 block px-3 py-1.5 outline-none shadow-sm cursor-pointer"
                                        >
                                            <option value="Unassigned">Select Role...</option>
                                            {designations.sort((a, b) => a.level - b.level).map(d => (
                                                <option key={d._id} value={d.title}>{d.title}</option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Modal for Designation Details */}
            {selectedDesignation && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-6 border-b border-slate-100">
                            <div>
                                <h2 className="text-xl font-black text-slate-900">{selectedDesignation.title}</h2>
                                <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">Level {selectedDesignation.level} • {selectedDesignation.salaryGrade || 'No Grade'}</p>
                            </div>
                            <button onClick={() => setSelectedDesignation(null)} className="text-slate-400 hover:text-slate-600 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 bg-slate-50/50 flex-1 overflow-y-auto max-h-[60vh]">
                            <div className="flex items-center justify-between bg-rose-50 border border-rose-100 p-4 rounded-2xl mb-6 shadow-sm">
                                <span className="text-xs font-black text-rose-700 uppercase tracking-widest">Gratuity</span>
                                <span className="text-lg font-black text-rose-900">{selectedDesignation.gratuityPercentage || 0}%</span>
                            </div>

                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Assigned Employees ({employees.filter(e => e.role === selectedDesignation.title).length})</h3>
                            {employees.filter(e => e.role === selectedDesignation.title).length > 0 ? (
                                <ul className="space-y-2">
                                    {employees.filter(e => e.role === selectedDesignation.title).map(e => (
                                        <li key={e._id} className="bg-white border border-slate-200 p-3 rounded-xl shadow-sm text-sm font-bold text-slate-700 flex justify-between items-center transition hover:border-rose-200">
                                            <span>{e.name}</span>
                                            <span className="text-[10px] bg-slate-100 px-2 py-1 rounded-md text-slate-500 uppercase">{e.department}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-500 font-medium italic text-center p-4">No employees assigned to this designation.</p>
                            )}
                        </div>
                        <div className="p-4 border-t border-slate-100 bg-white flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setFormData({ id: selectedDesignation._id, title: selectedDesignation.title, level: selectedDesignation.level, salaryGrade: selectedDesignation.salaryGrade || '', reportsTo: selectedDesignation.reportsTo?._id || '', gratuityPercentage: selectedDesignation.gratuityPercentage || 0 });
                                    setSelectedDesignation(null);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition">
                                Edit
                            </button>
                            <button
                                onClick={() => {
                                    handleDeleteDesignation(selectedDesignation.title);
                                    setSelectedDesignation(null);
                                }}
                                className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition">
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DesignationsTab;
