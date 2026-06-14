import { useState, useEffect } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const ASSET_ICONS = {
  Laptop: '💻',
  Monitor: '🖥️',
  Phone: '📱',
  Keyboard: '⌨️',
  Mouse: '🖱️',
  Chair: '🪑',
  Other: '📦',
};

const CONDITION_COLORS = {
  Excellent: 'bg-neutral-950 text-white border-black',
  Good: 'bg-orange-50 text-orange-600 border-orange-200',
  Fair: 'bg-neutral-50 text-neutral-600 border-neutral-200',
  Poor: 'bg-rose-50 text-rose-600 border-rose-200',
};

export default function AssetsPage() {
  const [activeTab, setActiveTab] = useState('my-assets');

  // --- My Assets State ---
  const [myAssets, setMyAssets] = useState([]);
  const [assetsLoading, setAssetsLoading] = useState(true);

  // --- Report Issue Modal State ---
  const [reportModal, setReportModal] = useState(null); // null | asset object
  const [issueDescription, setIssueDescription] = useState('');
  const [isReporting, setIsReporting] = useState(false);

  // --- Request Form State ---
  const [assetCategories, setAssetCategories] = useState([]);
  const [assetType, setAssetType] = useState('Laptop');
  const [reason, setReason] = useState('');
  const [urgency, setUrgency] = useState('Normal');
  const [isRequesting, setIsRequesting] = useState(false);

  // --- My Past Requests ---
  const [myRequests, setMyRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);

  // --- Return Asset State ---
  const [returnModal, setReturnModal] = useState(null);
  const [returnCondition, setReturnCondition] = useState('Good');
  const [isReturning, setIsReturning] = useState(false);
  const [returnedHistory, setReturnedHistory] = useState(() => {
    const saved = localStorage.getItem('returned_assets_history');
    return saved ? JSON.parse(saved) : [];
  });

  const token = localStorage.getItem('authToken');

  // Fetch asset categories dynamically
  async function fetchCategories() {
    try {
      const res = await fetch('/api/assets/categories', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const cats = data.categories || [];
        setAssetCategories(cats);
        if (cats.length > 0) setAssetType(cats[0]);
      }
    } catch (err) {
      console.error('Failed to load asset categories', err);
    }
  }

  // Fetch assigned assets
  async function fetchMyAssets() {
    setAssetsLoading(true);
    try {
      const res = await fetch('/api/assets?assignedToMe=true', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load assets.');
      setMyAssets(data.assets || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setAssetsLoading(false);
    }
  };

  // Fetch my past requests
  async function fetchMyRequests() {
    setRequestsLoading(true);
    try {
      const res = await fetch('/api/assets/my-requests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load requests.');
      setMyRequests(data.requests || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setRequestsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyAssets();
    fetchMyRequests();
    fetchCategories();
  }, []);

  // Report Issue Submit
  async function handleReportIssue(e) {
    e.preventDefault();
    if (!issueDescription.trim()) {
      toast.warning('⚠️ Please describe the issue before submitting.');
      return;
    }
    setIsReporting(true);
    try {
      const res = await fetch(`/api/assets/${reportModal._id}/report-damage`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ description: issueDescription.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Report submission failed.');
      toast.success('✅ Issue reported successfully!');
      setReportModal(null);
      setIssueDescription('');
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setIsReporting(false);
    }
  };

  // Asset Request Submit
  async function handleRequestAsset(e) {
    e.preventDefault();
    if (!reason.trim()) {
      toast.warning('⚠️ Please provide a reason for your request.');
      return;
    }
    setIsRequesting(true);
    try {
      const res = await fetch('/api/assets/request', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ assetType, reason: reason.trim(), urgency })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Request submission failed.');
      toast.success('🎉 Asset request submitted successfully!');
      setReason('');
      setAssetType(assetCategories[0] || 'Laptop');
      setUrgency('Normal');
      fetchMyRequests();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setIsRequesting(false);
    }
  };

  // Asset Return Submit
  async function handleReturnAssetSubmit(e) {
    e.preventDefault();
    setIsReturning(true);
    try {
      const res = await fetch(`/api/assets/${returnModal._id}/return`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ condition: returnCondition })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Return action failed.');
      toast.success('🎉 Asset return registered successfully!');
      
      // Save to history list
      const newHistoryItem = {
        _id: returnModal._id,
        category: returnModal.category,
        model: returnModal.model || returnModal.name,
        serialNumber: returnModal.serialNumber,
        returnDate: new Date().toISOString(),
        condition: returnCondition
      };
      const updatedHistory = [newHistoryItem, ...returnedHistory];
      setReturnedHistory(updatedHistory);
      localStorage.setItem('returned_assets_history', JSON.stringify(updatedHistory));

      setReturnModal(null);
      fetchMyAssets();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setIsReturning(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      Pending: 'bg-neutral-50 text-neutral-600 border-neutral-200',
      Approved: 'bg-neutral-950 text-white border-black',
      Rejected: 'bg-rose-50 text-rose-600 border-rose-200',
      Fulfilled: 'bg-orange-50 text-orange-600 border-orange-200',
    };
    return map[status] || 'bg-neutral-50 text-neutral-600 border-neutral-200';
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="assets" />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-white scrollbar-thin scrollbar-thumb-black">

        {/* Page Header */}
        <div className="border-b border-neutral-100 pb-6">
          <h1 className="text-3xl font-black text-black tracking-tight uppercase">My Assets</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">View assigned equipment and request new assets</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 bg-white mb-8 flex-wrap">
          {[
            { id: 'my-assets', label: '🗂️ Assigned Assets' },
            { id: 'requests', label: '📋 Requests' },
            { id: 'returned-history', label: '⏳ Returned History' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 border shadow-sm ${
                activeTab === tab.id
                  ? 'bg-black text-white border-black shadow-black/10'
                  : 'bg-white text-gray-400 border-neutral-200 hover:border-black hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ======================= TAB 1: MY ASSETS ======================= */}
        {activeTab === 'my-assets' && (
          <div>
            {assetsLoading ? (
              <div className="flex items-center justify-center py-24">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 animate-pulse">
                    Loading assigned assets...
                  </span>
                </div>
              </div>
            ) : myAssets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <span className="text-5xl opacity-40">📦</span>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                  No assets currently assigned to you.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {myAssets.map((asset) => (
                  <div
                    key={asset._id}
                    className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 flex flex-col gap-5 hover:shadow-md hover:scale-[1.015] transition-all duration-300"
                  >
                    {/* Card Top */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-center text-2xl shadow-sm">
                          {ASSET_ICONS[asset.category] || ASSET_ICONS.Other}
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">
                            {asset.category}
                          </p>
                          <h3 className="font-black text-black text-sm leading-tight tracking-tight">
                            {asset.model || asset.name}
                          </h3>
                        </div>
                      </div>
                      {asset.condition && (
                        <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border ${CONDITION_COLORS[asset.condition] || 'bg-neutral-50 text-neutral-600 border-neutral-200'}`}>
                          {asset.condition}
                        </span>
                      )}
                    </div>

                    {/* Card Details */}
                    <div className="space-y-3 border-t border-neutral-100 pt-4">
                      {asset.serialNumber && (
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Serial No.</span>
                          <span className="font-mono text-[10px] font-black text-black bg-neutral-50 px-2 py-1 rounded border border-neutral-200">{asset.serialNumber}</span>
                        </div>
                      )}
                      {asset.assignedDate && (
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Assigned</span>
                          <span className="text-[10px] font-black text-neutral-800">
                            {new Date(asset.assignedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => { setReportModal(asset); setIssueDescription(''); }}
                        className="flex-1 py-3 rounded-xl border-2 border-neutral-100 text-black text-[9px] font-black uppercase tracking-widest hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-95 shadow-sm"
                      >
                        ⚠️ Report Issue
                      </button>
                      <button
                        type="button"
                        onClick={() => { setReturnModal(asset); setReturnCondition('Good'); }}
                        className="flex-1 py-3 rounded-xl border-2 border-neutral-100 text-black text-[9px] font-black uppercase tracking-widest hover:border-black hover:bg-neutral-50 transition-all active:scale-95 shadow-sm"
                      >
                        ↩️ Return Asset
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================= TAB 2: REQUESTS ======================= */}
        {activeTab === 'requests' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* Request Form */}
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6 h-fit transition-all duration-300 hover:border-neutral-300">
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest border-b border-neutral-100 pb-3">
                New Asset Request
              </h3>

              <form onSubmit={handleRequestAsset} className="space-y-5">
                {/* Asset Type */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Asset Type
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value)}
                    disabled={isRequesting}
                    className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                  >
                    {assetCategories.map((t) => (
                      <option key={t} value={t}>{ASSET_ICONS[t] || ASSET_ICONS.Other} {t}</option>
                    ))}
                  </select>
                </div>

                {/* Urgency */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Urgency
                  </label>
                  <div className="flex gap-3">
                    {['Normal', 'Urgent'].map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUrgency(u)}
                        disabled={isRequesting}
                        className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all active:scale-95 shadow-sm ${
                          urgency === u
                            ? u === 'Urgent'
                              ? 'bg-orange-500 text-white border-orange-500'
                              : 'bg-black text-white border-black'
                            : 'bg-neutral-50 text-neutral-400 border-neutral-200 hover:border-black hover:text-black'
                        }`}
                      >
                        {u === 'Urgent' ? '⚠️' : '✅'} {u}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Reason / Justification
                  </label>
                  <textarea
                    rows={4}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why you need this asset..."
                    required
                    disabled={isRequesting}
                    className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 focus:bg-white text-black placeholder-gray-400 focus:ring-2 focus:ring-black outline-none transition-all resize-none shadow-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isRequesting}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isRequesting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                      Submitting...
                    </>
                  ) : '🚀 Submit Request'}
                </button>
              </form>
            </div>

            {/* Past Requests */}
            <div className="lg:col-span-3 bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6 transition-all duration-300 hover:border-neutral-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                <h3 className="text-[11px] font-black text-black uppercase tracking-widest">
                  My Request History
                </h3>
                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest bg-neutral-50 px-2.5 py-1 rounded-md border border-neutral-100">{myRequests.length} Logs</span>
              </div>

              {requestsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-8 h-8 border-4 border-neutral-200 border-t-black rounded-full animate-spin" />
                </div>
              ) : myRequests.length === 0 ? (
                <div className="text-center py-14">
                  <span className="text-4xl block mb-3 opacity-40">📋</span>
                  <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                    No requests submitted yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myRequests.map((req) => (
                    <div
                      key={req._id}
                      className="flex items-start gap-4 p-5 rounded-2xl border border-neutral-100 bg-neutral-50/60 hover:bg-neutral-50 transition-colors group"
                    >
                      <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-xl flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        {ASSET_ICONS[req.assetType] || ASSET_ICONS.Other}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap mb-1">
                          <span className="font-black text-black text-sm tracking-tight">{req.assetType}</span>
                          <div className="flex items-center gap-2">
                            {req.urgency === 'Urgent' && (
                              <span className="px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest bg-orange-500 text-white shadow-sm">
                                Urgent
                              </span>
                            )}
                            <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border shadow-sm ${getStatusBadge(req.status)}`}>
                              {req.status}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-neutral-600 mt-1 font-bold truncate tracking-wide">{req.reason}</p>
                        {req.createdAt && (
                          <span className="text-[9px] font-black text-gray-400 mt-2 block uppercase tracking-widest font-mono">
                            {new Date(req.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 3: RETURNED HISTORY ======================= */}
        {activeTab === 'returned-history' && (
          <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6 hover:border-neutral-300 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <div>
                <h3 className="text-xs font-black text-black uppercase tracking-widest">Returned Assets History</h3>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Logs of equipment handed back to IT / Admin</p>
              </div>
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest bg-neutral-50 px-2.5 py-1 rounded-md border border-neutral-100">{returnedHistory.length} Logs</span>
            </div>

            {returnedHistory.length === 0 ? (
              <div className="text-center py-16">
                <span className="text-4xl block mb-3 opacity-40">⏳</span>
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                  No returned assets logged.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {returnedHistory.map((item) => (
                  <div key={item._id} className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 flex flex-col justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-xl shadow-sm">
                        {ASSET_ICONS[item.category] || ASSET_ICONS.Other}
                      </div>
                      <div>
                        <span className="block text-[8px] font-black text-gray-400 uppercase tracking-widest">{item.category}</span>
                        <h4 className="text-xs font-black text-black tracking-tight">{item.model}</h4>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-200/50 pt-2 text-[10px] font-bold">
                      <div className="flex justify-between">
                        <span className="text-gray-400 uppercase tracking-wider text-[8px] font-black">Return Date</span>
                        <span className="text-black">{new Date(item.returnDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400 uppercase tracking-wider text-[8px] font-black">Serial No.</span>
                        <span className="font-mono text-black">{item.serialNumber || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400 uppercase tracking-wider text-[8px] font-black">Return Cond.</span>
                        <span className="text-orange-500 uppercase tracking-widest text-[9px] font-black">{item.condition}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* ======================= REPORT ISSUE MODAL ======================= */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl w-full max-w-md p-6 space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[11px] font-black uppercase tracking-widest text-black">Report Issue</h2>
                <p className="text-sm font-black text-neutral-600 mt-1">
                  {ASSET_ICONS[reportModal.category] || '📦'} {reportModal.model || reportModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModal(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 hover:bg-neutral-200 hover:text-black transition-all font-black text-sm active:scale-95"
              >
                ✖
              </button>
            </div>

            <form onSubmit={handleReportIssue} className="space-y-5">
              <div>
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                  Issue Description
                </label>
                <textarea
                  rows={5}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe the problem in detail..."
                  required
                  disabled={isReporting}
                  className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all resize-none shadow-sm"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setReportModal(null)}
                  disabled={isReporting}
                  className="flex-1 py-4 rounded-xl border border-neutral-200 bg-white text-black text-[9px] font-black uppercase tracking-widest hover:border-black transition-all active:scale-95 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReporting}
                  className="flex-1 py-4 rounded-xl bg-black hover:bg-neutral-900 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isReporting ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : '⚠️ Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= RETURN ASSET MODAL ======================= */}
      {returnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl w-full max-w-md p-6 space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[11px] font-black uppercase tracking-widest text-black">Return Assigned Asset</h2>
                <p className="text-sm font-black text-neutral-600 mt-1">
                  {ASSET_ICONS[returnModal.category] || '📦'} {returnModal.model || returnModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnModal(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 hover:bg-neutral-200 hover:text-black transition-all font-black text-sm active:scale-95"
              >
                ✖
              </button>
            </div>

            <form onSubmit={handleReturnAssetSubmit} className="space-y-5">
              <div>
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                  Asset Condition on Return
                </label>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value)}
                  disabled={isReturning}
                  className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                >
                  <option value="Excellent">Excellent Condition</option>
                  <option value="Good">Good Condition</option>
                  <option value="Fair">Fair / Normal Wear</option>
                  <option value="Poor">Poor / Needs Maintenance</option>
                </select>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setReturnModal(null)}
                  disabled={isReturning}
                  className="flex-1 py-4 rounded-xl border border-neutral-200 bg-white text-black text-[9px] font-black uppercase tracking-widest hover:border-black transition-all active:scale-95 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReturning}
                  className="flex-1 py-4 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isReturning ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : '↩️ Complete Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
