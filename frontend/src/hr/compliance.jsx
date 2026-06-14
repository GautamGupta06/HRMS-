import { useState, useEffect } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) return toast.warn('No data to export');
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(r => Object.values(r).map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename + '.csv'; a.click();
    URL.revokeObjectURL(url);
};

export default function HRCompliancePage() {
    const [activeTab, setActiveTab] = useState('filings'); // 'filings' | 'deadlines' | 'documents'
    
    const [isLoading, setIsLoading] = useState(true);
    const [filings, setFilings] = useState([]);
    const [deadlines, setDeadlines] = useState([]);
    const [documents, setDocuments] = useState([]);
    
    // Secure Documents Upload Modal State
    const [showUploadDocModal, setShowUploadDocModal] = useState(false);
    const [newDoc, setNewDoc] = useState({ title: '', category: 'Statutory License', file: null });

    const token = localStorage.getItem('authToken');

    async function fetchData() {
        setIsLoading(true);
        try {
            const [recordsRes, docsRes, labourRes] = await Promise.all([
                fetch('/api/compliance', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/compliance/documents', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/compliance/labour-laws', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            const recordsData = await recordsRes.json();
            const docsData = await docsRes.json();
            const labourData = await labourRes.json();

            const filingTypes = ['Provident Fund (PF)', 'ESI', 'Professional Tax', 'TDS / Income Tax'];
            const deadlineTypes = ['Labour Law', 'Gratuity', 'Other'];

            setFilings(recordsData.filter(r => filingTypes.includes(r.type)).map(r => ({
                id: r._id,
                type: r.title,
                period: r.description || '-',
                amount: r.amountPaid ? `₹${r.amountPaid}` : '-',
                status: r.status || 'Pending',
                date: r.updatedAt ? new Date(r.updatedAt).toISOString().split('T')[0] : '-',
                documentUrl: r.documentUrl
            })));
            
            const recordsDeadlines = recordsData.filter(r => deadlineTypes.includes(r.type)).map(r => ({
                id: r._id,
                title: r.title,
                dueDate: r.dueDate ? new Date(r.dueDate).toISOString().split('T')[0] : '-',
                severity: r.penalty ? 'High' : 'Medium',
                status: r.status || 'Pending',
                isLabourLaw: false
            }));

            const DEFAULT_LABOUR_LAWS = [
                { law: 'Payment of Gratuity Act, 1972', description: 'Gratuity to employees completing 5+ years of service.', frequency: 'As Applicable' },
                { law: 'Employees Provident Funds Act, 1952', description: 'Social security benefits (PF/Pension) contributions.', frequency: 'Monthly' },
                { law: 'Employees State Insurance Act, 1948', description: 'Medical and sickness benefits insurance coverage.', frequency: 'Monthly' },
                { law: 'Payment of Bonus Act, 1965', description: 'Annual bonus payout to eligible wage category staff.', frequency: 'Annual' },
                { law: 'Professional Tax Act', description: 'State-wise professional tax deductions and filings.', frequency: 'Monthly' },
                { law: 'Equal Remuneration Act, 1976', description: 'Equal wages for men and women without discrimination.', frequency: 'Continuous' }
            ];

            const mergedLabour = DEFAULT_LABOUR_LAWS.map(dl => {
                const found = labourData.find(s => s.law === dl.law);
                return found || { ...dl, status: 'Review Required', lastChecked: null, nextDueDate: null, notes: '', _id: null };
            });
            labourData.forEach(s => {
                if (!DEFAULT_LABOUR_LAWS.find(dl => dl.law === s.law)) mergedLabour.push(s);
            });

            const labourDeadlines = mergedLabour.map(l => ({
                id: l._id || `default-${l.law.replace(/\s+/g, '-')}`,
                title: l.law,
                dueDate: l.nextDueDate ? new Date(l.nextDueDate).toISOString().split('T')[0] : 'No Due Date Set',
                severity: l.status === 'Non-Compliant' ? 'High' : 'Medium',
                status: l.status === 'Compliant' ? 'Completed' : 'Pending',
                isLabourLaw: true
            }));

            setDeadlines([...recordsDeadlines, ...labourDeadlines]);

            setDocuments(docsData.map(d => ({
                id: d._id,
                title: d.title,
                category: d.category,
                uploadDate: d.createdAt ? new Date(d.createdAt).toISOString().split('T')[0] : '-',
                filePath: d.filePath
            })));
        } catch (err) {
            toast.error(`❌ Sync Failure: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    async function handleUploadChallan(id, file) {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch(`/api/compliance/${id}/upload-challan`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            if (!res.ok) throw new Error("Challan upload failed");
            toast.success("✅ Challan uploaded and filing updated successfully!");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    }

    async function handleUploadSecureDoc(e) {
        e.preventDefault();
        if (!newDoc.file || !newDoc.title) {
            toast.error("Please fill all required fields and choose a file");
            return;
        }
        const formData = new FormData();
        formData.append('title', newDoc.title);
        formData.append('category', newDoc.category);
        formData.append('file', newDoc.file);

        try {
            const res = await fetch('/api/compliance/documents', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            if (!res.ok) throw new Error("Document upload failed");
            toast.success("✅ Secure document uploaded to vault!");
            setShowUploadDocModal(false);
            setNewDoc({ title: '', category: 'Statutory License', file: null });
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    }

    async function handleDownloadDocument(docId, title) {
        try {
            const res = await fetch(`/api/compliance/documents/${docId}/download`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Download failed");
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = title || 'document';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (err) {
            toast.error(`❌ View failed: ${err.message}`);
        }
    }

    async function handleMarkFiled(id) {
        try {
            const res = await fetch(`/api/compliance/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: 'Filed' })
            });
            if (!res.ok) throw new Error("Failed to update filing status");
            toast.success("✅ Statutory filing marked as completed!");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    async function handleMarkDeadlineComplete(id, isLabourLaw, lawName) {
        try {
            const url = isLabourLaw ? '/api/compliance/labour-laws' : `/api/compliance/${id}`;
            const method = isLabourLaw ? 'POST' : 'PUT';
            const body = isLabourLaw ? {
                law: lawName,
                status: 'Compliant',
                lastChecked: new Date().toISOString().split('T')[0],
                nextDueDate: new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0]
            } : { status: 'Completed' };

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error("Failed to update deadline status");
            toast.success("✅ Deadline cleared from tracker.");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    };

    const handleGenerateReport = () => {
        if (activeTab === 'filings') {
            toast.info("Compiling Statutory Compliance Audit...");
            const dataToExport = filings.map(f => ({
                'Filing Type': f.type,
                'Period': f.period,
                'Amount': f.amount,
                'Status': f.status,
                'Date Filed': f.date
            }));
            downloadCSV(dataToExport, 'statutory-filings-report');
            toast.success("✅ Statutory Report Downloaded Successfully!");
        } else if (activeTab === 'deadlines') {
            toast.info("Compiling Deadlines Tracker Audit...");
            const dataToExport = deadlines.map(d => ({
                'Title': d.title,
                'Due Date': d.dueDate,
                'Priority': d.severity,
                'Status': d.status
            }));
            downloadCSV(dataToExport, 'compliance-deadlines-report');
            toast.success("✅ Deadlines Report Downloaded Successfully!");
        } else {
            toast.warn('Please switch to Filings or Deadlines tab to export reports');
        }
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            
            <HRSidebar activeModule="compliance" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 h-screen relative md:ml-64">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Corporate Compliance</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage statutory filings, track legal deadlines, and securely store compliance documents.</p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <button onClick={() => setActiveTab('filings')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'filings' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Filings (PF/ESI/PT)</button>
                        <button onClick={() => setActiveTab('deadlines')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'deadlines' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Deadlines Tracker</button>
                        <button onClick={() => setActiveTab('documents')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'documents' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Legal Documents</button>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button onClick={handleGenerateReport} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">
                        {activeTab === 'deadlines' ? 'Export Deadlines Report' : 'Export Statutory Report'}
                    </button>
                </div>

                {/* TAB 1: FILINGS */}
                {activeTab === 'filings' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Statutory Contributions Tracker</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-white">
                                        <th className="p-4">Filing Type</th>
                                        <th className="p-4">Period</th>
                                        <th className="p-4">Amount Remitted</th>
                                        <th className="p-4 text-center">Status</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                    {filings.map(filing => (
                                        <tr key={filing.id} className="hover:bg-gray-50/50">
                                            <td className="p-4 font-black text-rose-700 text-xs">{filing.type}</td>
                                            <td className="p-4 text-gray-600">{filing.period}</td>
                                            <td className="p-4 font-mono font-black">{filing.amount}</td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${filing.status === 'Filed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                                    {filing.status}
                                                </span>
                                                {filing.status === 'Filed' && <div className="text-[8px] text-gray-400 mt-1">on {filing.date}</div>}
                                            </td>
                                            <td className="p-4 text-right flex justify-end gap-2">
                                                {filing.status === 'Pending' && (
                                                    <button onClick={() => handleMarkFiled(filing.id)} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase shadow hover:bg-rose-700">Mark as Filed</button>
                                                )}
                                                <div className="relative">
                                                    <input 
                                                        type="file" 
                                                        id={`file-upload-${filing.id}`} 
                                                        className="hidden" 
                                                        onChange={(e) => handleUploadChallan(filing.id, e.target.files[0])} 
                                                    />
                                                    <button 
                                                        onClick={() => document.getElementById(`file-upload-${filing.id}`).click()} 
                                                        className="bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase hover:bg-gray-50"
                                                    >
                                                        {filing.documentUrl ? 'Update Challan' : 'Upload Challan'}
                                                    </button>
                                                </div>
                                                {filing.documentUrl && (
                                                    <a 
                                                        href={filing.documentUrl} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer" 
                                                        className="bg-emerald-50 border border-emerald-100 text-emerald-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase hover:bg-emerald-100 flex items-center justify-center"
                                                    >
                                                        View
                                                    </a>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 2: DEADLINES TRACKER */}
                {activeTab === 'deadlines' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {deadlines.map(d => (
                                <div key={d.id} className={`bg-white rounded-3xl p-6 border shadow-sm flex flex-col justify-between ${d.status === 'Completed' ? 'border-gray-200 opacity-60' : 'border-rose-100'}`}>
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${d.severity === 'High' && d.status !== 'Completed' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                                                {d.status === 'Completed' ? 'Cleared' : `${d.severity} Priority`}
                                            </span>
                                            <span className="text-[14px]">📅</span>
                                        </div>
                                        <h3 className={`text-lg font-black leading-tight mb-2 ${d.status === 'Completed' ? 'text-gray-500 line-through' : 'text-gray-900'}`}>{d.title}</h3>
                                        
                                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-xs font-mono font-bold text-gray-600 mb-4 flex gap-2 items-center">
                                            <span className="uppercase text-[9px] tracking-widest text-gray-400">Due:</span>
                                            <span className={d.status !== 'Completed' ? 'text-rose-600' : ''}>{d.dueDate}</span>
                                        </div>
                                    </div>
                                    {d.status !== 'Completed' && (
                                        <button onClick={() => handleMarkDeadlineComplete(d.id, d.isLabourLaw, d.title)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">
                                            Mark Compliance Met
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 3: DOCUMENTS */}
                {activeTab === 'documents' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Legal & Compliance Document Vault</h3>
                            <button onClick={() => setShowUploadDocModal(true)} className="bg-gray-900 hover:bg-black text-white px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md transition-all">+ Upload Secure Document</button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                            {documents.map(doc => (
                                <div key={doc.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-black text-[9px]">PDF</div>
                                            <span className="px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest bg-white border border-gray-200 text-gray-500">{doc.category}</span>
                                        </div>
                                        <h4 className="font-black text-gray-900 mt-3 text-sm">{doc.title}</h4>
                                        <p className="text-[10px] font-mono text-gray-400 mt-2">Added: {doc.uploadDate}</p>
                                    </div>
                                    <button onClick={() => handleDownloadDocument(doc.id, doc.title)} className="mt-5 w-full bg-white border border-gray-300 text-gray-700 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-100 transition-colors shadow-sm">View Document</button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Secure Document Upload Modal */}
                {showUploadDocModal && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Upload Secure Document</h3>
                            <form onSubmit={handleUploadSecureDoc} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Document Title</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. GST Registration Certificate" 
                                        required 
                                        value={newDoc.title} 
                                        onChange={e => setNewDoc({...newDoc, title: e.target.value})} 
                                        className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Category</label>
                                    <select 
                                        value={newDoc.category} 
                                        onChange={e => setNewDoc({...newDoc, category: e.target.value})} 
                                        className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50"
                                    >
                                        <option value="Statutory License">Statutory License</option>
                                        <option value="Incorporation">Incorporation</option>
                                        <option value="Tax Registration">Tax Registration</option>
                                        <option value="Labor Laws">Labor Laws</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">File Upload</label>
                                    <input 
                                        type="file" 
                                        required 
                                        onChange={e => setNewDoc({...newDoc, file: e.target.files[0]})} 
                                        className="w-full p-3 text-xs rounded-xl border border-gray-300 bg-gray-50" 
                                    />
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-gray-100">
                                    <button type="submit" className="flex-1 bg-gray-900 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow hover:bg-black">Upload</button>
                                    <button type="button" onClick={() => setShowUploadDocModal(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase hover:bg-gray-200">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
