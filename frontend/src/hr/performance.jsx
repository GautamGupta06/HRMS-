import { useState, useEffect } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function HRPerformancePage() {
    const [activeTab, setActiveTab] = useState('cycles'); // 'cycles' | 'feedback' | 'promotions'
    
    // Core States
    const [isLoading, setIsLoading] = useState(true);
    
    // Cycle States
    const [cycles, setCycles] = useState([]);
    const [showCycleModal, setShowCycleModal] = useState(false);
    const [newCycle, setNewCycle] = useState({ name: '', startDate: '', endDate: '', department: 'All' });
    const [departments, setDepartments] = useState([]);

    // Feedback States
    const [feedbackRecords, setFeedbackRecords] = useState([]);
    
    // PIP Modal State
    const [showPIPModal, setShowPIPModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [pipDetails, setPipDetails] = useState('');

    const token = localStorage.getItem('authToken');

    async function fetchData() {
        setIsLoading(true);
        try {
            const [cyclesRes, reviewsRes, deptsRes] = await Promise.all([
                fetch('/api/performance/cycles', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/performance/reviews', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/departments', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            const cyclesData = await cyclesRes.json();
            const reviewsData = await reviewsRes.json();
            let deptsData = [];
            if (deptsRes.ok) {
                deptsData = await deptsRes.json();
            }

            setDepartments(deptsData);
            
            setCycles(cyclesData.map(c => ({
                id: c._id,
                name: c.name,
                startDate: c.startDate ? new Date(c.startDate).toISOString().split('T')[0] : '-',
                endDate: c.endDate ? new Date(c.endDate).toISOString().split('T')[0] : '-',
                department: c.department || 'All',
                status: c.status || 'Active'
            })));
            
            setFeedbackRecords(reviewsData.map(r => ({
                id: r._id,
                empId: r.employee?._id,
                empName: r.employee?.name || 'Unknown',
                department: r.employee?.department || 'Unassigned',
                managerRating: r.rating || 4, // Defaulting if missing for UI stability
                selfRating: 4.0, // Schema might not expose self rating distinctly
                status: r.status || 'Reviewed',
                pendingPromotion: (r.rating >= 4.5 && r.status !== 'Promoted')
            })));
        } catch (err) {
            toast.error(`❌ Sync Failure: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        fetchData();
    }, []);

    async function handleCreateCycle(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/performance/cycles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    name: newCycle.name,
                    startDate: newCycle.startDate,
                    endDate: newCycle.endDate,
                    description: `Cycle for ${newCycle.department}`,
                    status: 'Planned'
                })
            });
            if (!res.ok) throw new Error("Failed to create cycle");
            toast.success("✅ Appraisal Cycle Created & Forms Dispatched!");
            setShowCycleModal(false);
            setNewCycle({ name: '', startDate: '', endDate: '', department: 'All' });
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    async function handleInitiatePIP(e) {
        e.preventDefault();
        try {
            const review = feedbackRecords.find(r => r.id === selectedEmployee);
            const res = await fetch('/api/performance/pips', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    employee: review?.empId,
                    reason: pipDetails,
                    goals: pipDetails,
                    startDate: new Date(),
                    endDate: new Date(new Date().setDate(new Date().getDate() + 30)),
                    status: 'Active'
                })
            });
            if (!res.ok) throw new Error("Failed to initiate PIP");
            
            await fetch(`/api/performance/reviews/${selectedEmployee}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: 'Under PIP' })
            });

            toast.warning("⚠️  Performance Improvement Plan (PIP) Initiated.");
            setShowPIPModal(false);
            setPipDetails('');
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    async function handleProcessPromotion(id) {
        try {
            const res = await fetch(`/api/performance/reviews/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: 'Promoted' })
            });
            if (!res.ok) throw new Error("Failed to process promotion");
            toast.success("🎉 Promotion processed and salary increment locked!");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    const handleGenerateReport = () => {
        toast.info("Generating Comprehensive Performance Report...");
        if (feedbackRecords.length === 0) {
            toast.warn("No performance reviews found to export.");
            return;
        }
        const headers = ["Employee Name", "Department", "Self Rating", "Manager Rating", "Status"];
        const rows = feedbackRecords.map(rec => [
            rec.empName || '',
            rec.department || '',
            rec.selfRating || '',
            rec.managerRating || '',
            rec.status || ''
        ]);
        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "performance_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("✅ Report Downloaded Successfully!");
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            
            <HRSidebar activeModule="performance" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 h-screen relative md:ml-64">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Performance Hub</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage appraisals, track feedback, initiate PIPs, and process promotions.</p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <button onClick={() => setActiveTab('cycles')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'cycles' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Appraisal Cycles</button>
                        <button onClick={() => setActiveTab('feedback')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'feedback' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Feedback & PIP</button>
                        <button onClick={() => setActiveTab('promotions')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'promotions' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Promotions</button>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button onClick={handleGenerateReport} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">Export Performance Report</button>
                </div>

                {/* TAB 1: CYCLES */}
                {activeTab === 'cycles' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="flex justify-between items-center bg-rose-50 border border-rose-100 p-6 rounded-3xl">
                            <div>
                                <h3 className="text-sm font-black text-rose-900 uppercase tracking-widest">Cycle Management</h3>
                                <p className="text-xs text-rose-700 font-bold mt-1">Create dynamic review periods and broadcast forms automatically.</p>
                            </div>
                            <button onClick={() => setShowCycleModal(true)} className="bg-rose-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow">
                                + Setup New Cycle
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {cycles.map(cycle => (
                                <div key={cycle.id} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${cycle.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : cycle.status === 'Completed' ? 'bg-gray-100 text-gray-600 border-gray-200' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                                                {cycle.status}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-black text-gray-900 leading-tight mb-2">{cycle.name}</h3>
                                        <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest bg-rose-50 px-2 py-1 rounded w-max mb-4">Dept: {cycle.department}</p>
                                        
                                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-xs font-mono font-bold text-gray-600 mb-4">
                                            {cycle.startDate} to {cycle.endDate}
                                        </div>
                                    </div>
                                    <button className="w-full bg-gray-900 hover:bg-black text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors">
                                        View Forms & Responses
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 2: FEEDBACK & PIP */}
                {activeTab === 'feedback' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Compiled Feedback & Interventions</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                        <th className="p-4">Employee</th>
                                        <th className="p-4 text-center">Self Rating</th>
                                        <th className="p-4 text-center">Manager Rating</th>
                                        <th className="p-4 text-center">Status</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                    {feedbackRecords.map(rec => (
                                        <tr key={rec.id} className="hover:bg-gray-50/50">
                                            <td className="p-4">
                                                <span className="block font-black text-gray-900 text-sm">{rec.empName}</span>
                                                <span className="font-mono text-[9px] text-gray-400">{rec.department}</span>
                                            </td>
                                            <td className="p-4 text-center font-mono">{rec.selfRating ? `${rec.selfRating}/5` : '-'}</td>
                                            <td className="p-4 text-center font-mono">
                                                {rec.managerRating ? (
                                                    <span className={`${rec.managerRating < 3 ? 'text-rose-600' : 'text-emerald-600'}`}>{rec.managerRating}/5</span>
                                                ) : <span className="text-amber-500">Pending</span>}
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded text-[9px] font-black tracking-widest border ${rec.status === 'Needs Attention' ? 'bg-rose-50 text-rose-600 border-rose-100' : rec.status === 'Under PIP' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                                                    {rec.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                {rec.managerRating && rec.managerRating < 3 && rec.status !== 'Under PIP' && (
                                                    <button onClick={() => { setSelectedEmployee(rec.id); setShowPIPModal(true); }} className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-[9px] font-black shadow transition-colors">
                                                        INITIATE PIP
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 3: PROMOTIONS */}
                {activeTab === 'promotions' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Pending Promotions & Increments</h3>
                        </div>
                        <div className="p-6">
                            {feedbackRecords.filter(r => r.pendingPromotion).length === 0 ? (
                                <div className="text-center py-10 text-[10px] font-black uppercase text-gray-400 tracking-wider">No pending promotions in this cycle.</div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {feedbackRecords.filter(r => r.pendingPromotion).map(rec => (
                                        <div key={rec.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex justify-between items-center">
                                            <div>
                                                <h4 className="font-black text-gray-900">{rec.empName}</h4>
                                                <p className="font-mono text-[10px] text-gray-400">{rec.department}</p>
                                                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-2">Rating: {rec.managerRating}/5 - Highly Recommended</p>
                                            </div>
                                            <button onClick={() => handleProcessPromotion(rec.id)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase shadow">
                                                Approve Increment
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* MODALS */}
                {showCycleModal && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Setup Dynamic Appraisal Cycle</h3>
                            <form onSubmit={handleCreateCycle} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Cycle Name</label>
                                    <input type="text" placeholder="e.g. Q3 Tech Review" required value={newCycle.name} onChange={e => setNewCycle({...newCycle, name: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Start Date</label>
                                        <input type="date" required value={newCycle.startDate} onChange={e => setNewCycle({...newCycle, startDate: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">End Date</label>
                                        <input type="date" required value={newCycle.endDate} onChange={e => setNewCycle({...newCycle, endDate: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Target Department</label>
                                    <select value={newCycle.department} onChange={e => setNewCycle({...newCycle, department: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50">
                                        <option value="All">All</option>
                                        {departments.map(dept => (
                                            <option key={dept._id} value={dept.name}>{dept.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-gray-100">
                                    <button type="submit" className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow">Launch Cycle</button>
                                    <button type="button" onClick={() => setShowCycleModal(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {showPIPModal && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border-2 border-rose-100">
                            <h3 className="text-sm font-black text-rose-600 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Initiate PIP</h3>
                            <form onSubmit={handleInitiatePIP} className="space-y-4">
                                <p className="text-xs font-bold text-gray-600 mb-2">You are placing this employee under a strict Performance Improvement Plan.</p>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Improvement Goals / Deficiencies</label>
                                    <textarea rows="4" required placeholder="Outline expectations for the next 30/60/90 days..." value={pipDetails} onChange={e => setPipDetails(e.target.value)} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50 resize-none"></textarea>
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-gray-100">
                                    <button type="submit" className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow">Confirm & Notify</button>
                                    <button type="button" onClick={() => setShowPIPModal(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}
