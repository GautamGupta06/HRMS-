import { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { usePersistentTab } from '../hooks/usePersistentTab';

// ─── Export helpers ──────────────────────────────────────────────────────
const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) {
        toast.warn('No data available, downloading empty report');
        data = [ { 'Message': 'No data available for this report' } ];
    }
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(r => Object.values(r).map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename + '.csv'; a.click();
    URL.revokeObjectURL(url);
};

const downloadPDF = (data, filename, title) => {
    if (!data || data.length === 0) {
        toast.warn('No data available');
        return;
    }
    const doc = new jsPDF('landscape');
    const headers = Object.keys(data[0]);
    // ensure strings
    const rows = data.map(r => Object.values(r).map(v => String(v)));
    
    doc.setFontSize(16);
    doc.text(title || filename, 14, 15);
    doc.setFontSize(10);
    
    doc.autoTable({
        head: [headers],
        body: rows,
        startY: 20,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [15, 23, 42] }, // slate-900
    });
    
    doc.save(filename + '.pdf');
};

const ExportMenu = ({ data, filename, title }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    // Close on blur
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('.export-menu-container')) setIsOpen(false);
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, []);

    return (
        <div className="relative export-menu-container inline-block">
            <button type="button" onClick={() => setIsOpen(!isOpen)} className="text-xs px-3 py-1.5 bg-black text-white rounded-lg font-bold hover:bg-neutral-800 flex items-center gap-2">
                ⬇️ Export <span className="text-[10px]">▼</span>
            </button>
            {isOpen && (
                <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-lg border border-neutral-100 overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-100">
                    <button type="button" onClick={() => { downloadCSV(data, filename); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 border-b border-neutral-50">CSV / Excel</button>
                    <button type="button" onClick={() => { downloadPDF(data, filename, title); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">PDF Document</button>
                </div>
            )}
        </div>
    );
};

export default function ReportsManagement() {
    const [activeTab, setActiveTab] = usePersistentTab('adminReportsTab', 'overview', ['overview', 'attrition', 'training', 'recruitment']);
    const [stats, setStats] = useState(null);
    const [deptHeadcount, setDeptHeadcount] = useState([]);
    const [expensesByCategory, setExpensesByCategory] = useState([]);

    // Custom Report State
    const [customModule, setCustomModule] = useState('Employee');
    const [customFilters, setCustomFilters] = useState('');
    const [customFields, setCustomFields] = useState('');
    const [customResults, setCustomResults] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);

    // Attrition Report
    const [attritionData, setAttritionData] = useState(null);
    const [attritionLoading, setAttritionLoading] = useState(false);

    // Training Report
    const [trainingData, setTrainingData] = useState(null);
    const [trainingLoading, setTrainingLoading] = useState(false);

    // Recruitment Report
    const [recruitmentData, setRecruitmentData] = useState(null);
    const [recruitmentLoading, setRecruitmentLoading] = useState(false);

    const token = localStorage.getItem('authToken');

    const fetchReports = useCallback(async () => {
        try {
            const [statsRes, deptRes, expRes] = await Promise.all([
                fetch('/api/reports/dashboard-stats', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/reports/headcount-by-department', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/reports/expenses-by-category', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            if (statsRes.ok) setStats(await statsRes.json());
            if (deptRes.ok) setDeptHeadcount(await deptRes.json());
            if (expRes.ok) setExpensesByCategory(await expRes.json());
        } catch { toast.error('Failed to load pre-built reports'); }
    }, [token]);

    const fetchAttrition = useCallback(async () => {
        setAttritionLoading(true);
        try {
            const res = await fetch('/api/reports/attrition', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setAttritionData(await res.json());
        } catch { toast.error('Failed to load attrition report'); } finally { setAttritionLoading(false); }
    }, [token]);

    const fetchTraining = useCallback(async () => {
        setTrainingLoading(true);
        try {
            const res = await fetch('/api/reports/training-completion', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setTrainingData(await res.json());
        } catch { toast.error('Failed to load training report'); } finally { setTrainingLoading(false); }
    }, [token]);

    const fetchRecruitment = useCallback(async () => {
        setRecruitmentLoading(true);
        try {
            const res = await fetch('/api/reports/recruitment', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setRecruitmentData(await res.json());
        } catch { toast.error('Failed to load recruitment report'); } finally { setRecruitmentLoading(false); }
    }, [token]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchReports();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchReports]);

    // Lazy-load tab-specific data
    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (activeTab === 'attrition' && !attritionData) void fetchAttrition();
            if (activeTab === 'training' && !trainingData) void fetchTraining();
            if (activeTab === 'recruitment' && !recruitmentData) void fetchRecruitment();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [activeTab, attritionData, trainingData, recruitmentData, fetchAttrition, fetchTraining, fetchRecruitment]);

    async function handleCustomReport(e) {
        e.preventDefault(); setIsGenerating(true);
        try {
            let parsedFilters = {};
            if (customFilters.trim()) parsedFilters = JSON.parse(customFilters);
            const res = await fetch('/api/reports/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ module: customModule, filters: parsedFilters, fields: customFields })
            });
            if (!res.ok) throw new Error('Failed to generate custom report');
            const data = await res.json();
            setCustomResults(data);
            toast.success(`Generated ${data.length} records`);
        } catch (err) {
            toast.error(err.message || 'Invalid JSON format in filters');
        } finally { setIsGenerating(false); }
    };

    const handleExportShortlisted = () => {
        if (!recruitmentData || !recruitmentData.candidates) return toast.warn('No candidate data available');
        const shortlisted = recruitmentData.candidates.filter(c => c.status === 'Shortlisted');
        if (shortlisted.length === 0) return toast.warn('No shortlisted candidates found');
        const mappedData = shortlisted.map(c => ({
            Name: c.name,
            Email: c.email,
            Phone: c.phone || '',
            JobTitle: c.jobId?.title || 'Unknown',
            AIScore: c.aiScore !== undefined ? `${Math.round(c.aiScore * 100)}%` : 'N/A',
            AppliedDate: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''
        }));
        downloadCSV(mappedData, 'shortlisted-candidates');
    };

    const TABS = [
        { id: 'overview', label: '📊 Overview' },
        { id: 'attrition', label: '📈 Attrition' },
        { id: 'training', label: '🎓 Training' },
        { id: 'recruitment', label: '💼 Recruitment' },
    ];

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">

                    {/* Header */}
                    <section className="overflow-hidden rounded-4xl bg-linear-to-r from-slate-900 via-rose-900 to-slate-800 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-rose-100">
                                    <span>📊</span> Business Intelligence
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Reports & Analytics</h1>
                                <p className="max-w-2xl text-rose-50 text-lg">Gain insights into workforce demographics, financial spending, and operational efficiency.</p>
                                {/* Tab Buttons */}
                                <div className="flex flex-wrap gap-2 mt-4">
                                    {TABS.map(t => (
                                        <button key={t.id} onClick={() => setActiveTab(t.id)}
                                            className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${activeTab === t.id ? 'bg-white text-orange-600 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}>
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ── TAB: Overview ─────────────────────────────────────────── */}
                    {activeTab === 'overview' && (
                        <>
                            {stats && (
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                        <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Total Headcount</p>
                                        <p className="mt-2 text-4xl font-black text-orange-500">{stats.headcount}</p>
                                        <p className="mt-2 text-sm text-neutral-500">Active employees across all depts</p>
                                    </div>
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                        <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">On Leave Today</p>
                                        <p className="mt-2 text-4xl font-black text-rose-600">{stats.onLeaveToday}</p>
                                        <p className="mt-2 text-sm text-neutral-500">Currently out of office</p>
                                    </div>
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                        <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Pending Expenses</p>
                                        <p className="mt-2 text-4xl font-black text-emerald-600">₹{stats.pendingExpenseAmount.toLocaleString()}</p>
                                        <p className="mt-2 text-sm text-neutral-500">Awaiting approval or reimbursement</p>
                                    </div>
                                </div>
                            )}

                            <div className="grid gap-6 lg:grid-cols-2">
                                {/* Custom Query Builder */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg lg:col-span-2">
                                    <h2 className="text-xl font-black text-black mb-6 flex items-center gap-2"><span>🛠️</span> Custom Report Builder</h2>
                                    <div className="grid gap-8 lg:grid-cols-3">
                                        <div className="lg:col-span-1">
                                            <form onSubmit={handleCustomReport} className="space-y-4">
                                                <label className="block text-sm font-semibold text-black">
                                                    Select Module
                                                    <select value={customModule} onChange={e => setCustomModule(e.target.value)} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:ring-2 focus:ring-orange-100">
                                                        <option>Employee</option>
                                                        <option>Attendance</option>
                                                        <option>Leave</option>
                                                        <option>Expense</option>
                                                        <option>Asset</option>
                                                    </select>
                                                </label>
                                                <label className="block text-sm font-semibold text-black">
                                                    Filters (JSON)
                                                    <textarea value={customFilters} onChange={e => setCustomFilters(e.target.value)} placeholder='{"department": "Engineering"}' rows="3" className="mt-1 w-full font-mono text-xs rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:ring-2 focus:ring-orange-100"></textarea>
                                                </label>
                                                <label className="block text-sm font-semibold text-black">
                                                    Fields to Select (Space separated)
                                                    <input type="text" value={customFields} onChange={e => setCustomFields(e.target.value)} placeholder="name empId department" className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:ring-2 focus:ring-orange-100" />
                                                </label>
                                                <button type="submit" disabled={isGenerating} className="w-full rounded-xl bg-black py-3 text-sm font-bold text-white transition hover:bg-neutral-800 shadow-md">
                                                    {isGenerating ? 'Generating...' : 'Run Query'}
                                                </button>
                                                {customResults && customResults.length > 0 && (
                                                    <div className="flex justify-end">
                                                        <ExportMenu 
                                                            data={customResults.map(r => {
                                                                const flat = {};
                                                                Object.entries(r).forEach(([k, v]) => { if (typeof v !== 'object') flat[k] = v; });
                                                                return flat;
                                                            })} 
                                                            filename="custom-report" 
                                                            title="Custom Report" 
                                                        />
                                                    </div>
                                                )}
                                            </form>
                                        </div>
                                        <div className="lg:col-span-2 rounded-2xl bg-slate-900 text-emerald-400 p-4 font-mono text-sm overflow-x-auto h-100">
                                            <div className="flex justify-between items-center mb-2 text-neutral-400 border-b border-slate-700 pb-2">
                                                <span>// Query Result</span>
                                                {customResults && <span>{customResults.length} records</span>}
                                            </div>
                                            <pre className="whitespace-pre-wrap">
                                                {customResults ? JSON.stringify(customResults, null, 2) : '// Select options and run query to see results here...'}
                                            </pre>
                                        </div>
                                    </div>
                                </div>

                                {/* Headcount by Dept */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <div className="flex justify-between items-center mb-6">
                                        <h2 className="text-xl font-black text-black">Headcount by Department</h2>
                                        <ExportMenu 
                                            data={deptHeadcount.map(d => ({ Department: d._id || 'Unassigned', Count: d.count }))} 
                                            filename="headcount-by-dept" 
                                            title="Headcount by Department" 
                                        />
                                    </div>
                                    <div className="space-y-4">
                                        {deptHeadcount.length === 0 ? (
                                            <p className="text-sm text-neutral-500">No departmental data available.</p>
                                        ) : (
                                            deptHeadcount.map(dept => {
                                                const max = Math.max(...deptHeadcount.map(d => d.count));
                                                const percentage = (dept.count / max) * 100;
                                                return (
                                                    <div key={dept._id || 'Unassigned'} className="space-y-2">
                                                        <div className="flex justify-between text-sm font-semibold text-black">
                                                            <span>{dept._id || 'Unassigned'}</span>
                                                            <span>{dept.count}</span>
                                                        </div>
                                                        <div className="h-2 w-full rounded-full bg-neutral-50 overflow-hidden">
                                                            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>

                                {/* Expenses by Category */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <div className="flex justify-between items-center mb-6">
                                        <h2 className="text-xl font-black text-black">Expenses by Category</h2>
                                        <ExportMenu 
                                            data={expensesByCategory.map(e => ({ Category: e._id, 'Total Amount': e.totalAmount }))} 
                                            filename="expenses-by-category" 
                                            title="Expenses by Category" 
                                        />
                                    </div>
                                    <div className="space-y-4">
                                        {expensesByCategory.length === 0 ? (
                                            <p className="text-sm text-neutral-500">No expense data available.</p>
                                        ) : (
                                            expensesByCategory.map(exp => {
                                                const max = Math.max(...expensesByCategory.map(e => e.totalAmount));
                                                const percentage = (exp.totalAmount / max) * 100;
                                                return (
                                                    <div key={exp._id} className="space-y-2">
                                                        <div className="flex justify-between text-sm font-semibold text-black">
                                                            <span>{exp._id}</span>
                                                            <span>₹{exp.totalAmount.toLocaleString()}</span>
                                                        </div>
                                                        <div className="h-2 w-full rounded-full bg-neutral-50 overflow-hidden">
                                                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* ── TAB: Attrition Report ─────────────────────────────────── */}
                    {activeTab === 'attrition' && (
                        <div className="space-y-6">
                            {attritionLoading ? (
                                <p className="text-center text-neutral-500 py-12">Loading attrition data...</p>
                            ) : attritionData ? (
                                <>
                                    {/* Stat Cards */}
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Attrition Rate</p>
                                            <p className="mt-2 text-5xl font-black text-rose-600">{attritionData.attritionRate}%</p>
                                            <p className="mt-1 text-xs text-neutral-400">Last 12 months</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Total Exits</p>
                                            <p className="mt-2 text-4xl font-black text-red-500">{attritionData.totalExits}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Headcount Start</p>
                                            <p className="mt-2 text-4xl font-black text-orange-500">{attritionData.totalAtStart}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Current Headcount</p>
                                            <p className="mt-2 text-4xl font-black text-emerald-600">{attritionData.currentHeadcount}</p>
                                        </div>
                                    </div>

                                    {/* Monthly Table */}
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                        <div className="flex justify-between items-center mb-6">
                                            <h2 className="text-xl font-black text-black">Monthly Attrition Breakdown</h2>
                                            <ExportMenu data={attritionData.monthly} filename="attrition-report" title="Monthly Attrition Breakdown" />
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm text-neutral-600">
                                                <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                    <tr>
                                                        <th className="px-4 py-3 rounded-tl-xl">Month</th>
                                                        <th className="px-4 py-3">Exits</th>
                                                        <th className="px-4 py-3">Joinings</th>
                                                        <th className="px-4 py-3 rounded-tr-xl">Net Change</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {attritionData.monthly.map((row, idx) => (
                                                        <tr key={idx} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                            <td className="px-4 py-3 font-semibold text-black">{row.month}</td>
                                                            <td className="px-4 py-3">
                                                                <span className={`font-bold ${row.exits > 0 ? 'text-red-600' : 'text-neutral-400'}`}>{row.exits}</span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className={`font-bold ${row.joinings > 0 ? 'text-emerald-600' : 'text-neutral-400'}`}>{row.joinings}</span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className={`font-bold ${row.netChange >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                                    {row.netChange >= 0 ? '+' : ''}{row.netChange}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <p className="text-center text-neutral-400 py-12">No attrition data available.</p>
                            )}
                        </div>
                    )}

                    {/* ── TAB: Training Report ──────────────────────────────────── */}
                    {activeTab === 'training' && (
                        <div className="space-y-6">
                            {trainingLoading ? (
                                <p className="text-center text-neutral-500 py-12">Loading training data...</p>
                            ) : trainingData ? (
                                <>
                                    {/* Stat Cards */}
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Total Assignments</p>
                                            <p className="mt-2 text-4xl font-black text-orange-500">{trainingData.total}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Completed</p>
                                            <p className="mt-2 text-4xl font-black text-emerald-600">{trainingData.completedCount}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">In Progress</p>
                                            <p className="mt-2 text-4xl font-black text-amber-500">{trainingData.inProgressCount}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Not Started</p>
                                            <p className="mt-2 text-4xl font-black text-neutral-500">{trainingData.notStartedCount}</p>
                                        </div>
                                    </div>

                                    {/* Overall Completion Bar */}
                                    {trainingData.total > 0 && (
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                            <h2 className="text-xl font-black text-black mb-4">Overall Completion Rate</h2>
                                            <div className="flex items-center gap-4">
                                                <div className="flex-1 h-4 rounded-full bg-neutral-50 overflow-hidden">
                                                    <div className="h-full bg-emerald-500 rounded-full transition-all"
                                                        style={{ width: `${(trainingData.completedCount / trainingData.total * 100).toFixed(0)}%` }}></div>
                                                </div>
                                                <span className="text-2xl font-black text-emerald-600">
                                                    {(trainingData.completedCount / trainingData.total * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Department-wise Table */}
                                    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                        <div className="flex justify-between items-center mb-6">
                                            <h2 className="text-xl font-black text-black">Department-wise Completion</h2>
                                            <ExportMenu 
                                                data={trainingData.deptWise.map(d => ({
                                                    Department: d.dept, Total: d.total, Completed: d.completed, 'Completion Rate (%)': d.completionRate
                                                }))} 
                                                filename="training-completion-report" 
                                                title="Department-wise Training Completion" 
                                            />
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm text-neutral-600">
                                                <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                    <tr>
                                                        <th className="px-4 py-3 rounded-tl-xl">Department</th>
                                                        <th className="px-4 py-3">Total</th>
                                                        <th className="px-4 py-3">Completed</th>
                                                        <th className="px-4 py-3 rounded-tr-xl">Completion Rate</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {trainingData.deptWise.length === 0 ? (
                                                        <tr><td colSpan="4" className="px-4 py-8 text-center text-neutral-500">No training data available.</td></tr>
                                                    ) : (
                                                        trainingData.deptWise.map((dept, idx) => (
                                                            <tr key={idx} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                                <td className="px-4 py-3 font-bold text-black">{dept.dept}</td>
                                                                <td className="px-4 py-3">{dept.total}</td>
                                                                <td className="px-4 py-3 text-emerald-600 font-semibold">{dept.completed}</td>
                                                                <td className="px-4 py-3">
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="flex-1 h-2 rounded-full bg-neutral-50 overflow-hidden">
                                                                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${dept.completionRate}%` }}></div>
                                                                        </div>
                                                                        <span className="text-xs font-bold text-emerald-600">{dept.completionRate}%</span>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <p className="text-center text-neutral-400 py-12">No training data available.</p>
                            )}
                        </div>
                    )}

                    {/* ── TAB: Recruitment Report ───────────────────────────────── */}
                    {activeTab === 'recruitment' && (
                        <div className="space-y-6">
                            {recruitmentLoading ? (
                                <p className="text-center text-neutral-500 py-12">Loading recruitment data...</p>
                            ) : recruitmentData ? (
                                <>
                                    {/* Stat Cards */}
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Total Jobs Posted</p>
                                            <p className="mt-2 text-4xl font-black text-orange-500">{recruitmentData.totalJobs}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Total Applicants</p>
                                            <p className="mt-2 text-4xl font-black text-black">{recruitmentData.totalApplications}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Hired</p>
                                            <p className="mt-2 text-4xl font-black text-emerald-600">{recruitmentData.hired}</p>
                                        </div>
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm text-center">
                                            <p className="text-xs uppercase tracking-widest text-neutral-500 font-bold">Rejected</p>
                                            <p className="mt-2 text-4xl font-black text-red-500">{recruitmentData.rejected}</p>
                                        </div>
                                    </div>

                                    {/* Status Breakdown */}
                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                            <div className="flex justify-between items-center mb-6">
                                                <h2 className="text-xl font-black text-black">Application Status Breakdown</h2>
                                                <ExportMenu 
                                                    data={recruitmentData.statusBreakdown} 
                                                    filename="application-status-breakdown" 
                                                    title="Application Status Breakdown" 
                                                />
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm text-neutral-600">
                                                    <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                        <tr>
                                                            <th className="px-4 py-3 rounded-tl-xl">Status</th>
                                                            <th className="px-4 py-3 rounded-tr-xl">Count</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {recruitmentData.statusBreakdown.length === 0 ? (
                                                            <tr><td colSpan="2" className="px-4 py-6 text-center text-neutral-500">No data.</td></tr>
                                                        ) : (
                                                            recruitmentData.statusBreakdown.map((row, idx) => {
                                                                const colorMap = {
                                                                    Applied: 'bg-rose-100 text-rose-700',
                                                                    Shortlisted: 'bg-amber-100 text-amber-700',
                                                                    Interviewing: 'bg-purple-100 text-purple-700',
                                                                    Offered: 'bg-rose-100 text-rose-700',
                                                                    Hired: 'bg-emerald-100 text-emerald-700',
                                                                    Rejected: 'bg-red-100 text-red-700',
                                                                };
                                                                return (
                                                                    <tr key={idx} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                                        <td className="px-4 py-3">
                                                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${colorMap[row.status] || 'bg-neutral-50 text-black'}`}>{row.status}</span>
                                                                        </td>
                                                                        <td className="px-4 py-3 font-bold text-black">{row.count}</td>
                                                                    </tr>
                                                                );
                                                            })
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Top Hiring Roles */}
                                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                            <h2 className="text-xl font-black text-black mb-6">Top Hiring Roles</h2>
                                            {recruitmentData.topHiringDepts.length === 0 ? (
                                                <p className="text-sm text-neutral-500">No hiring data available yet.</p>
                                            ) : (
                                                <div className="space-y-4">
                                                    {recruitmentData.topHiringDepts.map((item, idx) => {
                                                        const max = Math.max(...recruitmentData.topHiringDepts.map(d => d.count));
                                                        return (
                                                            <div key={idx} className="space-y-1">
                                                                <div className="flex justify-between text-sm font-semibold text-black">
                                                                    <span>{item.role}</span>
                                                                    <span>{item.count} hired</span>
                                                                </div>
                                                                <div className="h-2 w-full rounded-full bg-neutral-50 overflow-hidden">
                                                                    <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(item.count / max) * 100}%` }}></div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <p className="text-center text-neutral-400 py-12">No recruitment data available.</p>
                            )}
                        </div>
                    )}

                </div>
            </main>
        </div>
    );
}
