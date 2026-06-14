import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function AssetManagement() {
    const [assets, setAssets] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [requests, setRequests] = useState([]);
    const [damages, setDamages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('inventory');
    const [assetCategories, setAssetCategories] = useState([]);
    const [globalCategories, setGlobalCategories] = useState([]);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [newCategoryInput, setNewCategoryInput] = useState('');
    const [isSavingCategories, setIsSavingCategories] = useState(false);

    const token = localStorage.getItem('authToken');

    useEffect(() => {
        fetchAssets();
        fetchEmployees();
        fetchAnalytics();
        fetchRequests();
        fetchDamages();
        fetchCategories();
    }, []);

    async function fetchAssets() {
        try {
            const res = await fetch('/api/assets', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setAssets(await res.json());
        } catch (err) {
            toast.error('Failed to load assets');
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

    async function fetchAnalytics() {
        try {
            const res = await fetch('/api/assets/analytics', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setAnalytics(await res.json());
        } catch (err) {
            console.error('Failed to load asset analytics', err);
        }
    };

    async function fetchRequests() {
        try {
            const res = await fetch('/api/assets/requests', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setRequests(await res.json());
        } catch (err) {
            console.error('Failed to load asset requests', err);
        }
    };

    async function fetchDamages() {
        try {
            const res = await fetch('/api/assets/damages', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setDamages(await res.json());
        } catch (err) {
            console.error('Failed to load asset damages', err);
        }
    };

    async function fetchCategories() {
        try {
            const res = await fetch('/api/assets/categories', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAssetCategories(data.categories || []);
                setGlobalCategories(data.globalCategories || []);
            }
        } catch (err) {
            console.error('Failed to load asset categories', err);
        }
    };

    async function saveCategories(cats) {
        setIsSavingCategories(true);
        try {
            const res = await fetch('/api/assets/categories', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ categories: cats })
            });
            if (res.ok) {
                toast.success('Categories saved!');
                setShowCategoryManager(false);
            }
            else toast.error('Failed to save categories');
        } catch (err) {
            toast.error('Error saving categories');
        } finally {
            setIsSavingCategories(false);
        }
    };

    const [form, setForm] = useState({
        name: '', category: 'Laptop', serialNumber: '', condition: 'New', status: 'Available',
        purchaseValue: 0, depreciationRate: 0, nextMaintenanceDate: ''
    });

    async function handleAssetSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/assets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(form)
            });
            if (!res.ok) throw new Error('Failed to add asset');
            toast.success('Asset added successfully!');
            fetchAssets();
            fetchAnalytics();
            setForm({ 
                name: '', category: 'Laptop', serialNumber: '', condition: 'New', status: 'Available',
                purchaseValue: 0, depreciationRate: 0, nextMaintenanceDate: ''
            });
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function handleReturn(id) {
        try {
            const res = await fetch(`/api/assets/${id}/return`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ condition: 'Good' })
            });
            if (!res.ok) throw new Error('Failed to return asset');
            toast.success('Asset returned successfully!');
            fetchAssets();
            fetchAnalytics();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function updateRequestStatus(id, status) {
        try {
            const res = await fetch(`/api/assets/requests/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status })
            });
            if (res.ok) {
                toast.success(`Request ${status}`);
                fetchRequests();
            }
        } catch (err) {
            toast.error('Failed to update request');
        }
    };

    async function updateDamageStatus(id, status) {
        try {
            const res = await fetch(`/api/assets/damages/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status, repairCost: 0 })
            });
            if (res.ok) {
                toast.success(`Damage report marked as ${status}`);
                fetchDamages();
            }
        } catch (err) {
            toast.error('Failed to update damage report');
        }
    };

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-4xl bg-linear-to-r from-amber-700 via-orange-600 to-amber-500 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-orange-100">
                                    <span>💻</span> Asset Directory
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Manage Company Assets</h1>
                                <p className="max-w-2xl text-orange-50 text-lg">Track hardware, software licenses, vehicles, and their assignments.</p>
                                
                                {/* Tabs */}
                                <div className="flex flex-wrap gap-4 mt-6">
                                    <button 
                                        onClick={() => setActiveTab('inventory')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'inventory' ? 'bg-white text-amber-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Inventory & Assignments
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('requests')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'requests' ? 'bg-white text-amber-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Requests
                                        {requests.filter(r => r.status === 'Pending').length > 0 && (
                                            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{requests.filter(r => r.status === 'Pending').length}</span>
                                        )}
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('damages')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'damages' ? 'bg-white text-amber-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Damage Reports
                                        {damages.filter(d => d.status === 'Reported').length > 0 && (
                                            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{damages.filter(d => d.status === 'Reported').length}</span>
                                        )}
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('analytics')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'analytics' ? 'bg-white text-amber-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Analytics & Depreciation
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>

                    {activeTab === 'inventory' && (
                        <div className="grid gap-6 xl:grid-cols-[1fr,2fr]">
                            {/* Create Asset Form */}
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-black mb-4">Add Asset</h2>
                                <form onSubmit={handleAssetSubmit} className="space-y-4">
                                    <label className="block text-sm font-semibold text-black">
                                        Asset Name
                                        <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Category
                                            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                                {assetCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => setShowCategoryManager(v => !v)}
                                                className="mt-1 text-[11px] font-bold text-amber-600 hover:text-amber-800 underline"
                                            >
                                                {showCategoryManager ? '✕ Close Manager' : '⚙ Manage Categories'}
                                            </button>
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Serial Number
                                            <input type="text" required value={form.serialNumber} onChange={e => setForm({ ...form, serialNumber: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Purchase Value (₹)
                                            <input type="number" value={form.purchaseValue} onChange={e => setForm({ ...form, purchaseValue: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Depreciation Rate (%/yr)
                                            <input type="number" value={form.depreciationRate} onChange={e => setForm({ ...form, depreciationRate: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Condition
                                            <select value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                                <option>New</option><option>Good</option><option>Damaged</option><option>Under Repair</option>
                                            </select>
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Status
                                            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                                <option>Available</option><option>Assigned</option><option>Retired</option>
                                            </select>
                                        </label>
                                    </div>
                                    <label className="block text-sm font-semibold text-black">
                                        Next Maintenance Date
                                        <input type="date" value={form.nextMaintenanceDate} onChange={e => setForm({ ...form, nextMaintenanceDate: e.target.value })} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                    </label>
                                    <button type="submit" disabled={isLoading} className="w-full rounded-full bg-amber-600 py-3 text-sm font-bold text-white transition hover:bg-amber-700">
                                        {isLoading ? 'Adding...' : 'Add Asset'}
                                    </button>
                                </form>

                                {/* Category Manager Modal */}
                                {showCategoryManager && (
                                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
                                        <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-200">
                                            <button
                                                type="button"
                                                onClick={() => setShowCategoryManager(false)}
                                                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 font-bold text-lg"
                                            >✕</button>
                                            <div className="flex flex-col gap-2 mb-4">
                                                <h3 className="text-lg font-black text-black">⚙ Manage Asset Categories</h3>
                                                <div className="flex flex-wrap gap-3 text-[10px] font-bold">
                                                    <span className="flex items-center gap-1 text-rose-600"><span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>Super Admin Default</span>
                                                    <span className="flex items-center gap-1 text-neutral-500"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Custom</span>
                                                </div>
                                            </div>
                                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                                {assetCategories.map((cat, idx) => {
                                                    const isGlobal = globalCategories.includes(cat);
                                                    return (
                                                        <div key={idx} className={`flex items-center justify-between rounded-xl px-3 py-2 border ${isGlobal ? 'bg-rose-50/50 border-rose-100' : 'bg-amber-50/50 border-amber-100'}`}>
                                                            <div className="flex items-center gap-2">
                                                                <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ${isGlobal ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'}`}>
                                                                    {isGlobal ? '🌐 Global' : '✦ Custom'}
                                                                </span>
                                                                <span className="text-sm font-semibold text-black">{cat}</span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                title={isGlobal ? 'Remove this global category from your list' : 'Remove custom category'}
                                                                onClick={() => {
                                                                    const updated = assetCategories.filter((_, i) => i !== idx);
                                                                    setAssetCategories(updated);
                                                                    if (form.category === cat) setForm(f => ({ ...f, category: updated[0] || '' }));
                                                                }}
                                                                className="text-red-400 hover:text-red-600 text-xs font-black ml-2"
                                                            >✕</button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <p className="text-[10px] text-neutral-400 font-medium mt-2 mb-3">
                                                🌐 Global categories come from Super Admin. You can add your own or remove any category.
                                            </p>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={newCategoryInput}
                                                    onChange={e => setNewCategoryInput(e.target.value)}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            const val = newCategoryInput.trim();
                                                            if (val && !assetCategories.includes(val)) {
                                                                setAssetCategories(prev => [...prev, val]);
                                                                setNewCategoryInput('');
                                                            }
                                                        }
                                                    }}
                                                    placeholder="Add custom category..."
                                                    className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-amber-400 bg-neutral-50 focus:bg-white"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const val = newCategoryInput.trim();
                                                        if (val && !assetCategories.includes(val)) {
                                                            setAssetCategories(prev => [...prev, val]);
                                                            setNewCategoryInput('');
                                                        }
                                                    }}
                                                    className="bg-neutral-900 text-white px-3 py-2 rounded-xl text-xs font-bold"
                                                >+ Add</button>
                                            </div>
                                            <button
                                                type="button"
                                                disabled={isSavingCategories}
                                                onClick={() => saveCategories(assetCategories)}
                                                className="mt-4 w-full rounded-xl bg-amber-600 py-3 text-xs font-black text-white hover:bg-amber-700 transition disabled:opacity-50"
                                            >
                                                {isSavingCategories ? 'Saving...' : '💾 Save Categories'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Assets List */}
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg overflow-hidden">
                                <h2 className="text-xl font-black text-black mb-6">Asset Inventory</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Asset</th>
                                                <th className="px-4 py-3">Serial</th>
                                                <th className="px-4 py-3">Condition</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {assets.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No assets found.</td>
                                                </tr>
                                            ) : (
                                                assets.map(asset => (
                                                    <tr key={asset._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                        <td className="px-4 py-3">
                                                            <p className="font-bold text-black">{asset.name}</p>
                                                            <p className="text-xs text-neutral-500">{asset.category}</p>
                                                        </td>
                                                        <td className="px-4 py-3 font-mono text-xs">{asset.serialNumber}</td>
                                                        <td className="px-4 py-3">{asset.condition}</td>
                                                        <td className="px-4 py-3">
                                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${asset.status === 'Available' ? 'bg-emerald-100 text-emerald-700' :
                                                                    asset.status === 'Assigned' ? 'bg-orange-100 text-orange-600' : 'bg-slate-200 text-black'
                                                                }`}>
                                                                {asset.status}
                                                            </span>
                                                            {asset.assignedTo && (
                                                                <p className="text-xs text-neutral-500 mt-1">To: {asset.assignedTo.name}</p>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {asset.status === 'Assigned' && (
                                                                <button 
                                                                    onClick={() => handleReturn(asset._id)}
                                                                    className="bg-white border border-neutral-300 text-black px-3 py-1 rounded-lg text-xs font-bold hover:bg-neutral-50"
                                                                >
                                                                    Mark Returned
                                                                </button>
                                                            )}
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
                    
                    {activeTab === 'requests' && (
                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg overflow-hidden">
                            <h2 className="text-xl font-black text-black mb-6">Employee Asset Requests</h2>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-neutral-600">
                                    <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                        <tr>
                                            <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                            <th className="px-4 py-3">Asset Type</th>
                                            <th className="px-4 py-3">Reason / Urgency</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {requests.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No requests found.</td>
                                            </tr>
                                        ) : (
                                            requests.map(req => (
                                                <tr key={req._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                    <td className="px-4 py-3">
                                                        <p className="font-bold text-black">{req.employeeId?.name || 'Unknown'}</p>
                                                        <p className="text-xs text-neutral-500">{req.employeeId?.department || 'N/A'}</p>
                                                    </td>
                                                    <td className="px-4 py-3 font-bold text-black">{req.assetType}</td>
                                                    <td className="px-4 py-3">
                                                        <p>{req.reason}</p>
                                                        <span className={`text-[10px] font-black uppercase tracking-wider ${req.urgency === 'Urgent' ? 'text-red-500' : 'text-neutral-400'}`}>{req.urgency}</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${req.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : req.status === 'Rejected' ? 'bg-red-100 text-red-700' : req.status === 'Fulfilled' ? 'bg-orange-100 text-orange-600' : 'bg-amber-100 text-amber-700'}`}>{req.status}</span>
                                                    </td>
                                                    <td className="px-4 py-3 space-x-2">
                                                        {req.status === 'Pending' && (
                                                            <>
                                                                <button onClick={() => updateRequestStatus(req._id, 'Approved')} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-xs font-bold hover:bg-emerald-100">Approve</button>
                                                                <button onClick={() => updateRequestStatus(req._id, 'Rejected')} className="bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-lg text-xs font-bold hover:bg-red-100">Reject</button>
                                                            </>
                                                        )}
                                                        {req.status === 'Approved' && (
                                                            <button onClick={() => updateRequestStatus(req._id, 'Fulfilled')} className="bg-orange-50 text-orange-600 border border-rose-200 px-3 py-1 rounded-lg text-xs font-bold hover:bg-orange-100">Mark Fulfilled</button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                    
                    {activeTab === 'damages' && (
                        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg overflow-hidden">
                            <h2 className="text-xl font-black text-black mb-6">Asset Damage Reports</h2>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-neutral-600">
                                    <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                        <tr>
                                            <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                            <th className="px-4 py-3">Asset</th>
                                            <th className="px-4 py-3">Description</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {damages.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No damage reports found.</td>
                                            </tr>
                                        ) : (
                                            damages.map(dmg => (
                                                <tr key={dmg._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                    <td className="px-4 py-3">
                                                        <p className="font-bold text-black">{dmg.employeeId?.name || 'Unknown'}</p>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-bold text-black">{dmg.assetId?.name || 'Unknown Asset'}</p>
                                                        <p className="text-xs text-neutral-400">{dmg.assetId?.serialNumber}</p>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="text-sm">{dmg.description}</p>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${dmg.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : dmg.status === 'Replaced' ? 'bg-orange-100 text-orange-600' : dmg.status === 'In Repair' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{dmg.status}</span>
                                                    </td>
                                                    <td className="px-4 py-3 space-x-2">
                                                        {dmg.status === 'Reported' && (
                                                            <button onClick={() => updateDamageStatus(dmg._id, 'In Repair')} className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-lg text-xs font-bold hover:bg-amber-100">Send to Repair</button>
                                                        )}
                                                        {dmg.status === 'In Repair' && (
                                                            <button onClick={() => updateDamageStatus(dmg._id, 'Resolved')} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-xs font-bold hover:bg-emerald-100">Mark Resolved</button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'analytics' && analytics && (
                        <div className="grid gap-6 md:grid-cols-3">
                            <div className="bg-white rounded-3xl p-6 shadow-lg border border-neutral-200">
                                <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider">Asset Distribution</h3>
                                <div className="mt-4 flex items-end justify-between">
                                    <div>
                                        <p className="text-4xl font-black text-black">{analytics.totalAssets}</p>
                                        <p className="text-sm text-neutral-500 font-semibold mt-1">Total Assets</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-orange-500">{analytics.assignedAssets} Assigned</p>
                                        <p className="text-sm font-bold text-emerald-600">{analytics.availableAssets} Available</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-3xl p-6 shadow-lg border border-neutral-200">
                                <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider">Asset Value (Depreciated)</h3>
                                <div className="mt-4 flex items-end justify-between">
                                    <div>
                                        <p className="text-4xl font-black text-amber-600">₹{Math.round(analytics.depreciatedValue).toLocaleString()}</p>
                                        <p className="text-sm text-neutral-500 font-semibold mt-1">Current Book Value</p>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-neutral-100 flex justify-between text-xs">
                                    <span className="font-bold text-neutral-400">Original Purchase Value:</span>
                                    <span className="font-black text-black">₹{Math.round(analytics.totalValue).toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="bg-white rounded-3xl p-6 shadow-lg border border-neutral-200">
                                <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider">Maintenance Alerts</h3>
                                <div className="mt-4 flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-2xl font-black">
                                        {analytics.maintenanceDue}
                                    </div>
                                    <div>
                                        <p className="text-lg font-bold text-black">Items Due</p>
                                        <p className="text-sm text-neutral-500">Require immediate service check.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}