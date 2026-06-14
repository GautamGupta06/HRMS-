import { useEffect, useMemo, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Card = ({ children, className = '' }) => (
    <div className={`rounded-3xl border border-neutral-200/70 bg-white p-6 shadow-sm transition-shadow duration-300 ${className}`}>
        {children}
    </div>
);

const FieldLabel = ({ children }) => (
    <label className="block text-[11px] font-black uppercase tracking-widest text-neutral-500 mb-2">
        {children}
    </label>
);

// Level color palette
const levelColors = [
    { bg: '#fef3c7', border: '#f59e0b', text: '#92400e', badge: 'bg-amber-100 text-amber-800 border-amber-300' },   // L1 - Gold
    { bg: '#e0e7ff', border: '#6366f1', text: '#3730a3', badge: 'bg-orange-100 text-rose-800 border-rose-300' }, // L2 - Indigo
    { bg: '#dcfce7', border: '#22c55e', text: '#14532d', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' }, // L3 - Green
    { bg: '#fce7f3', border: '#ec4899', text: '#831843', badge: 'bg-pink-100 text-pink-800 border-pink-300' },       // L4 - Pink
    { bg: '#ffe4e6', border: '#f43f5e', text: '#881337', badge: 'bg-rose-100 text-rose-800 border-rose-300' },       // L5 - Rose
    { bg: '#cffafe', border: '#06b6d4', text: '#164e63', badge: 'bg-rose-100 text-rose-800 border-rose-300' },       // L6 - Cyan
    { bg: '#f3e8ff', border: '#a855f7', text: '#581c87', badge: 'bg-purple-100 text-purple-800 border-purple-300' }, // L7 - Purple
];

function getColorForLevel(levelStr, index) {
    // try parsing a number from the level string (e.g., "L2" -> 2)
    const match = String(levelStr).match(/\d+/);
    const num = match ? (parseInt(match[0], 10) - 1) : index;
    return levelColors[num % levelColors.length] || levelColors[0];
}

export default function DesignationManagement() {
    const [designations, setDesignations] = useState([]);
    const [form, setForm] = useState({ id: null, name: '', level: '', salaryGrade: '', gratuityPercentage: 0 });
    
    const token = localStorage.getItem('authToken');

    useEffect(() => {
        fetchRoles();
    }, []);

    async function fetchRoles() {
        try {
            const res = await fetch('/api/designations', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                // Map backend CustomRole (designations) model to frontend schema
                const mapped = data.map((r, idx) => ({
                    id: r._id,
                    name: r.title,
                    level: r.level !== undefined ? r.level : `L${idx + 1}`,
                    salaryGrade: r.salaryGrade || 'N/A',
                    gratuityPercentage: r.gratuityPercentage || 0,
                    assigned: 0
                }));
                setDesignations(mapped);
            }
        } catch (err) {
            console.error('Error fetching designations:', err);
            toast.error('Failed to load designations.');
        }
    };

    const stats = useMemo(() => ({
        total: designations.length,
        withGrade: designations.filter((item) => item.salaryGrade && item.salaryGrade !== 'N/A').length,
        assigned: designations.reduce((sum, item) => sum + item.assigned, 0),
    }), [designations]);

    const resetForm = () => setForm({ id: null, name: '', level: '', salaryGrade: '', gratuityPercentage: 0 });

    async function handleSubmit(event) {
        event.preventDefault();
        if (!form.name.trim()) {
            return toast.error("Designation name is required.");
        }

        try {
            const res = await fetch('/api/designations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    id: form.id || undefined,
                    title: form.name.trim(),
                    level: form.level !== '' ? Number(form.level) : 5,
                    salaryGrade: form.salaryGrade || '',
                    gratuityPercentage: form.gratuityPercentage !== '' ? Number(form.gratuityPercentage) : 0
                })
            });

            if (res.ok) {
                toast.success(`Designation ${form.id ? 'updated' : 'created'} successfully.`);
                fetchRoles();
                resetForm();
            } else {
                const errorData = await res.json();
                toast.error(errorData.message || 'Failed to save designation.');
            }
        } catch (err) {
            console.error(err);
            toast.error('Server error saving designation.');
        }
    };

    const handleEdit = (designation) => {
        setForm({ ...designation });
    };

    async function handleDelete(designation) {
        if (!confirm(`Are you sure you want to delete "${designation.name}"?`)) return;

        try {
            const res = await fetch('/api/designations', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ title: designation.name })
            });

            if (res.ok) {
                toast.success('Designation deleted successfully.');
                fetchRoles();
                if (form.id === designation.id) resetForm();
            } else {
                const errorData = await res.json();
                toast.error(errorData.message || 'Failed to delete designation.');
            }
        } catch (err) {
            console.error(err);
            toast.error('Server error deleting designation.');
        }
    };

    return (
        <div className="min-h-screen flex bg-[#f7fafc] text-black selection:bg-orange-100 selection:text-rose-900">
            <ToastContainer />
            <AdminSidebar activeModule="designations" />
            <main className="flex-1 px-4 py-8 md:px-10 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div>
                            <p className="text-xs font-black text-orange-500 uppercase tracking-widest">Role & Grade Control</p>
                            <h1 className="mt-2 text-4xl font-black tracking-tight text-black">Designation Management</h1>
                            <p className="mt-2 text-sm text-neutral-500 max-w-2xl">Create and maintain designation levels, salary grades, and team assignment structure for employees.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
                        <Card className="space-y-6">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">New / Update Designation</p>
                                <h2 className="mt-3 text-xl font-black text-black">Add a new role level</h2>
                            </div>
                            <form className="space-y-4" onSubmit={handleSubmit}>
                                <div>
                                    <FieldLabel>Name</FieldLabel>
                                    <input
                                        value={form.name}
                                        onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                                        className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        placeholder="Designation title"
                                    />
                                </div>
                                <div>
                                    <FieldLabel>Gratuity Percentage (%)</FieldLabel>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        value={form.gratuityPercentage}
                                        onChange={(e) => setForm((prev) => ({ ...prev, gratuityPercentage: e.target.value }))}
                                        className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        placeholder="e.g. 10"
                                    />
                                    <p className="text-[10px] text-neutral-500 mt-1">If set to 0, standard 15/26 rule applies.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <FieldLabel>Level</FieldLabel>
                                        <input
                                            value={form.level}
                                            onChange={(e) => setForm((prev) => ({ ...prev, level: e.target.value }))}
                                            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                            placeholder="e.g. L2, L3"
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel>Salary Grade</FieldLabel>
                                        <input
                                            value={form.salaryGrade}
                                            onChange={(e) => setForm((prev) => ({ ...prev, salaryGrade: e.target.value }))}
                                            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                            placeholder="e.g. G5, G7"
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    <button type="submit" className="rounded-2xl bg-black px-5 py-3 text-sm font-bold text-white transition hover:bg-neutral-800">
                                        {form.id ? 'Update Designation' : 'Save Designation'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="rounded-2xl bg-neutral-50 px-5 py-3 text-sm font-semibold text-black transition hover:bg-slate-200"
                                    >
                                        Clear
                                    </button>
                                </div>
                            </form>
                        </Card>

                        <div className="space-y-6">
                            <Card>
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Overview</p>
                                        <h2 className="mt-3 text-xl font-black text-black">Designation Summary</h2>
                                    </div>
                                    <div className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-orange-600">
                                        {stats.total} active
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3 mt-5">
                                    <div className="rounded-3xl bg-neutral-50 p-4">
                                        <span className="block text-[10px] font-black uppercase tracking-widest text-neutral-400">Total levels</span>
                                        <p className="mt-3 text-3xl font-black text-black">{stats.total}</p>
                                    </div>
                                    <div className="rounded-3xl bg-neutral-50 p-4">
                                        <span className="block text-[10px] font-black uppercase tracking-widest text-neutral-400">Assigned employees</span>
                                        <p className="mt-3 text-3xl font-black text-black">{stats.assigned}</p>
                                    </div>
                                </div>
                            </Card>

                            <Card>
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Hierarchy</p>
                                        <h2 className="mt-3 text-xl font-black text-black">Designation Chart</h2>
                                    </div>
                                </div>
                                <div className="space-y-3 mt-5">
                                    {designations.map((designation) => {
                                        const color = getColorForLevel(designation.level, 0);
                                        return (
                                            <div key={designation.id} className="rounded-3xl border p-4" style={{ background: color.bg, borderColor: color.border }}>
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <p className="text-sm font-bold" style={{ color: color.text }}>{designation.name}</p>
                                                        <p className="text-xs font-semibold uppercase tracking-widest mt-1" style={{ color: color.text, opacity: 0.7 }}>{designation.level} • {designation.salaryGrade}</p>
                                                    </div>
                                                    <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest border" style={{ background: 'rgba(255,255,255,0.6)', borderColor: color.border, color: color.text }}>
                                                        {designation.assigned} assigned
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </Card>
                        </div>
                    </div>

                    <Card>
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Active Designations</p>
                                    <h2 className="mt-3 text-xl font-black text-black">Manage salary grades & levels</h2>
                                </div>
                                <span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-orange-600">Designed for admin</span>
                            </div>

                            <div className="mt-6 overflow-x-auto">
                                <table className="min-w-full text-left text-sm font-medium text-black">
                                    <thead>
                                        <tr className="border-b border-neutral-200/80 text-neutral-500">
                                            <th className="px-4 py-3">Designation</th>
                                            <th className="px-4 py-3">Level</th>
                                            <th className="px-4 py-3">Salary Grade</th>
                                            <th className="px-4 py-3">Gratuity %</th>
                                            <th className="px-4 py-3">Assigned</th>
                                            <th className="px-4 py-3">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/80">
                                        {designations.map((designation) => (
                                            <tr key={designation.id}>
                                                <td className="px-4 py-4">
                                                    <p className="font-semibold text-black">{designation.name}</p>
                                                </td>
                                                <td className="px-4 py-4">{designation.level}</td>
                                                <td className="px-4 py-4">{designation.salaryGrade}</td>
                                                <td className="px-4 py-4">{designation.gratuityPercentage}%</td>
                                                <td className="px-4 py-4">{designation.assigned}</td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEdit(designation)}
                                                            className="rounded-2xl bg-neutral-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-black transition hover:bg-slate-200"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(designation)}
                                                            className="rounded-2xl bg-rose-100 px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-rose-700 transition hover:bg-rose-200"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                </div>
            </main>
        </div>
    );
}
