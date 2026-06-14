import { useEffect, useState, useRef } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// ─── Common Indian Labour Laws pre-populated list ─────────────────────────────
const DEFAULT_LABOUR_LAWS = [
    { law: 'Minimum Wages Act, 1948', description: 'Fixes minimum rates of wages for scheduled employments.', frequency: 'Annual' },
    { law: 'Provident Fund (EPF) Act, 1952', description: 'Mandatory PF contribution of 12% by employer & employee.', frequency: 'Monthly' },
    { law: 'ESI Act, 1948', description: 'Employees State Insurance for healthcare & sick benefits.', frequency: 'Monthly' },
    { law: 'Factories Act, 1948', description: 'Governs health, safety, welfare & working hours in factories.', frequency: 'Annual' },
    { law: 'Maternity Benefit Act, 1961', description: '26 weeks paid maternity leave & other benefits.', frequency: 'As Applicable' },
    { law: 'Payment of Gratuity Act, 1972', description: 'Gratuity to employees completing 5+ years of service.', frequency: 'As Applicable' },
    { law: 'Payment of Bonus Act, 1965', description: 'Annual bonus payment to eligible employees.', frequency: 'Annual' },
    { law: 'Industrial Disputes Act, 1947', description: 'Investigation & settlement of industrial disputes.', frequency: 'As Applicable' },
    { law: 'Contract Labour Act, 1970', description: 'Regulation & abolition of contract labour in establishments.', frequency: 'Annual' },
    { law: 'Professional Tax', description: 'State-level tax deducted from employee salaries.', frequency: 'Monthly' },
    { law: 'Payment of Wages Act, 1936', description: 'Timely payment of wages to employees.', frequency: 'Monthly' },
    { law: 'Equal Remuneration Act, 1976', description: 'Equal pay for equal work regardless of gender.', frequency: 'Annual' },
];

// ─── CSV download helper ──────────────────────────────────────────────────────
const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) return toast.warn('No data to export');
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(r => Object.values(r).map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename + '.csv'; a.click();
    URL.revokeObjectURL(url);
};

