import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const ACCESS_LEVELS = ['Public', 'HR Only', 'Admin Only'];

const accessBadge = (level) => {
    if (level === 'Public') return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
    if (level === 'Admin Only') return 'bg-red-100 text-red-700 border border-red-200';
    return 'bg-amber-100 text-amber-700 border border-amber-200'; // HR Only
};

// ─────────────────────────────────────────────
// Version History Modal (E4)
// ─────────────────────────────────────────────
function VersionHistoryModal({ doc, onClose }) {
    const [versions, setVersions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const token = localStorage.getItem('authToken');

    useEffect(() => {
        async function fetchVersions() {
            try {
                const res = await fetch(`/api/documents/employee/${doc._id}/versions`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!res.ok) throw new Error('Failed to load version history');
                const data = await res.json();
                setVersions(data.versions || []);
            } catch (err) {
                toast.error(err.message);
            } finally {
                setIsLoading(false);
            }
        };
        fetchVersions();
    }, [doc._id]);

    return (
        <div className="fixed inset-0 z-150 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="p-5 border-b border-neutral-200 flex justify-between items-center bg-neutral-50">
                    <div>
                        <h3 className="font-black text-lg text-black">Version History</h3>
                        <p className="text-xs text-neutral-500 mt-0.5">{doc.title}</p>
                    </div>
                    <button onClick={onClose} className="h-9 w-9 bg-white border border-neutral-200 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-50 font-bold">✖</button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                    {isLoading ? (
                        <div className="text-center py-10 text-neutral-400 text-sm animate-pulse">Loading history...</div>
                    ) : versions.length === 0 ? (
                        <div className="text-center py-10 text-neutral-400 text-sm">No version history available.</div>
                    ) : (
                        <div className="space-y-3">
                            {versions.map((v, idx) => (
                                <div key={idx} className={`rounded-xl border p-4 flex items-start gap-4 ${v._isCurrent ? 'border-rose-200 bg-orange-50' : 'border-neutral-200 bg-neutral-50'}`}>
                                    <div className={`rounded-full w-10 h-10 flex items-center justify-center font-black text-sm shrink-0 ${v._isCurrent ? 'bg-black text-white' : 'bg-slate-200 text-neutral-600'}`}>
                                        v{v.version}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-black text-sm">{v.fileName || v.filePath?.split('/').pop() || 'Document'}</span>
                                            {v._isCurrent && <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-orange-600">Latest</span>}
                                        </div>
                                        <p className="text-xs text-neutral-500 mt-1">
                                            {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Date unknown'}
                                            {v.uploadedBy?.name ? ` • by ${v.uploadedBy.name}` : ''}
                                        </p>
                                        {v.notes && <p className="text-xs italic text-neutral-500 mt-1">"{v.notes}"</p>}
                                    </div>
                                    <div className="shrink-0">
                                        <a
                                            href={v.filePath || v._filePath}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs font-bold text-orange-500 hover:underline px-3 py-1.5 bg-white border border-rose-200 rounded-lg"
                                        >
                                            Download
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-neutral-200 bg-neutral-50 text-center">
                    <p className="text-[10px] text-neutral-400">Version history preserves previous files whenever a document is re-uploaded.</p>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// Main DocumentManagement Component
// ─────────────────────────────────────────────
export default function DocumentManagement() {
    const [activeTab, setActiveTab] = useState('company');
    const [companyDocs, setCompanyDocs] = useState([]);
    const [employeeDocs, setEmployeeDocs] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // E4: Version history modal
    const [historyDoc, setHistoryDoc] = useState(null);

    // Employee doc upload form state
    const [empForm, setEmpForm] = useState({
        employeeId: '',
        title: '',
        type: '',
        fileUrl: '',
        fileName: '',
        expiryDate: '',
        accessLevel: 'HR Only',
        notes: ''
    });
    const [showEmpForm, setShowEmpForm] = useState(false);
    const [empFormLoading, setEmpFormLoading] = useState(false);

    const token = localStorage.getItem('authToken');

    const [documentCategories, setDocumentCategories] = useState([]);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [newCategoryInput, setNewCategoryInput] = useState('');
    const [isSavingCategories, setIsSavingCategories] = useState(false);

    async function fetchCategories() {
        try {
            const res = await fetch('/api/master-data?category=DocumentType', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setDocumentCategories(data);
                if (data.length > 0) {
                    setCompForm(prev => ({ ...prev, category: prev.category || data[0].name }));
                    setEmpForm(prev => ({ ...prev, type: prev.type || data[0].name }));
                }
            }
        } catch (err) {
            console.error("Error loading categories:", err);
        }
    }

    async function handleCategoryAdd(e) {
        if (e) e.preventDefault();
        const val = newCategoryInput.trim();
        if (!val) return;
        
        if (documentCategories.some(cat => cat.name.toLowerCase() === val.toLowerCase())) {
            toast.error('Category already exists');
            return;
        }

        setIsSavingCategories(true);
        try {
            const res = await fetch('/api/master-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    category: 'DocumentType',
                    name: val,
                    isActive: true
                })
            });
            if (res.ok) {
                toast.success('Category added successfully!');
                setNewCategoryInput('');
                await fetchCategories();
            } else {
                const errData = await res.json();
                throw new Error(errData.message || 'Failed to add category');
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSavingCategories(false);
        }
    }

    async function handleCategoryDelete(id, name) {
        const catObj = documentCategories.find(c => c._id === id || c.name === name);
        const isGlobal = !catObj || !catObj.companyId;

        if (isGlobal) {
            if (!confirm('Are you sure you want to remove this global category?')) return;
            try {
                const res = await fetch('/api/master-data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                        category: 'DocumentType',
                        name: name,
                        isActive: false
                    })
                });
                if (res.ok) {
                    toast.success('Category removed successfully!');
                    await fetchCategories();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to remove category');
                }
            } catch (err) {
                toast.error(err.message);
            }
        } else {
            if (!confirm('Are you sure you want to delete this custom category?')) return;
            try {
                const res = await fetch(`/api/master-data/${id}`, {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    toast.success('Category deleted successfully!');
                    await fetchCategories();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to delete category');
                }
            } catch (err) {
                toast.error(err.message);
            }
        }
    }

    useEffect(() => {
        fetchDocs();
        fetchEmployees();
        fetchCategories();
    }, []);

    async function fetchDocs() {
        try {
            const [compRes, empRes] = await Promise.all([
                fetch('/api/documents/company', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/documents/employee', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            if (compRes.ok) setCompanyDocs(await compRes.json());
            if (empRes.ok) setEmployeeDocs(await empRes.json());
        } catch (err) {
            toast.error('Failed to load documents');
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

    const [compForm, setCompForm] = useState({ title: '', description: '', category: 'Policy', fileUrl: '', fileName: '' });
    
    async function handleCompSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/documents/company', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(compForm)
            });
            if (!res.ok) throw new Error('Failed to upload document');
            const newDoc = await res.json();
            setCompanyDocs([...companyDocs, newDoc]);
            setCompForm({ title: '', description: '', category: 'Policy', fileUrl: '', fileName: '' });
            toast.success('Document added successfully!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    // E3 + E4: Employee document upload
    async function handleEmpDocSubmit(e) {
        e.preventDefault();
        setEmpFormLoading(true);
        try {
            const res = await fetch('/api/documents/employee', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(empForm)
            });
            if (!res.ok) throw new Error(await res.text() || 'Failed to upload document');
            const savedDoc = await res.json();
            if (savedDoc._versionUpdated) {
                toast.info('A document of this type already existed — new version saved to history!');
            } else {
                toast.success('Employee document uploaded!');
            }
            setShowEmpForm(false);
            setEmpForm({ employeeId: '', title: '', type: 'ID Proof', fileUrl: '', fileName: '', expiryDate: '', accessLevel: 'HR Only', notes: '' });
            fetchDocs();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setEmpFormLoading(false);
        }
    };

    async function handleStatusChange(docId, status) {
        try {
            const res = await fetch(`/api/documents/employee/${docId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status })
            });
            if (!res.ok) throw new Error('Failed to update status');
            setEmployeeDocs(prev => prev.map(d => d._id === docId ? { ...d, status } : d));
            toast.success(`Document marked as ${status}`);
        } catch (err) {
            toast.error(err.message);
        }
    };

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            {/* Version History Modal */}
            {historyDoc && (
                <VersionHistoryModal doc={historyDoc} onClose={() => setHistoryDoc(null)} />
            )}

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-4xl bg-linear-to-r from-rose-900 via-rose-700 to-rose-600 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-rose-100">
                                    <span>📁</span> Central Repository
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Document Vault</h1>
                                <p className="max-w-2xl text-rose-50 text-lg">Manage corporate policies, handbooks, and employee compliance documents.</p>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-rose-100">Company Files</p>
                                    <p className="mt-2 text-3xl font-black text-white">{companyDocs.length}</p>
                                </div>
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-rose-100">Employee Files</p>
                                    <p className="mt-2 text-3xl font-black text-white">{employeeDocs.length}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Navigation Tabs */}
                    <div className="flex gap-4 border-b border-neutral-200 pb-2">
                        {['company', 'employee'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all rounded-full ${activeTab === tab
                                    ? 'bg-black text-white shadow-md'
                                    : 'text-neutral-500 hover:bg-slate-200'
                                    }`}
                            >
                                {tab === 'company' ? 'Company Documents' : 'Employee Documents'}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="space-y-6">
                        {activeTab === 'company' && (
                            <div className="grid gap-6 lg:grid-cols-[1fr,2fr]">
                                {/* Upload Form */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                    <h2 className="text-xl font-black text-black mb-4">Upload Document</h2>
                                    <form onSubmit={handleCompSubmit} className="space-y-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Document Title
                                            <input
                                                type="text"
                                                required
                                                value={compForm.title}
                                                onChange={e => setCompForm({ ...compForm, title: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-rose-500 focus:ring-2 focus:ring-orange-100"
                                            />
                                        </label>
                                        <label className="block text-sm font-semibold text-black relative">
                                            <div className="flex justify-between items-center">
                                                <span>Category</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCategoryManager(true)}
                                                    className="text-[10px] text-rose-600 hover:underline font-bold"
                                                >
                                                    ⚙ Manage Categories
                                                </button>
                                            </div>
                                            <select
                                                value={compForm.category}
                                                onChange={e => setCompForm({ ...compForm, category: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                            >
                                                {documentCategories.map(cat => (
                                                    <option key={cat._id} value={cat.name}>{cat.name}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            File URL (Simulation)
                                            <input
                                                type="url"
                                                required
                                                value={compForm.fileUrl}
                                                onChange={e => setCompForm({ ...compForm, fileUrl: e.target.value })}
                                                placeholder="https://cloud.storage/file.pdf"
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                            />
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            File Name
                                            <input
                                                type="text"
                                                required
                                                value={compForm.fileName}
                                                onChange={e => setCompForm({ ...compForm, fileName: e.target.value })}
                                                placeholder="file.pdf"
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                            />
                                        </label>
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="w-full rounded-full bg-black py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
                                        >
                                            {isLoading ? 'Uploading...' : 'Publish Document'}
                                        </button>
                                    </form>
                                </div>

                                {/* Documents List */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-6">Company Files</h2>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {companyDocs.length === 0 ? (
                                            <p className="text-sm text-neutral-500 col-span-2">No documents found.</p>
                                        ) : (
                                            companyDocs.map(doc => (
                                                <div key={doc._id} className="flex items-start gap-4 rounded-2xl border border-neutral-100 bg-neutral-50 p-4 hover:shadow-md transition">
                                                    <div className="shrink-0 text-3xl">📄</div>
                                                    <div className="flex-1">
                                                        <h3 className="font-bold text-black line-clamp-1">{doc.title}</h3>
                                                        <p className="text-xs text-neutral-500 mt-1">{doc.category} • v{doc.version}</p>
                                                        <div className="mt-3 flex gap-2">
                                                            <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-orange-500 hover:underline">Download</a>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'employee' && (
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                                    <h2 className="text-xl font-black text-black">Employee Verifications</h2>
                                    <div className="flex items-center gap-3 flex-wrap">
                                        {/* E3+E4: Upload Employee Doc button */}
                                        <button
                                            onClick={() => setShowEmpForm(!showEmpForm)}
                                            className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-sm hover:bg-emerald-700 shadow-md"
                                        >
                                            {showEmpForm ? 'Close Form' : '+ Upload Employee Doc'}
                                        </button>
                                        <select id="bulkDownloadSelect" className="rounded-xl border border-neutral-200 px-3 py-2 outline-none text-sm font-semibold">
                                            <option value="">Select Employee...</option>
                                            {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.name}</option>)}
                                        </select>
                                        <button 
                                            onClick={() => {
                                                const empId = document.getElementById('bulkDownloadSelect').value;
                                                if (empId) window.open(`/api/documents/employee/${empId}/bulk-download?token=${token}`, '_blank');
                                                else toast.error('Select an employee first');
                                            }}
                                            className="px-4 py-2 bg-black text-white font-bold rounded-xl text-sm hover:bg-neutral-800 shadow-md"
                                        >
                                            Bulk Download (ZIP)
                                        </button>
                                    </div>
                                </div>

                                {/* E3 + E4: Employee Document Upload Form */}
                                {showEmpForm && (
                                    <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                                        <h3 className="font-bold text-black mb-4">Upload Employee Document</h3>
                                        <form onSubmit={handleEmpDocSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Employee</label>
                                                <select
                                                    required
                                                    value={empForm.employeeId}
                                                    onChange={e => setEmpForm({ ...empForm, employeeId: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                >
                                                    <option value="">-- Select Employee --</option>
                                                    {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.name} ({emp.empId})</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Document Title</label>
                                                <input
                                                    required
                                                    value={empForm.title}
                                                    onChange={e => setEmpForm({ ...empForm, title: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                    placeholder="e.g. Aadhaar Card"
                                                />
                                            </div>
                                            <div>
                                                <div className="flex justify-between items-center mb-1">
                                                    <label className="block text-xs font-bold text-black">Document Type</label>
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowCategoryManager(true)}
                                                        className="text-[10px] text-rose-600 hover:underline font-bold"
                                                    >
                                                        ⚙ Manage
                                                    </button>
                                                </div>
                                                <select
                                                    value={empForm.type}
                                                    onChange={e => setEmpForm({ ...empForm, type: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                >
                                                    {documentCategories.map(cat => (
                                                        <option key={cat._id} value={cat.name}>{cat.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            {/* E3: Access Level */}
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Access Level</label>
                                                <select
                                                    value={empForm.accessLevel}
                                                    onChange={e => setEmpForm({ ...empForm, accessLevel: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                >
                                                    {ACCESS_LEVELS.map(l => <option key={l}>{l}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">File URL</label>
                                                <input
                                                    required
                                                    type="url"
                                                    value={empForm.fileUrl}
                                                    onChange={e => setEmpForm({ ...empForm, fileUrl: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                    placeholder="https://..."
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">File Name</label>
                                                <input
                                                    required
                                                    value={empForm.fileName}
                                                    onChange={e => setEmpForm({ ...empForm, fileName: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                    placeholder="document.pdf"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Expiry Date (optional)</label>
                                                <input
                                                    type="date"
                                                    value={empForm.expiryDate}
                                                    onChange={e => setEmpForm({ ...empForm, expiryDate: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Upload Notes (optional)</label>
                                                <input
                                                    value={empForm.notes}
                                                    onChange={e => setEmpForm({ ...empForm, notes: e.target.value })}
                                                    className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-500"
                                                    placeholder="e.g. Updated passport copy"
                                                />
                                            </div>
                                            <div className="md:col-span-2 flex gap-3 justify-end">
                                                <button type="button" onClick={() => setShowEmpForm(false)} className="px-4 py-2 text-sm font-bold bg-white border border-neutral-200 text-neutral-600 rounded-xl hover:bg-neutral-50">Cancel</button>
                                                <button type="submit" disabled={empFormLoading} className="px-6 py-2 text-sm font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:bg-emerald-300">
                                                    {empFormLoading ? 'Uploading...' : 'Upload Document'}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}

                                {/* Employee Documents Table */}
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                <th className="px-4 py-3">Document</th>
                                                <th className="px-4 py-3">Type</th>
                                                {/* E3: Access Level column */}
                                                <th className="px-4 py-3">Access</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {employeeDocs.length === 0 ? (
                                                <tr>
                                                    <td colSpan="6" className="px-4 py-6 text-center text-neutral-500">No employee documents found.</td>
                                                </tr>
                                            ) : (
                                                employeeDocs.map(doc => (
                                                    <tr key={doc._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                        <td className="px-4 py-3 font-medium text-black">{doc.employeeId?.name || 'Unknown'}</td>
                                                        <td className="px-4 py-3">
                                                            <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-orange-500 hover:underline">{doc.title}</a>
                                                        </td>
                                                        <td className="px-4 py-3">{doc.type}</td>
                                                        {/* E3: Access Level badge */}
                                                        <td className="px-4 py-3">
                                                            <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${accessBadge(doc.accessLevel || 'HR Only')}`}>
                                                                {doc.accessLevel || 'HR Only'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                                                doc.status === 'Verified' ? 'bg-emerald-100 text-emerald-700' :
                                                                doc.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                                            }`}>
                                                                {doc.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex gap-2 flex-wrap">
                                                                <button
                                                                    onClick={() => handleStatusChange(doc._id, 'Verified')}
                                                                    className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded text-xs font-bold hover:bg-emerald-100"
                                                                >
                                                                    Verify
                                                                </button>
                                                                <button
                                                                    onClick={() => handleStatusChange(doc._id, 'Rejected')}
                                                                    className="px-2 py-1 bg-red-50 text-red-600 rounded text-xs font-bold hover:bg-red-100"
                                                                >
                                                                    Reject
                                                                </button>
                                                                {/* E4: Version History button */}
                                                                <button
                                                                    onClick={() => setHistoryDoc(doc)}
                                                                    className="px-2 py-1 bg-orange-50 text-orange-500 rounded text-xs font-bold hover:bg-orange-100"
                                                                >
                                                                    📜 History
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Category Manager Modal */}
                {showCategoryManager && (
                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
                        <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-200">
                            <button
                                type="button"
                                onClick={() => setShowCategoryManager(false)}
                                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 font-bold text-lg"
                            >✕</button>
                            <div className="flex flex-col gap-2 mb-4">
                                <h3 className="text-lg font-black text-black">⚙ Manage Document Categories</h3>
                                <div className="flex flex-wrap gap-3 text-[10px] font-bold">
                                    <span className="flex items-center gap-1 text-rose-600"><span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>Super Admin Default</span>
                                    <span className="flex items-center gap-1 text-neutral-500"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Custom</span>
                                </div>
                            </div>
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {documentCategories.map((catObj, idx) => {
                                    const isGlobal = !catObj.companyId;
                                    return (
                                        <div key={catObj._id || idx} className={`flex items-center justify-between rounded-xl px-3 py-2 border ${isGlobal ? 'bg-rose-50/50 border-rose-100' : 'bg-amber-50/50 border-amber-100'}`}>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ${isGlobal ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'}`}>
                                                    {isGlobal ? '🌐 Global' : '✦ Custom'}
                                                </span>
                                                <span className="text-sm font-semibold text-black">{catObj.name}</span>
                                            </div>
                                            <button
                                                type="button"
                                                title={isGlobal ? "Remove global category for your company" : "Remove custom category"}
                                                onClick={() => handleCategoryDelete(catObj._id, catObj.name)}
                                                className="text-red-400 hover:text-red-600 text-xs font-black ml-2"
                                            >✕</button>
                                        </div>
                                    );
                                })}
                            </div>
                            <p className="text-[10px] text-neutral-400 font-medium mt-2 mb-3">
                                🌐 Global categories come from Super Admin. You can add your own custom categories or remove your custom ones.
                            </p>
                            <form onSubmit={handleCategoryAdd} className="flex gap-2">
                                <input
                                    type="text"
                                    value={newCategoryInput}
                                    onChange={e => setNewCategoryInput(e.target.value)}
                                    placeholder="Add custom category..."
                                    className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-400 bg-neutral-50 focus:bg-white text-black font-sans"
                                />
                                <button
                                    type="submit"
                                    disabled={isSavingCategories}
                                    className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50"
                                >
                                    {isSavingCategories ? 'Adding...' : '+ Add'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
