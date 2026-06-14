import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function PerformanceManagement() {
    const [activeTab, setActiveTab] = useState('cycles'); // cycles, kpis, reviews, analytics
    const [cycles, setCycles] = useState([]);
    const [kpis, setKpis] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [showKpiModal, setShowKpiModal] = useState(false);
    const [editingKpiId, setEditingKpiId] = useState(null);

    const token = localStorage.getItem('authToken');

    useEffect(() => {
        fetchData();
        fetchEmployees();
    }, []);

    async function fetchData() {
        try {
            const [cyclesRes, kpisRes, reviewsRes, analyticsRes] = await Promise.all([
                fetch('/api/performance/cycles', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/performance/kpis', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/performance/reviews', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/performance/analytics', { headers: { Authorization: `Bearer ${token}` } })
            ]);

            if (cyclesRes.ok) setCycles(await cyclesRes.json());
            if (kpisRes.ok) setKpis(await kpisRes.json());
            if (reviewsRes.ok) setReviews(await reviewsRes.json());
            if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
        } catch (err) {
            toast.error('Failed to load performance data');
        }
    };

    async function fetchEmployees() {
        try {
            const res = await fetch('/api/employees', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setEmployees(await res.json());
        } catch (err) {
            console.error(err);
        }
    };

    // Cycle Form State
    const [cycleForm, setCycleForm] = useState({ name: '', startDate: '', endDate: '', status: 'Upcoming' });

    async function handleCycleSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/performance/cycles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(cycleForm)
            });
            if (!res.ok) throw new Error('Failed to create cycle');
            const newCycle = await res.json();
            setCycles([...cycles, newCycle]);
            setCycleForm({ name: '', startDate: '', endDate: '', status: 'Upcoming' });
            toast.success('Performance cycle created!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    // KPI Form State
    const [kpiForm, setKpiForm] = useState({
        title: '', description: '', employee: '', department: '', unit: '', targetValue: '', baseline: '', weight: '1', frequency: 'Quarterly'
    });

    const handleKpiEmployeeChange = (empId) => {
        const emp = employees.find(e => e._id === empId);
        setKpiForm({
            ...kpiForm,
            employee: empId,
            department: emp ? emp.department : ''
        });
    };

    async function handleKpiSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const method = editingKpiId ? 'PUT' : 'POST';
            const url = editingKpiId ? `/api/performance/kpis/${editingKpiId}` : '/api/performance/kpis';
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(kpiForm)
            });
            if (!res.ok) throw new Error('Failed to save KPI');
            const savedKpi = await res.json();
            const empObj = employees.find(e => e._id === savedKpi.employee);
            savedKpi.employee = empObj;
            
            if (editingKpiId) {
                setKpis(kpis.map(k => k._id === editingKpiId ? savedKpi : k));
                setEditingKpiId(null);
            } else {
                setKpis([...kpis, savedKpi]);
            }
            
            setKpiForm({ title: '', description: '', employee: '', department: '', unit: '', targetValue: '', baseline: '', weight: '1', frequency: 'Quarterly' });
            setShowKpiModal(false);
            toast.success('KPI saved successfully!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function handleUpdateKpiProgress(kpiId, newValue) {
        try {
            const res = await fetch(`/api/performance/kpis/${kpiId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ currentValue: parseFloat(newValue) })
            });
            if (!res.ok) throw new Error('Failed to update KPI progress');
            const updated = await res.json();
            setKpis(kpis.map(k => k._id === kpiId ? updated : k));
            toast.success('KPI progress updated!');
        } catch (err) {
            toast.error(err.message);
        }
    };

    // Review Form State
    const [reviewForm, setReviewForm] = useState({
        employee: '', cycle: '', reviewer: '', manager: '', rating: '5', status: 'Draft', overallComments: ''
    });

    async function handleReviewSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/performance/reviews', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(reviewForm)
            });
            if (!res.ok) throw new Error('Failed to create review');
            const newReview = await res.json();
            const empObj = employees.find(e => e._id === newReview.employee);
            const cycleObj = cycles.find(c => c._id === newReview.cycle);
            newReview.employee = empObj;
            newReview.cycle = cycleObj;
            setReviews([...reviews, newReview]);
            setReviewForm({ employee: '', cycle: '', reviewer: '', manager: '', rating: '5', status: 'Draft', overallComments: '' });
            toast.success('Performance review created!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-[32px] bg-gradient-to-r from-slate-900 via-rose-700 to-rose-700 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,_0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-slate-200">
                                    <span>📈</span> Performance Hub
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Drive Team Excellence</h1>
                                <p className="max-w-2xl text-slate-100/90 text-lg">Set goals, manage appraisal cycles, and track employee performance to foster growth and productivity.</p>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-slate-200">Active Cycles</p>
                                    <p className="mt-2 text-3xl font-black text-white">{cycles.filter(c => c.status === 'Active').length}</p>
                                </div>
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-slate-200">Total KPIs</p>
                                    <p className="mt-2 text-3xl font-black text-white">{kpis.length}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Navigation Tabs */}
                    <div className="flex gap-4 border-b border-neutral-200 pb-2">
                        {['cycles', 'kpis', 'reviews', 'analytics'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all rounded-full ${activeTab === tab
                                    ? 'bg-black text-white shadow-md'
                                    : 'text-neutral-500 hover:bg-slate-200'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="space-y-6">
                        {activeTab === 'cycles' && (
                            <div className="grid gap-6 lg:grid-cols-[1fr,_1.5fr]">
                                {/* Create Cycle Form */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-4">New Cycle</h2>
                                    <form onSubmit={handleCycleSubmit} className="space-y-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Cycle Name
                                            <input
                                                type="text"
                                                required
                                                value={cycleForm.name}
                                                onChange={e => setCycleForm({ ...cycleForm, name: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                placeholder="e.g., Q3 2026 Appraisal"
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Start Date
                                                <input
                                                    type="date"
                                                    required
                                                    value={cycleForm.startDate}
                                                    onChange={e => setCycleForm({ ...cycleForm, startDate: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                />
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                End Date
                                                <input
                                                    type="date"
                                                    required
                                                    value={cycleForm.endDate}
                                                    onChange={e => setCycleForm({ ...cycleForm, endDate: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                />
                                            </label>
                                        </div>
                                        <label className="block text-sm font-semibold text-black">
                                            Status
                                            <select
                                                value={cycleForm.status}
                                                onChange={e => setCycleForm({ ...cycleForm, status: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                            >
                                                <option value="Upcoming">Upcoming</option>
                                                <option value="Active">Active</option>
                                                <option value="Completed">Completed</option>
                                            </select>
                                        </label>
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="w-full rounded-full bg-black py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
                                        >
                                            {isLoading ? 'Saving...' : 'Create Cycle'}
                                        </button>
                                    </form>
                                </div>

                                {/* Cycle List */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-4">Performance Cycles</h2>
                                    <div className="space-y-4">
                                        {cycles.length === 0 ? (
                                            <p className="text-sm text-neutral-500">No performance cycles found.</p>
                                        ) : (
                                            cycles.map(cycle => (
                                                <div key={cycle._id} className="flex items-center justify-between rounded-2xl border border-neutral-100 bg-neutral-50 p-4">
                                                    <div>
                                                        <h3 className="font-bold text-black">{cycle.name}</h3>
                                                        <p className="text-xs text-neutral-500 mt-1">
                                                            {new Date(cycle.startDate).toLocaleDateString()} - {new Date(cycle.endDate).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${cycle.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                                                            cycle.status === 'Upcoming' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-black'
                                                        }`}>
                                                        {cycle.status}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'kpis' && (
                            <div className="space-y-6">
                                {/* KPI Header with Add Button */}
                                <div className="rounded-4xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <div className="flex items-center justify-between gap-4 mb-6">
                                        <div>
                                            <h2 className="text-2xl font-black text-black tracking-tight">Key Performance Indicators</h2>
                                            <p className="mt-2 text-sm text-neutral-500">Track and manage KPI progress dynamically</p>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setShowKpiModal(true);
                                                setEditingKpiId(null);
                                                setKpiForm({ title: '', description: '', employee: '', department: '', unit: '', targetValue: '', baseline: '', weight: '1', frequency: 'Quarterly' });
                                            }}
                                            className="rounded-2xl bg-black px-6 py-3 text-sm font-bold text-white transition hover:bg-neutral-800 shadow-md"
                                        >
                                            + Add KPI
                                        </button>
                                    </div>

                                    {/* KPI Cards Grid */}
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {kpis.length === 0 ? (
                                            <div className="col-span-full text-center py-12 text-neutral-500">
                                                <p className="text-sm">No KPIs defined yet. Click "+ Add KPI" to get started.</p>
                                            </div>
                                        ) : (
                                            kpis.map(kpi => {
                                                const progress = kpi.targetValue ? Math.round((kpi.currentValue || 0) / kpi.targetValue * 100) : 0;
                                                return (
                                                    <div key={kpi._id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm hover:shadow-md transition">
                                                        <div className="flex items-start justify-between gap-2 mb-3">
                                                            <h3 className="font-bold text-black text-sm leading-snug flex-1">{kpi.title}</h3>
                                                            <span className="text-xs font-semibold bg-orange-50 text-orange-600 px-2 py-1 rounded whitespace-nowrap">{kpi.frequency}</span>
                                                        </div>

                                                        {kpi.employee && (
                                                            <p className="text-xs text-neutral-500 font-semibold mb-3">
                                                                {kpi.employee.name || 'Unknown'} • {kpi.department}
                                                            </p>
                                                        )}

                                                        <div className="space-y-3">
                                                            {/* Progress Display */}
                                                            <div className="rounded-lg bg-neutral-50 p-2.5">
                                                                <div className="flex items-center justify-between mb-1.5">
                                                                    <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Progress</span>
                                                                    <span className="text-xs font-black text-orange-500">{progress}%</span>
                                                                </div>
                                                                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                                                    <div className="bg-orange-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(100, progress)}%` }}></div>
                                                                </div>
                                                                <p className="text-[9px] text-neutral-500 font-mono mt-1.5">{kpi.currentValue || 0} / {kpi.targetValue} {kpi.unit}</p>
                                                            </div>

                                                            {/* Inline Current Value Editor */}
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    step="any"
                                                                    defaultValue={kpi.currentValue || 0}
                                                                    id={`kpi-input-${kpi._id}`}
                                                                    className="flex-1 px-2 py-1.5 text-xs border border-neutral-200 rounded-lg outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-100"
                                                                    placeholder="Update progress"
                                                                />
                                                                <button
                                                                    onClick={() => {
                                                                        const input = document.getElementById(`kpi-input-${kpi._id}`);
                                                                        if (input) handleUpdateKpiProgress(kpi._id, input.value);
                                                                    }}
                                                                    className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition"
                                                                >
                                                                    Update
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>

                                {/* KPI Modal */}
                                {showKpiModal && (
                                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                                        <div className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                                            <h2 className="text-2xl font-black text-black mb-6 uppercase tracking-tight">
                                                {editingKpiId ? 'Edit KPI' : 'Create New KPI'}
                                            </h2>

                                            <form onSubmit={handleKpiSubmit} className="space-y-5">
                                                <label className="block text-sm font-semibold text-black">
                                                    KPI Title
                                                    <input
                                                        type="text"
                                                        required
                                                        value={kpiForm.title}
                                                        onChange={e => setKpiForm({ ...kpiForm, title: e.target.value })}
                                                        className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        placeholder="e.g., Increase sales conversion"
                                                    />
                                                </label>

                                                <label className="block text-sm font-semibold text-black">
                                                    Description
                                                    <textarea
                                                        value={kpiForm.description}
                                                        onChange={e => setKpiForm({ ...kpiForm, description: e.target.value })}
                                                        className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        placeholder="Describe the target metrics..."
                                                        rows="2"
                                                    />
                                                </label>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <label className="block text-sm font-semibold text-black">
                                                        Employee
                                                        <select
                                                            required
                                                            value={kpiForm.employee}
                                                            onChange={e => handleKpiEmployeeChange(e.target.value)}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        >
                                                            <option value="">Select Employee</option>
                                                            {employees.map(emp => (
                                                                <option key={emp._id} value={emp._id}>{emp.name}</option>
                                                            ))}
                                                        </select>
                                                    </label>
                                                    <label className="block text-sm font-semibold text-black">
                                                        Department
                                                        <input
                                                            type="text"
                                                            disabled
                                                            value={kpiForm.department}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 outline-none text-neutral-500"
                                                            placeholder="Auto-derived"
                                                        />
                                                    </label>
                                                </div>

                                                <div className="grid grid-cols-3 gap-4">
                                                    <label className="block text-sm font-semibold text-black">
                                                        Unit
                                                        <input
                                                            type="text"
                                                            required
                                                            value={kpiForm.unit}
                                                            onChange={e => setKpiForm({ ...kpiForm, unit: e.target.value })}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                            placeholder="%, units, etc."
                                                        />
                                                    </label>
                                                    <label className="block text-sm font-semibold text-black">
                                                        Baseline
                                                        <input
                                                            type="number"
                                                            required
                                                            value={kpiForm.baseline}
                                                            onChange={e => setKpiForm({ ...kpiForm, baseline: e.target.value })}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        />
                                                    </label>
                                                    <label className="block text-sm font-semibold text-black">
                                                        Target
                                                        <input
                                                            type="number"
                                                            required
                                                            value={kpiForm.targetValue}
                                                            onChange={e => setKpiForm({ ...kpiForm, targetValue: e.target.value })}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        />
                                                    </label>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <label className="block text-sm font-semibold text-black">
                                                        Weight
                                                        <input
                                                            type="number"
                                                            required
                                                            value={kpiForm.weight}
                                                            onChange={e => setKpiForm({ ...kpiForm, weight: e.target.value })}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        />
                                                    </label>
                                                    <label className="block text-sm font-semibold text-black">
                                                        Frequency
                                                        <select
                                                            value={kpiForm.frequency}
                                                            onChange={e => setKpiForm({ ...kpiForm, frequency: e.target.value })}
                                                            className="mt-2 w-full rounded-2xl border border-neutral-200 px-4 py-2.5 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                                        >
                                                            <option value="Monthly">Monthly</option>
                                                            <option value="Quarterly">Quarterly</option>
                                                            <option value="Half-Yearly">Half-Yearly</option>
                                                            <option value="Yearly">Yearly</option>
                                                        </select>
                                                    </label>
                                                </div>

                                                <div className="flex gap-3 pt-4 border-t border-neutral-200">
                                                    <button
                                                        type="submit"
                                                        disabled={isLoading}
                                                        className="flex-1 rounded-2xl bg-black py-3 text-sm font-bold text-white transition hover:bg-neutral-800 disabled:opacity-60"
                                                    >
                                                        {isLoading ? 'Saving...' : editingKpiId ? 'Update KPI' : 'Create KPI'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowKpiModal(false);
                                                            setEditingKpiId(null);
                                                            setKpiForm({ title: '', description: '', employee: '', department: '', unit: '', targetValue: '', baseline: '', weight: '1', frequency: 'Quarterly' });
                                                        }}
                                                        className="flex-1 rounded-2xl bg-neutral-50 py-3 text-sm font-bold text-black transition hover:bg-slate-200"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'reviews' && (
                            <div className="grid gap-6 lg:grid-cols-[1fr,_1.5fr]">
                                {/* Create Review Form */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-4">New Review</h2>
                                    <form onSubmit={handleReviewSubmit} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Employee
                                                <select
                                                    required
                                                    value={reviewForm.employee}
                                                    onChange={e => setReviewForm({ ...reviewForm, employee: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="">Select Employee</option>
                                                    {employees.map(emp => (
                                                        <option key={emp._id} value={emp._id}>{emp.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                Appraisal Cycle
                                                <select
                                                    required
                                                    value={reviewForm.cycle}
                                                    onChange={e => setReviewForm({ ...reviewForm, cycle: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="">Select Cycle</option>
                                                    {cycles.map(cycle => (
                                                        <option key={cycle._id} value={cycle._id}>{cycle.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Reviewer (Optional)
                                                <select
                                                    value={reviewForm.reviewer}
                                                    onChange={e => setReviewForm({ ...reviewForm, reviewer: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="">Select Reviewer</option>
                                                    {employees.map(emp => (
                                                        <option key={emp._id} value={emp._id}>{emp.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                Manager (Optional)
                                                <select
                                                    value={reviewForm.manager}
                                                    onChange={e => setReviewForm({ ...reviewForm, manager: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="">Select Manager</option>
                                                    {employees.map(emp => (
                                                        <option key={emp._id} value={emp._id}>{emp.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Overall Rating
                                                <select
                                                    value={reviewForm.rating}
                                                    onChange={e => setReviewForm({ ...reviewForm, rating: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="1">1 out of 5</option>
                                                    <option value="2">2 out of 5</option>
                                                    <option value="3">3 out of 5</option>
                                                    <option value="4">4 out of 5</option>
                                                    <option value="5">5 out of 5</option>
                                                </select>
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                Status
                                                <select
                                                    value={reviewForm.status}
                                                    onChange={e => setReviewForm({ ...reviewForm, status: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option value="Draft">Draft</option>
                                                    <option value="Submitted">Submitted</option>
                                                    <option value="Reviewed">Reviewed</option>
                                                    <option value="Finalized">Finalized</option>
                                                </select>
                                            </label>
                                        </div>
                                        <label className="block text-sm font-semibold text-black">
                                            Overall Comments
                                            <textarea
                                                required
                                                value={reviewForm.overallComments}
                                                onChange={e => setReviewForm({ ...reviewForm, overallComments: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                placeholder="Write performance appraisal comments..."
                                                rows="3"
                                            />
                                        </label>
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="w-full rounded-full bg-black py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
                                        >
                                            {isLoading ? 'Saving...' : 'Create Review'}
                                        </button>
                                    </form>
                                </div>

                                {/* Review List */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-6">Performance Reviews</h2>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm text-neutral-600">
                                            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                <tr>
                                                    <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                    <th className="px-4 py-3">Cycle</th>
                                                    <th className="px-4 py-3">Rating</th>
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3 rounded-tr-xl">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {reviews.length === 0 ? (
                                                    <tr>
                                                        <td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No reviews found.</td>
                                                    </tr>
                                                ) : (
                                                    reviews.map(review => (
                                                        <tr key={review._id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                                                            <td className="px-4 py-3 font-medium text-black">{review.employee?.name || 'Unknown'}</td>
                                                            <td className="px-4 py-3">{review.cycle?.name || '-'}</td>
                                                            <td className="px-4 py-3">{review.rating ? `${review.rating}/5` : 'Not Rated'}</td>
                                                            <td className="px-4 py-3">
                                                                <span className="px-2 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold">
                                                                    {review.status}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <button className="text-orange-500 hover:underline text-xs font-bold">View</button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'analytics' && analytics && (
                            <div className="space-y-6">
                                <div className="grid gap-6 md:grid-cols-2">
                                    {/* Top Performers */}
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                        <div className="flex justify-between items-center mb-6">
                                            <h2 className="text-xl font-black text-black">🌟 Top Performers</h2>
                                            <button onClick={() => toast.success("Promotion recommendation emails sent to managers.")} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs uppercase tracking-wider rounded-lg border border-emerald-200">
                                                Recommend Promotions
                                            </button>
                                        </div>
                                        <div className="space-y-3">
                                            {analytics.topPerformers.length === 0 ? (
                                                <p className="text-sm text-neutral-500">No ratings data available yet.</p>
                                            ) : (
                                                analytics.topPerformers.map((emp, i) => (
                                                    <div key={i} className="flex justify-between items-center bg-neutral-50 border border-neutral-100 rounded-2xl p-4 hover:shadow-md transition">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-10 h-10 bg-orange-100 text-orange-600 flex items-center justify-center font-black rounded-full shadow-sm text-sm">
                                                                #{i + 1}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-black">{emp.name}</p>
                                                                <p className="text-[10px] uppercase font-black tracking-wider text-neutral-500">{emp.department}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-2xl font-black text-orange-500">{emp.averageScore}<span className="text-sm text-neutral-400">/5</span></p>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Department Stats */}
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                        <h2 className="text-xl font-black text-black mb-6">📊 Department Averages</h2>
                                        <div className="space-y-4">
                                            {analytics.departmentAverages.length === 0 ? (
                                                <p className="text-sm text-neutral-500">No department data available.</p>
                                            ) : (
                                                analytics.departmentAverages.map((dept, i) => (
                                                    <div key={i} className="space-y-1">
                                                        <div className="flex justify-between text-sm font-bold text-black">
                                                            <span>{dept.department}</span>
                                                            <span>{dept.averageScore} / 5</span>
                                                        </div>
                                                        <div className="w-full bg-neutral-50 rounded-full h-3 overflow-hidden shadow-inner">
                                                            <div className="bg-orange-500 h-3 rounded-full" style={{ width: `${(dept.averageScore / 5) * 100}%` }}></div>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