export default function ComplianceManagement() {
    const [activeTab, setActiveTab] = useState('calendar'); // calendar | labour | gratuity | documents
    const token = localStorage.getItem('authToken');

    // ── Compliance Calendar (existing) ────────────────────────────────────────
    const [records, setRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [form, setForm] = useState({
        type: 'Provident Fund (PF)', title: '', description: '', dueDate: '', status: 'Pending', amountPaid: 0, penalty: 0
    });

    useEffect(() => { fetchRecords(); }, []);

    async function fetchRecords() {
        try {
            const res = await fetch('/api/compliance', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setRecords(await res.json());
        } catch { toast.error('Failed to load compliance records'); }
    };

    async function handleSubmit(e) {
        e.preventDefault(); setIsLoading(true);
        try {
            const res = await fetch('/api/compliance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(form)
            });
            if (!res.ok) throw new Error('Failed to save record');
            const newRecord = await res.json();
            setRecords([...records, newRecord].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)));
            setForm({ type: 'Provident Fund (PF)', title: '', description: '', dueDate: '', status: 'Pending', amountPaid: 0, penalty: 0 });
            toast.success('Compliance record saved!');
        } catch (err) { toast.error(err.message); } finally { setIsLoading(false); }
    };

    async function handleMarkFiled(id) {
        try {
            const res = await fetch(`/api/compliance/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: 'Filed', filingDate: new Date() })
            });
            if (!res.ok) throw new Error('Failed to update status');
            const updated = await res.json();
            setRecords(records.map(r => r._id === id ? updated : r));
            toast.success('Marked as Filed');
        } catch (err) { toast.error(err.message); }
    };

    // ── Labour Laws ───────────────────────────────────────────────────────────
    const [labourLaws, setLabourLaws] = useState([]);
    const [llLoading, setLlLoading] = useState(false);
    const [editingLaw, setEditingLaw] = useState(null); // holds the law being edited inline
    const [llForm, setLlForm] = useState({ status: 'Compliant', lastChecked: '', nextDueDate: '', notes: '' });

    useEffect(() => { if (activeTab === 'labour') fetchLabourLaws(); }, [activeTab]);

    async function fetchLabourLaws() {
        try {
            const res = await fetch('/api/compliance/labour-laws', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const saved = await res.json();
                // Merge: for default laws not yet in DB, show them with 'Review Required'
                const merged = DEFAULT_LABOUR_LAWS.map(dl => {
                    const found = saved.find(s => s.law === dl.law);
                    return found || { ...dl, status: 'Review Required', lastChecked: null, nextDueDate: null, notes: '', _id: null };
                });
                // Append any extra laws that were user-created
                saved.forEach(s => {
                    if (!DEFAULT_LABOUR_LAWS.find(dl => dl.law === s.law)) merged.push(s);
                });
                setLabourLaws(merged);
            }
        } catch { toast.error('Failed to load labour laws'); }
    };

    const openEditLaw = (law) => {
        setEditingLaw(law.law);
        setLlForm({
            status: law.status || 'Review Required',
            lastChecked: law.lastChecked ? law.lastChecked.split('T')[0] : '',
            nextDueDate: law.nextDueDate ? law.nextDueDate.split('T')[0] : '',
            notes: law.notes || ''
        });
    };

    async function saveLabourLaw(law) {
        setLlLoading(true);
        try {
            const res = await fetch('/api/compliance/labour-laws', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    law: law.law,
                    description: law.description,
                    frequency: law.frequency,
                    status: llForm.status,
                    lastChecked: llForm.lastChecked || null,
                    nextDueDate: llForm.nextDueDate || null,
                    notes: llForm.notes
                })
            });
            if (!res.ok) throw new Error('Failed to save');
            toast.success('Labour law status updated!');
            setEditingLaw(null);
            fetchLabourLaws();
        } catch (err) { toast.error(err.message); } finally { setLlLoading(false); }
    };

    const statusBadge = (status) => {
        if (status === 'Compliant') return 'bg-emerald-100 text-emerald-700';
        if (status === 'Non-Compliant') return 'bg-red-100 text-red-700';
        return 'bg-amber-100 text-amber-700';
    };

    // ── Gratuity Report ───────────────────────────────────────────────────────
    const [gratuityData, setGratuityData] = useState([]);
    const [gratuityLoading, setGratuityLoading] = useState(false);

    useEffect(() => { if (activeTab === 'gratuity') fetchGratuity(); }, [activeTab]);

    async function fetchGratuity() {
        setGratuityLoading(true);
        try {
            const res = await fetch('/api/compliance/gratuity-report', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setGratuityData(await res.json());
        } catch { toast.error('Failed to load gratuity report'); } finally { setGratuityLoading(false); }
    };

    const eligibleEmployees = gratuityData.filter(e => e.eligible);
    const totalGratuity = eligibleEmployees.reduce((s, e) => s + e.gratuityAmount, 0);

    // ── Compliance Documents ───────────────────────────────────────────────────
    const [compDocs, setCompDocs] = useState([]);
    const [docUploading, setDocUploading] = useState(false);
    const [docForm, setDocForm] = useState({ title: '', category: 'Labour', expiryDate: '' });
    const fileInputRef = useRef(null);

    useEffect(() => { if (activeTab === 'documents') fetchDocs(); }, [activeTab]);

    async function fetchDocs() {
        try {
            const res = await fetch('/api/compliance/documents', { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setCompDocs(await res.json());
        } catch { toast.error('Failed to load documents'); }
    };

    async function handleDocUpload(e) {
        e.preventDefault();
        if (!fileInputRef.current?.files[0]) return toast.warn('Please select a file');
        setDocUploading(true);
        const fd = new FormData();
        fd.append('file', fileInputRef.current.files[0]);
        fd.append('title', docForm.title);
        fd.append('category', docForm.category);
        fd.append('expiryDate', docForm.expiryDate);
        try {
            const res = await fetch('/api/compliance/documents', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: fd
            });
            if (!res.ok) throw new Error('Upload failed');
            const saved = await res.json();
            setCompDocs([saved, ...compDocs]);
            setDocForm({ title: '', category: 'Labour', expiryDate: '' });
            if (fileInputRef.current) fileInputRef.current.value = '';
            toast.success('Document uploaded successfully!');
        } catch (err) { toast.error(err.message); } finally { setDocUploading(false); }
    };

    async function handleDocDelete(id) {
        if (!window.confirm('Delete this document?')) return;
        try {
            const res = await fetch(`/api/compliance/documents/${id}`, {
                method: 'DELETE', headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Delete failed');
            setCompDocs(compDocs.filter(d => d._id !== id));
            toast.success('Document deleted');
        } catch (err) { toast.error(err.message); }
    };

    const handleDocDownload = (id) => {
        window.open(`/api/compliance/documents/${id}/download?token=${token}`, '_blank');
    };

    const TABS = [
        { id: 'calendar', label: <><span role="img" aria-label="calendar">📅</span> Compliance Calendar</> },
        { id: 'labour', label: <><span role="img" aria-label="scales">⚖️</span> Labour Laws</> },
        { id: 'gratuity', label: <><span role="img" aria-label="money bag">💰</span> Gratuity Report</> },
        { id: 'documents', label: <><span role="img" aria-label="file folder">📁</span> Documents</> },
    ];

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">

                    {/* Header */}
                    <section className="overflow-hidden rounded-[32px] bg-gradient-to-r from-teal-900 via-rose-800 to-teal-700 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,_0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-rose-100">
                                    <span role="img" aria-label="scales">⚖️</span> Legal & Statutory
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Compliance Management</h1>
                                <p className="max-w-2xl text-rose-50 text-lg">Track statutory obligations, manage PF, ESI, Professional Tax, and ensure timely filings.</p>
                                {/* Tab Buttons */}
                                <div className="flex flex-wrap gap-2 mt-4">
                                    {TABS.map(t => (
                                        <button key={t.id} onClick={() => setActiveTab(t.id)}
                                            className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${activeTab === t.id ? 'bg-white text-teal-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}>
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="grid grid-cols-2 gap-4 w-full">
                                    <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                        <p className="text-xs uppercase tracking-widest text-rose-100">Pending</p>
                                        <p className="mt-2 text-3xl font-black text-white">{records.filter(r => r.status === 'Pending' && new Date(r.dueDate) >= new Date()).length}</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                        <p className="text-xs uppercase tracking-widest text-red-200">Overdue</p>
                                        <p className="mt-2 text-3xl font-black text-red-300">{records.filter(r => r.status === 'Overdue' || (r.status === 'Pending' && new Date(r.dueDate) < new Date())).length}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ── TAB: Compliance Calendar ────────────────────────────── */}
                    {activeTab === 'calendar' && (
                        <>
                            {/* Statutory Summary Cards */}
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {[
                                    { label: 'Total PF Contributions', type: 'Provident Fund (PF)', color: 'text-rose-700' },
                                    { label: 'Total ESI Paid', type: 'ESI', color: 'text-rose-700' },
                                    { label: 'Professional Tax', type: 'Professional Tax', color: 'text-rose-700' },
                                    { label: 'TDS / Income Tax', type: 'TDS / Income Tax', color: 'text-rose-700' },
                                ].map(card => (
                                    <div key={card.type} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                                        <p className="text-xs uppercase font-bold text-neutral-500">{card.label}</p>
                                        <p className={`text-2xl font-black ${card.color} mt-1`}>
                                            ₹{records.filter(r => r.type === card.type && r.status === 'Filed').reduce((acc, curr) => acc + curr.amountPaid, 0).toLocaleString()}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="grid gap-6 lg:grid-cols-[1fr,_2fr]">
                                {/* Form */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                    <h2 className="text-xl font-black text-black mb-4">Add Compliance Task</h2>
                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Statutory Type
                                            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100">
                                                <option>Provident Fund (PF)</option>
                                                <option>ESI</option>
                                                <option>Professional Tax</option>
                                                <option>TDS / Income Tax</option>
                                                <option>Labour Law</option>
                                                <option>Gratuity</option>
                                                <option>Other</option>
                                            </select>
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Title / Reference
                                            <input type="text" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" placeholder="e.g., PF Returns July 2026" />
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Due Date
                                            <input type="date" required value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Amount (₹)
                                                <input type="number" value={form.amountPaid} onChange={e => setForm({ ...form, amountPaid: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                Status
                                                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                                    <option>Pending</option>
                                                    <option>Filed</option>
                                                    <option>Overdue</option>
                                                </select>
                                            </label>
                                        </div>
                                        <button type="submit" disabled={isLoading} className="w-full rounded-full bg-rose-700 py-3 text-sm font-bold text-white transition hover:bg-rose-800">
                                            {isLoading ? 'Saving...' : 'Add Record'}
                                        </button>
                                    </form>
                                </div>

                                {/* Table */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-6">Compliance Calendar</h2>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm text-neutral-600">
                                            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                <tr>
                                                    <th className="px-4 py-3 rounded-tl-xl">Type & Title</th>
                                                    <th className="px-4 py-3">Due Date</th>
                                                    <th className="px-4 py-3">Amount</th>
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {records.length === 0 ? (
                                                    <tr><td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No records found.</td></tr>
                                                ) : (
                                                    records.map(record => {
                                                        const isOverdue = record.status === 'Pending' && new Date(record.dueDate) < new Date();
                                                        const displayStatus = isOverdue ? 'Overdue' : record.status;
                                                        return (
                                                            <tr key={record._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                                <td className="px-4 py-3">
                                                                    <p className="font-bold text-black">{record.title}</p>
                                                                    <p className="text-xs text-neutral-500">{record.type}</p>
                                                                </td>
                                                                <td className="px-4 py-3 font-medium">
                                                                    <span className={isOverdue ? 'text-red-600' : ''}>{new Date(record.dueDate).toLocaleDateString()}</span>
                                                                </td>
                                                                <td className="px-4 py-3">₹{record.amountPaid.toLocaleString()}</td>
                                                                <td className="px-4 py-3">
                                                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${displayStatus === 'Filed' ? 'bg-emerald-100 text-emerald-700' : displayStatus === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                                                        {displayStatus}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    {record.status !== 'Filed' && (
                                                                        <button onClick={() => handleMarkFiled(record._id)} className="px-3 py-1 bg-rose-700 text-white rounded text-xs font-bold hover:bg-rose-800">Mark Filed</button>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* ── TAB: Labour Laws ─────────────────────────────────────── */}
                    {activeTab === 'labour' && (
                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-black text-black">Labour Law Compliance Checklist</h2>
                                <div className="flex gap-2 text-xs font-bold">
                                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700">{labourLaws.filter(l => l.status === 'Compliant').length} Compliant</span>
                                    <span className="px-3 py-1 rounded-full bg-red-100 text-red-700">{labourLaws.filter(l => l.status === 'Non-Compliant').length} Non-Compliant</span>
                                    <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700">{labourLaws.filter(l => l.status === 'Review Required').length} Review Required</span>
                                </div>
                            </div>
                            <div className="space-y-4">
                                {labourLaws.map((law, idx) => (
                                    <div key={idx} className="rounded-2xl border border-neutral-100 bg-neutral-50 p-5">
                                        <div className="flex flex-wrap justify-between items-start gap-3">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <h3 className="font-bold text-black">{law.law}</h3>
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusBadge(law.status)}`}>{law.status}</span>
                                                </div>
                                                <p className="text-sm text-neutral-500">{law.description}</p>
                                                <div className="flex gap-4 mt-2 text-xs text-neutral-500">
                                                    <span><span role="img" aria-label="wrench">🔧</span> {law.frequency}</span>
                                                    {law.lastChecked && <span><span role="img" aria-label="checkmark">✅</span> Last checked: {new Date(law.lastChecked).toLocaleDateString()}</span>}
                                                    {law.nextDueDate && <span><span role="img" aria-label="calendar">📅</span> Next due: {new Date(law.nextDueDate).toLocaleDateString()}</span>}
                                                </div>
                                                {law.notes && <p className="text-xs text-neutral-400 mt-1 italic">Notes: {law.notes}</p>}
                                            </div>
                                            <button onClick={() => editingLaw === law.law ? setEditingLaw(null) : openEditLaw(law)}
                                                className="flex-shrink-0 px-3 py-1.5 bg-rose-700 text-white rounded-lg text-xs font-bold hover:bg-rose-800">
                                                {editingLaw === law.law ? 'Cancel' : 'Update Status'}
                                            </button>
                                        </div>

                                        {/* Inline edit panel */}
                                        {editingLaw === law.law && (
                                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-neutral-200 pt-4">
                                                <label className="block text-xs font-semibold text-black">
                                                    Status
                                                    <select value={llForm.status} onChange={e => setLlForm({ ...llForm, status: e.target.value })} className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-1.5 outline-none text-sm">
                                                        <option>Compliant</option>
                                                        <option>Non-Compliant</option>
                                                        <option>Review Required</option>
                                                    </select>
                                                </label>
                                                <label className="block text-xs font-semibold text-black">
                                                    Last Checked
                                                    <input type="date" value={llForm.lastChecked} onChange={e => setLlForm({ ...llForm, lastChecked: e.target.value })} className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-1.5 outline-none text-sm" />
                                                </label>
                                                <label className="block text-xs font-semibold text-black">
                                                    Next Due Date
                                                    <input type="date" value={llForm.nextDueDate} onChange={e => setLlForm({ ...llForm, nextDueDate: e.target.value })} className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-1.5 outline-none text-sm" />
                                                </label>
                                                <label className="block text-xs font-semibold text-black">
                                                    Notes
                                                    <input type="text" value={llForm.notes} onChange={e => setLlForm({ ...llForm, notes: e.target.value })} className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-1.5 outline-none text-sm" placeholder="Add notes..." />
                                                </label>
                                                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                                                    <button onClick={() => saveLabourLaw(law)} disabled={llLoading}
                                                        className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700">
                                                        {llLoading ? 'Saving...' : 'Save'}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── TAB: Gratuity Report ──────────────────────────────────── */}
                    {activeTab === 'gratuity' && (
                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-xl font-black text-black">Gratuity Liability Report</h2>
                                    <p className="text-sm text-neutral-500 mt-1">Gratuity liability estimation for all active employees.</p>
                                </div>
                                <button onClick={() => downloadCSV(gratuityData.map(e => ({
                                    Name: e.name, EmpID: e.empId, Department: e.department,
                                    'Years of Service': e.yearsOfService, 'Last Salary (₹)': e.lastSalary,
                                    'Gratuity Amount (₹)': e.gratuityAmount,
                                    'Eligible': e.eligible ? 'Yes' : 'No'
                                })), 'gratuity-report')}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 flex items-center gap-2">
                                    <span role="img" aria-hidden="true">⬇️</span> Export CSV
                                </button>
                            </div>

                            {gratuityLoading ? (
                                <p className="text-center text-neutral-500 py-8">Loading gratuity data...</p>
                            ) : (
                                <>
                                    {/* Summary cards */}
                                    <div className="grid gap-4 sm:grid-cols-3 mb-6">
                                        <div className="rounded-2xl bg-emerald-50 p-4 text-center">
                                            <p className="text-xs uppercase font-bold text-emerald-700">Eligible Employees</p>
                                            <p className="text-3xl font-black text-emerald-600 mt-1">{eligibleEmployees.length}</p>
                                        </div>
                                        <div className="rounded-2xl bg-rose-50 p-4 text-center">
                                            <p className="text-xs uppercase font-bold text-rose-700">Total Gratuity Liability</p>
                                            <p className="text-3xl font-black text-rose-600 mt-1">₹{totalGratuity.toLocaleString()}</p>
                                        </div>
                                        <div className="rounded-2xl bg-neutral-50 p-4 text-center">
                                            <p className="text-xs uppercase font-bold text-black">Total Employees</p>
                                            <p className="text-3xl font-black text-neutral-600 mt-1">{gratuityData.length}</p>
                                        </div>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm text-neutral-600">
                                            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                                <tr>
                                                    <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                    <th className="px-4 py-3">Department</th>
                                                    <th className="px-4 py-3">Years of Service</th>
                                                    <th className="px-4 py-3">Last Salary (₹)</th>
                                                    <th className="px-4 py-3">Gratuity Amount (₹)</th>
                                                    <th className="px-4 py-3 rounded-tr-xl">Eligible</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {gratuityData.length === 0 ? (
                                                    <tr><td colSpan="6" className="px-4 py-8 text-center text-neutral-500">No employee data found.</td></tr>
                                                ) : (
                                                    gratuityData.map((emp, idx) => (
                                                        <tr key={idx} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                            <td className="px-4 py-3">
                                                                <p className="font-bold text-black">{emp.name}</p>
                                                                <p className="text-xs text-neutral-500">{emp.empId}</p>
                                                            </td>
                                                            <td className="px-4 py-3">{emp.department}</td>
                                                            <td className="px-4 py-3 font-semibold">{emp.yearsOfService} yrs</td>
                                                            <td className="px-4 py-3">₹{emp.lastSalary.toLocaleString()}</td>
                                                            <td className="px-4 py-3 font-bold text-emerald-700">
                                                                ₹{emp.gratuityAmount.toLocaleString()}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${emp.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-50 text-neutral-500'}`}>
                                                                    {emp.eligible ? 'Yes' : 'No'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                            {eligibleEmployees.length > 0 && (
                                                <tfoot>
                                                    <tr className="bg-neutral-50 font-black text-black">
                                                        <td colSpan="4" className="px-4 py-3 rounded-bl-xl">Total Gratuity Liability</td>
                                                        <td className="px-4 py-3 text-emerald-700">₹{totalGratuity.toLocaleString()}</td>
                                                        <td className="px-4 py-3 rounded-br-xl"></td>
                                                    </tr>
                                                </tfoot>
                                            )}
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* ── TAB: Compliance Documents ─────────────────────────────── */}
                    {activeTab === 'documents' && (
                        <div className="grid gap-6 lg:grid-cols-[1fr,_2fr]">
                            {/* Upload Form */}
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-black mb-4">Upload Document</h2>
                                <form onSubmit={handleDocUpload} className="space-y-4">
                                    <label className="block text-sm font-semibold text-black">
                                        Document Title
                                        <input type="text" required value={docForm.title} onChange={e => setDocForm({ ...docForm, title: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-rose-500" placeholder="e.g., PF Registration Certificate" />
                                    </label>
                                    <label className="block text-sm font-semibold text-black">
                                        Category
                                        <select value={docForm.category} onChange={e => setDocForm({ ...docForm, category: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                            <option>Labour</option>
                                            <option>PF / ESI</option>
                                            <option>Tax</option>
                                            <option>Factory / Shop</option>
                                            <option>Gratuity</option>
                                            <option>Certificates</option>
                                            <option>Other</option>
                                        </select>
                                    </label>
                                    <label className="block text-sm font-semibold text-black">
                                        Expiry Date (optional)
                                        <input type="date" value={docForm.expiryDate} onChange={e => setDocForm({ ...docForm, expiryDate: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                    </label>
                                    <label className="block text-sm font-semibold text-black">
                                        File
                                        <input type="file" ref={fileInputRef} required className="mt-1 w-full text-sm text-neutral-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100" />
                                    </label>
                                    <button type="submit" disabled={docUploading} className="w-full rounded-full bg-rose-700 py-3 text-sm font-bold text-white hover:bg-rose-800 flex justify-center items-center gap-2">
                                        {docUploading ? 'Uploading...' : <><span role="img" aria-hidden="true">⬆️</span> Upload Document</>}
                                    </button>
                                </form>
                            </div>

                            {/* Documents Table */}
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                <h2 className="text-xl font-black text-black mb-6">Compliance Documents</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Title</th>
                                                <th className="px-4 py-3">Category</th>
                                                <th className="px-4 py-3">Uploaded</th>
                                                <th className="px-4 py-3">Expiry</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {compDocs.length === 0 ? (
                                                <tr><td colSpan="5" className="px-4 py-8 text-center text-neutral-500">No documents uploaded yet.</td></tr>
                                            ) : (
                                                compDocs.map(doc => {
                                                    const isExpired = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                                                    return (
                                                        <tr key={doc._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                            <td className="px-4 py-3">
                                                                <p className="font-bold text-black">{doc.title}</p>
                                                                <p className="text-xs text-neutral-500">{doc.uploadedBy?.name || 'Admin'}</p>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className="px-2 py-1 bg-neutral-50 text-neutral-600 rounded-full text-xs font-bold">{doc.category}</span>
                                                            </td>
                                                            <td className="px-4 py-3 text-xs">{new Date(doc.createdAt).toLocaleDateString()}</td>
                                                            <td className="px-4 py-3 text-xs">
                                                                {doc.expiryDate ? (
                                                                    <span className={`px-2 py-1 rounded-full font-bold text-xs ${isExpired ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                                        {new Date(doc.expiryDate).toLocaleDateString()}
                                                                    </span>
                                                                ) : '—'}
                                                            </td>
                                                            <td className="px-4 py-3 flex gap-2">
                                                                <button onClick={() => handleDocDownload(doc._id)} className="px-3 py-1 bg-rose-600 text-white rounded text-xs font-bold hover:bg-rose-700 flex items-center gap-1">
                                                                    <span role="img" aria-hidden="true">⬇️</span> Download
                                                                </button>
                                                                <button onClick={() => handleDocDelete(doc._id)} className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-bold hover:bg-red-200" aria-label="Delete document">
                                                                    <span role="img" aria-hidden="true">🗑️</span>
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </main>
        </div>
    );
}