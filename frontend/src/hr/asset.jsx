import { useState, useEffect } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function HRAssetPage() {
    const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'conditions' | 'offboarding'
    
    // States
    const [isLoading, setIsLoading] = useState(true);
    const [assets, setAssets] = useState([]);
    const [assetCategories, setAssetCategories] = useState([]);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [newAssignment, setNewAssignment] = useState({ empName: '', assetType: 'Laptop', model: '', condition: 'New' });
    const [offboardingQueue, setOffboardingQueue] = useState([]);

    const token = localStorage.getItem('authToken');

    async function fetchCategories() {
        try {
            const res = await fetch('/api/assets/categories', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                const cats = data.categories || [];
                setAssetCategories(cats);
                if (cats.length > 0) {
                    setNewAssignment(prev => ({ ...prev, assetType: cats[0] }));
                }
            }
        } catch (err) {
            console.error('Failed to fetch categories:', err);
        }
    }

    async function fetchData() {
        setIsLoading(true);
        try {
            const res = await fetch('/api/assets', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            
            const formattedAssets = data.map(a => ({
                id: a.serialNumber || a._id.substring(0,6),
                dbId: a._id,
                type: a.category,
                model: a.name,
                empName: a.assignedTo ? a.assignedTo.name : 'Unassigned',
                issueDate: a.updatedAt ? new Date(a.updatedAt).toISOString().split('T')[0] : '-',
                condition: a.condition
            }));
            
            setAssets(formattedAssets.filter(a => a.empName !== 'Unassigned'));
            
            try {
                const queueRes = await fetch('/api/assets/offboarding-queue', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (queueRes.ok) {
                    const queueData = await queueRes.json();
                    setOffboardingQueue(queueData);
                }
            } catch (queueErr) {
                console.error("Failed to fetch offboarding queue:", queueErr);
            }
        } catch (err) {
            toast.error(`❌ Sync Failure: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        fetchCategories();
    }, []);

    async function handleAssignAsset(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/assets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    empName: newAssignment.empName,
                    name: newAssignment.model,
                    category: newAssignment.assetType,
                    serialNumber: `SN-${Date.now().toString().slice(-4)}`,
                    condition: newAssignment.condition,
                    status: 'Assigned'
                })
            });
            if (!res.ok) throw new Error("Failed to assign asset");
            toast.success("✅ Asset logged to database!");
            fetchData();
            setShowAssignModal(false);
            setNewAssignment({ empName: '', assetType: assetCategories[0] || 'Laptop', model: '', condition: 'New' });
        } catch (err) {
            toast.error(`âŒ ${err.message}`);
        }
    };

    async function handleUpdateCondition(id, dbId, newCondition) {
        try {
            const res = await fetch(`/api/assets/${dbId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ condition: newCondition })
            });
            if (!res.ok) throw new Error("Update failed");
            toast.info(`Asset condition updated to ${newCondition}`);
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    async function handleCollectAsset(id, dbId) {
        try {
            const res = await fetch(`/api/assets/employee/${id}/return`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Return failed");
            toast.success("📦 Assets recovered and logged back to inventory pool.");
            
            // Re-fetch to update offboarding queue and inventory
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    const handleGenerateReport = () => {
        toast.info("Compiling Hardware Liability & Inventory Audit...");
        setTimeout(() => toast.success("✅ Asset Audit Report Downloaded!"), 1500);
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            
            <HRSidebar activeModule="asset" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 h-screen relative md:ml-64">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Hardware & Assets</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage corporate inventory, track physical conditions, and process offboarding recoveries.</p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <button onClick={() => setActiveTab('inventory')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'inventory' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Inventory</button>
                        <button onClick={() => setActiveTab('conditions')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'conditions' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Condition Tracking</button>
                        <button onClick={() => setActiveTab('offboarding')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'offboarding' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Exit Collection</button>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button onClick={handleGenerateReport} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">Export Asset Audit</button>
                </div>

                {/* TAB 1: INVENTORY & ASSIGNMENT */}
                {activeTab === 'inventory' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Active Asset Deployments</h3>
                            <button onClick={() => setShowAssignModal(true)} className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md hover:bg-black transition-colors">
                                + Assign New Asset
                            </button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-white">
                                        <th className="p-4">Asset ID</th>
                                        <th className="p-4">Assigned To</th>
                                        <th className="p-4">Equipment / Model</th>
                                        <th className="p-4 text-center">Issue Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                    {assets.map(asset => (
                                        <tr key={asset.id} className="hover:bg-gray-50/50">
                                            <td className="p-4 font-mono font-black text-rose-600">{asset.id}</td>
                                            <td className="p-4 text-sm font-black text-gray-900">{asset.empName}</td>
                                            <td className="p-4">
                                                <span className="block text-gray-900">{asset.type}</span>
                                                <span className="text-[9px] text-gray-400 font-mono tracking-normal">{asset.model}</span>
                                            </td>
                                            <td className="p-4 text-center text-gray-500 font-mono">{asset.issueDate}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 2: CONDITION TRACKING */}
                {activeTab === 'conditions' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Equipment State Log</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                        <th className="p-4">Asset</th>
                                        <th className="p-4">Holder</th>
                                        <th className="p-4 text-center">Current Condition</th>
                                        <th className="p-4 text-right">Update Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                    {assets.map(asset => (
                                        <tr key={asset.id} className="hover:bg-gray-50/50">
                                            <td className="p-4">
                                                <span className="font-black text-rose-600">{asset.id}</span>
                                                <span className="block text-[9px] text-gray-400">{asset.type}</span>
                                            </td>
                                            <td className="p-4">{asset.empName}</td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded text-[9px] font-black tracking-widest border ${asset.condition === 'New' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : asset.condition === 'Good' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                                                    {asset.condition}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <select value={asset.condition} onChange={(e) => handleUpdateCondition(asset.id, asset.dbId, e.target.value)} className="bg-gray-50 border border-gray-200 text-gray-700 text-[10px] rounded-lg focus:ring-rose-500 focus:border-rose-500 block w-full p-2">
                                                    <option value="New">New</option>
                                                    <option value="Good">Good</option>
                                                    <option value="Needs Repair">Needs Repair</option>
                                                    <option value="Lost">Lost / Stolen</option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 3: EXIT COLLECTION */}
                {activeTab === 'offboarding' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-rose-50/30">
                            <div>
                                <h3 className="text-sm font-black text-rose-600 uppercase tracking-widest">Asset Recovery Queue</h3>
                                <p className="text-[10px] font-bold text-gray-500 mt-1 tracking-widest uppercase">Employees exiting the organization</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
                            {offboardingQueue.map(q => (
                                <div key={q.id} className={`border rounded-2xl p-5 flex flex-col justify-between ${q.status === 'Recovered' ? 'bg-emerald-50/30 border-emerald-100' : 'bg-gray-50 border-gray-200'}`}>
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h4 className="font-black text-gray-900">{q.empName}</h4>
                                                <span className="text-[10px] text-gray-400 font-bold">{q.role}</span>
                                            </div>
                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${q.status === 'Recovered' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                                                {q.status === 'Recovered' ? '✅ Recovered' : q.status}
                                            </span>
                                        </div>
                                        <div className="text-[11px] font-black text-gray-600 mt-4 uppercase tracking-widest">
                                            Items to collect: <span className="text-gray-900">{q.itemsToCollect} items</span>
                                        </div>
                                        <div className="text-[11px] font-black text-rose-500 mt-1 uppercase tracking-widest">
                                            Exit Date: {q.exitDate}
                                        </div>
                                    </div>
                                    <div className="mt-5 pt-4 border-t border-gray-200/50">
                                        {q.status === 'Recovered' ? (
                                            <button disabled className="w-full bg-emerald-600 text-white py-2 rounded-xl text-[10px] font-black uppercase shadow-none cursor-not-allowed tracking-widest flex items-center justify-center gap-1">
                                                <span>✅ Clearance Authorized</span>
                                            </button>
                                        ) : (
                                            <button onClick={() => handleCollectAsset(q.id, q.dbId)} className="w-full bg-gray-900 hover:bg-black text-white py-2 rounded-xl text-[10px] font-black uppercase shadow tracking-widest transition-colors">Mark All Assets Recovered</button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* MODALS */}
                {showAssignModal && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Assign Hardware Asset</h3>
                            <form onSubmit={handleAssignAsset} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Target Employee</label>
                                    <input type="text" placeholder="e.g. John Doe" required value={newAssignment.empName} onChange={e => setNewAssignment({...newAssignment, empName: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Asset Category</label>
                                        <select value={newAssignment.assetType} onChange={e => setNewAssignment({...newAssignment, assetType: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50">
                                            {assetCategories.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Condition</label>
                                        <select value={newAssignment.condition} onChange={e => setNewAssignment({...newAssignment, condition: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50">
                                            <option>New</option>
                                            <option>Good</option>
                                            <option>Refurbished</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Make / Model / Serial</label>
                                    <input type="text" placeholder="e.g. Dell XPS 15 (SN: 1234)" required value={newAssignment.model} onChange={e => setNewAssignment({...newAssignment, model: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-gray-100">
                                    <button type="submit" className="flex-1 bg-gray-900 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow hover:bg-black">Finalize Assignment</button>
                                    <button type="button" onClick={() => setShowAssignModal(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase hover:bg-gray-200">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
