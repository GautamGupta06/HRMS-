import { useState, useEffect } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const DOC_TYPE_ICONS = {
  'Offer Letter': '📄',
  'Appointment Letter': '📜',
  'Payslip': '💰',
  'Payslips': '💰',
  'Experience Letter': '🎓',
  'Relieving Letter': '🚪',
  'Appraisal Letter': '⭐',
  'Training Certificate': '🏅',
  'Other': '📁',
};

const DOC_TYPES_LIST = [
  'Offer Letter',
  'Appointment Letter',
  'Payslip',
  'Experience Letter',
  'Relieving Letter',
  'Appraisal Letter',
  'Training Certificate',
  'Other',
];

export default function DocumentsPage() {
  const [activeTab, setActiveTab] = useState('my-docs');

  // --- My Documents State ---
  const [myDocs, setMyDocs] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);

  // --- Upload Form State ---
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadDocType, setUploadDocType] = useState('Offer Letter');
  const [isUploading, setIsUploading] = useState(false);

  // --- Company Policies State ---
  const [policies, setPolicies] = useState([]);
  const [policiesLoading, setPoliciesLoading] = useState(true);

  // --- Employee Profile Context ---
  const [employee, setEmployee] = useState(null);
  const [downloadingType, setDownloadingType] = useState(null);

  const token = localStorage.getItem('authToken');

  // Fetch employee profile context
  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/employees/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setEmployee(data);
        }
      } catch (err) {
        console.error("Failed to load employee profile:", err);
      }
    }
    fetchProfile();
  }, [token]);

  const handleDownloadLetter = async (docType) => {
    if (!employee) {
      toast.error("⚠️ Employee profile context not loaded.");
      return;
    }
    setDownloadingType(docType);
    try {
      const res = await fetch('/api/employees/generate-document', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ empId: employee._id, docType: docType })
      });
      if (!res.ok) {
        let errMsg = "Could not download generated document.";
        try {
          const errData = await res.json();
          if (errData && errData.message) {
            errMsg = errData.message;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docType.replace(/\s+/g, '_')}_${employee.empId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`📄 ${docType} downloaded successfully!`);
    } catch (err) {
      toast.error(err.message.startsWith('❌') ? err.message : `❌ ${err.message}`);
    } finally {
      setDownloadingType(null);
    }
  };

  // Fetch my documents
  async function fetchMyDocs() {
    setDocsLoading(true);
    try {
      const res = await fetch('/api/documents/employee', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load documents.');
      setMyDocs(data.documents || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setDocsLoading(false);
    }
  };

  // Fetch company policies
  async function fetchPolicies() {
    setPoliciesLoading(true);
    try {
      const res = await fetch('/api/documents/company', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load policies.');
      setPolicies(data.documents || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setPoliciesLoading(false);
    }
  };

  useEffect(() => {
    fetchMyDocs();
    fetchPolicies();
  }, []);

  // Handle document upload
  async function handleUpload(e) {
    e.preventDefault();
    if (!uploadFile) {
      toast.warning('⚠️ Please select a file to upload.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('document', uploadFile);
      formData.append('docType', uploadDocType);

      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed.');
      toast.success('✅ Document uploaded successfully!');
      setUploadFile(null);
      setUploadDocType('Offer Letter');
      fetchMyDocs();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Group documents by type
  const groupedDocs = myDocs.reduce((acc, doc) => {
    const type = doc.docType || doc.type || 'Other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(doc);
    return acc;
  }, {});

  const groupKeys = Object.keys(groupedDocs);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="documents" />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-white scrollbar-thin scrollbar-thumb-black">

        {/* Page Header */}
        <div className="border-b border-neutral-100 pb-6">
          <h1 className="text-3xl font-black text-black tracking-tight uppercase">My Documents</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Access your employment documents and company policies</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 bg-white mb-8 flex-wrap">
          {[
            { id: 'my-docs', label: '🗂️ My Documents' },
            { id: 'company-policies', label: '📋 Company Policies' },
            { id: 'official-letters', label: '✉️ Official Letters' }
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

        {/* ==================== TAB 1: MY DOCUMENTS ==================== */}
        {activeTab === 'my-docs' && (
          <div className="space-y-8">

            {/* Upload Section */}
            <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm transition-all duration-300 hover:border-neutral-300">
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest border-b border-neutral-100 pb-3 mb-6">
                Upload Document
              </h3>

              <form onSubmit={handleUpload} className="flex flex-col sm:flex-row gap-5">
                {/* Doc Type Selector */}
                <div className="sm:w-64 flex-shrink-0">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Document Type
                  </label>
                  <select
                    value={uploadDocType}
                    onChange={(e) => setUploadDocType(e.target.value)}
                    disabled={isUploading}
                    className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                  >
                    {DOC_TYPES_LIST.map((t) => (
                      <option key={t} value={t}>{DOC_TYPE_ICONS[t] || '📁'} {t}</option>
                    ))}
                  </select>
                </div>

                {/* File Input */}
                <div className="flex-1">
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    File
                  </label>
                  <label className={`flex items-center gap-4 w-full px-5 py-3.5 rounded-2xl border-2 border-dashed transition-all cursor-pointer shadow-sm ${
                    uploadFile
                      ? 'border-orange-500 bg-orange-50/50'
                      : 'border-neutral-200 bg-neutral-50 hover:border-black hover:bg-white'
                  }`}>
                    <span className="text-xl">{uploadFile ? '📎' : '⬆️'}</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-neutral-600 flex-1 truncate">
                      {uploadFile ? uploadFile.name : 'Click to select file'}
                    </span>
                    {uploadFile && (
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); setUploadFile(null); }}
                        className="w-6 h-6 flex items-center justify-center rounded-full bg-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-black transition-colors"
                      >
                        ✖
                      </button>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,image/*"
                      onChange={(e) => setUploadFile(e.target.files[0] || null)}
                      className="sr-only"
                      disabled={isUploading}
                    />
                  </label>
                </div>

                {/* Upload Button */}
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isUploading || !uploadFile}
                    className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50 flex items-center gap-2 whitespace-nowrap h-full max-h-[50px]"
                  >
                    {isUploading ? (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : '📤'}
                    {isUploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>
              </form>
            </div>

            {/* Documents List */}
            {docsLoading ? (
              <div className="flex items-center justify-center py-24">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 animate-pulse">
                    Loading your documents...
                  </span>
                </div>
              </div>
            ) : groupKeys.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm py-20 text-center">
                <span className="text-5xl block mb-4 opacity-40">📁</span>
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                  No documents found. Upload your first document above.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {groupKeys.map((type) => (
                  <div key={type}>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-black mb-4 flex items-center gap-3">
                      <span>{DOC_TYPE_ICONS[type] || '📁'}</span>
                      {type}
                      <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-500 border border-neutral-200 font-mono text-[9px]">
                        {groupedDocs[type].length}
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                      {groupedDocs[type].map((doc) => (
                        <div
                          key={doc._id}
                          className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 flex items-start gap-4 hover:shadow-md hover:scale-[1.015] transition-all duration-300 group"
                        >
                          {/* Doc Icon */}
                          <div className="w-14 h-14 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-center text-3xl flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                            {DOC_TYPE_ICONS[doc.docType || doc.type] || '📄'}
                          </div>

                          {/* Doc Info */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                            <div>
                              <p className="font-black text-black text-sm truncate tracking-tight">{doc.name || doc.filename}</p>
                              {doc.uploadDate || doc.createdAt ? (
                                <span className="text-[9px] font-bold text-gray-400 block mt-1 uppercase tracking-widest font-mono">
                                  {new Date(doc.uploadDate || doc.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </span>
                              ) : null}
                            </div>
                            <a
                              href={doc.fileUrl || doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="mt-3 inline-flex items-center w-fit gap-1.5 px-3.5 py-1.5 rounded-lg bg-neutral-50 text-black text-[9px] font-black uppercase tracking-widest hover:bg-neutral-100 hover:text-black transition-colors border border-neutral-200 shadow-sm"
                            >
                              ⬇️ Download
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: COMPANY POLICIES ==================== */}
        {activeTab === 'company-policies' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest mb-1">Company Policies</h3>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Official policies and guidelines from the organization</p>
            </div>

            {policiesLoading ? (
              <div className="flex items-center justify-center py-24">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 animate-pulse">
                    Loading policies...
                  </span>
                </div>
              </div>
            ) : policies.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm py-20 text-center">
                <span className="text-5xl block mb-4 opacity-40">📋</span>
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                  No company policies published yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {policies.map((policy) => (
                  <div
                    key={policy._id}
                    className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 flex flex-col gap-5 hover:shadow-md hover:scale-[1.015] transition-all duration-300 group"
                  >
                    {/* Policy Header */}
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-neutral-950 border border-black flex items-center justify-center text-3xl flex-shrink-0 shadow-sm text-white group-hover:scale-105 transition-transform">
                        📋
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-black text-black text-sm leading-tight tracking-tight">{policy.name || policy.title}</h4>
                        {(policy.lastUpdated || policy.updatedAt) && (
                          <span className="text-[9px] font-bold text-gray-400 block mt-1 uppercase tracking-widest font-mono">
                            Updated {new Date(policy.lastUpdated || policy.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    {policy.description && (
                      <p className="text-xs text-neutral-600 font-bold leading-relaxed line-clamp-3">
                        {policy.description}
                      </p>
                    )}

                    {/* View/Download Button */}
                    <a
                      href={policy.fileUrl || policy.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="mt-auto w-full py-3.5 rounded-xl bg-black hover:bg-neutral-900 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md text-center flex items-center justify-center gap-2 active:scale-95"
                    >
                      👁️ View / Download
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: OFFICIAL LETTERS ==================== */}
        {activeTab === 'official-letters' && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest mb-1">Official Letters Request & Download</h3>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Generate and download official company correspondence instantly</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[
                { title: 'Offer Letter', desc: 'Your official job offer letter detailing the baseline terms of employment.', icon: '📄' },
                { title: 'Experience Letter', desc: 'Certificate verifying your employment duration, designation, and work achievements.', icon: '🎓' },
                { title: 'Relieving Letter', desc: 'Formal release certificate confirming exit clearance compliance.', icon: '🚪' }
              ].map((letter) => (
                <div key={letter.title} className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 flex flex-col justify-between gap-5 hover:shadow-md hover:border-black transition-all">
                  <div className="space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-center text-2xl shadow-sm">
                      {letter.icon}
                    </div>
                    <div>
                      <h4 className="font-black text-black text-sm tracking-tight">{letter.title}</h4>
                      <p className="text-xs text-neutral-600 font-bold leading-relaxed mt-2">{letter.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadLetter(letter.title)}
                    disabled={downloadingType !== null}
                    className="w-full py-3.5 bg-black hover:bg-neutral-900 text-white text-[9px] font-black uppercase tracking-widest rounded-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {downloadingType === letter.title ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Generating PDF...
                      </>
                    ) : (
                      <>⬇️ Download PDF</>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
