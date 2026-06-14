import { useState, useEffect } from 'react';
import EmployeeSidebar from '@/components/EmployeeSidebar';

const token = () => localStorage.getItem('authToken');
const headers = () => ({ Authorization: `Bearer ${token()}` });

const STATUS_STYLES = {
  Compliant: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Non-Compliant': 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Review': 'bg-rose-50 text-rose-700 border-rose-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  Upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inactive: 'bg-gray-100 text-gray-500 border-gray-200',
};

function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-gray-100 text-gray-600 border-gray-200';
  return (
    <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full border ${cls}`}>
      {status}
    </span>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`rounded-2xl p-5 flex items-center gap-4 border ${color}`}>
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{label}</p>
        <p className="text-2xl font-black text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

export default function EmployeeCompliance() {
  const [tab, setTab] = useState('overview');

  const [records, setRecords] = useState([]);
  const [labourLaws, setLabourLaws] = useState([]);
  const [documents, setDocuments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [rRecords, rLaws, rDocs] = await Promise.all([
          fetch('/api/compliance', { headers: headers() }),
          fetch('/api/compliance/labour-laws', { headers: headers() }),
          fetch('/api/compliance/documents', { headers: headers() }),
        ]);

        if (rRecords.ok) setRecords(await rRecords.json());
        if (rLaws.ok) setLabourLaws(await rLaws.json());
        if (rDocs.ok) setDocuments(await rDocs.json());
      } catch (err) {
        setError('Failed to load compliance data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  // ─── Stats ────────────────────────────────────────────────────────────────
  const totalRecords = records.length;
  const compliant = records.filter(r => r.status === 'Compliant').length;
  const nonCompliant = records.filter(r => r.status === 'Non-Compliant').length;
  const overdue = records.filter(r => r.status === 'Overdue' || (r.dueDate && new Date(r.dueDate) < new Date() && r.status !== 'Compliant')).length;

  // ─── Filters ─────────────────────────────────────────────────────────────
  const filterRecords = records.filter(r => {
    const matchSearch = r.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.type?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === 'All' || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const filterLaws = labourLaws.filter(l =>
    l.law?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filterDocs = documents.filter(d =>
    d.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ─── Format Date ─────────────────────────────────────────────────────────
  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <EmployeeSidebar activeModule="compliance" />

      <div className="flex-1 ml-0 md:ml-64 p-6 md:p-10 overflow-y-auto">
        {/* ─── Header ─────────────────────────────────────────────────── */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-3xl">⚖️</span>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">Compliance & Policies</h1>
              <p className="text-sm text-gray-500 font-medium mt-0.5">
                Stay informed on company-wide compliance rules, labour laws, and official documents.
              </p>
            </div>
          </div>
        </div>

        {/* ─── Stats Row ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon="📋" label="Total Records" value={totalRecords} color="bg-white border-gray-100" />
          <StatCard icon="✅" label="Compliant" value={compliant} color="bg-white border-emerald-100" />
          <StatCard icon="❌" label="Non-Compliant" value={nonCompliant} color="bg-white border-red-100" />
          <StatCard icon="⏰" label="Overdue" value={overdue} color="bg-white border-rose-100" />
        </div>

        {/* ─── Tabs ───────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Tab bar */}
          <div className="flex gap-0 border-b border-gray-100 overflow-x-auto">
            {[
              { id: 'overview', label: '📊 Overview', },
              { id: 'laws', label: '📜 Labour Laws' },
              { id: 'documents', label: '📁 Policy Docs' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-6 py-4 text-sm font-bold transition-all whitespace-nowrap border-b-2 ${tab === t.id
                  ? 'border-rose-600 text-rose-700 bg-rose-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search + Filter bar */}
          <div className="flex flex-col sm:flex-row gap-3 p-5 border-b border-gray-100">
            <input
              type="search"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search compliance records, laws, or documents..."
              className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
            />
            {tab === 'overview' && (
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-rose-300"
              >
                {['All', 'Compliant', 'Non-Compliant', 'Pending', 'Under Review', 'Overdue'].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>

          {/* ─── Content ──────────────────────────────────────────────── */}
          <div className="p-5">
            {loading && (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-4 border-rose-200 border-t-rose-600 rounded-full" />
              </div>
            )}
            {error && !loading && (
              <div className="text-center py-20">
                <span className="text-4xl">⚠️</span>
                <p className="mt-3 text-gray-500 font-medium">{error}</p>
              </div>
            )}

            {/* ─── Overview Tab ──────────────────────────────────────── */}
            {!loading && !error && tab === 'overview' && (
              <>
                {filterRecords.length === 0 ? (
                  <div className="text-center py-20">
                    <span className="text-5xl">📋</span>
                    <p className="mt-4 text-gray-500 font-semibold text-lg">No compliance records found</p>
                    <p className="text-gray-400 text-sm mt-1">Your Admin/HR team will add records here.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50">
                          {['Title', 'Type', 'Due Date', 'Status', 'Description'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-black text-gray-500 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {filterRecords.map(r => (
                          <tr key={r._id} className="hover:bg-gray-50/70 transition-colors">
                            <td className="px-4 py-3.5 font-bold text-gray-900">{r.title || '—'}</td>
                            <td className="px-4 py-3.5">
                              <span className="text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-full">
                                {r.type || '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-gray-600 font-medium">{formatDate(r.dueDate)}</td>
                            <td className="px-4 py-3.5"><StatusBadge status={r.status} /></td>
                            <td className="px-4 py-3.5 text-gray-500 max-w-xs truncate">{r.description || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* ─── Labour Laws Tab ───────────────────────────────────── */}
            {!loading && !error && tab === 'laws' && (
              <>
                {filterLaws.length === 0 ? (
                  <div className="text-center py-20">
                    <span className="text-5xl">📜</span>
                    <p className="mt-4 text-gray-500 font-semibold text-lg">No labour laws found</p>
                    <p className="text-gray-400 text-sm mt-1">Your Admin/HR team will configure labour laws here.</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filterLaws.map((law, i) => (
                      <div key={law._id || i} className="rounded-2xl border border-gray-100 p-5 bg-white shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-lg">📜</span>
                              <h3 className="font-black text-gray-900 text-base">{law.law}</h3>
                            </div>
                            <p className="text-gray-500 text-sm leading-relaxed">{law.description || 'No description provided.'}</p>
                            <div className="flex flex-wrap gap-4 mt-4 text-xs font-semibold text-gray-500">
                              <span>🔁 Frequency: <span className="text-gray-700 font-bold">{law.frequency || '—'}</span></span>
                              <span>📅 Last Checked: <span className="text-gray-700 font-bold">{formatDate(law.lastChecked)}</span></span>
                              <span>⏭ Next Due: <span className="text-gray-700 font-bold">{formatDate(law.nextDueDate)}</span></span>
                            </div>
                          </div>
                          <div className="shrink-0">
                            <StatusBadge status={law.status || 'Pending'} />
                          </div>
                        </div>
                        {law.notes && (
                          <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-800 font-medium">
                            📝 Notes: {law.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ─── Documents Tab ─────────────────────────────────────── */}
            {!loading && !error && tab === 'documents' && (
              <>
                {filterDocs.length === 0 ? (
                  <div className="text-center py-20">
                    <span className="text-5xl">📁</span>
                    <p className="mt-4 text-gray-500 font-semibold text-lg">No policy documents found</p>
                    <p className="text-gray-400 text-sm mt-1">Your Admin/HR team will upload policy documents here.</p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filterDocs.map((doc, i) => {
                      const isExpired = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                      const ext = doc.filePath?.split('.').pop()?.toUpperCase() || 'FILE';
                      return (
                        <div key={doc._id || i} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-black text-white shadow-sm
                              ${ext === 'PDF' ? 'bg-red-500' : ext === 'DOC' || ext === 'DOCX' ? 'bg-rose-500' : 'bg-gray-500'}`}>
                              {ext.slice(0, 3)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-gray-900 truncate">{doc.title}</p>
                              <p className="text-xs text-gray-500 font-medium">{doc.category || 'General'}</p>
                            </div>
                          </div>

                          <div className="text-xs text-gray-500 space-y-1">
                            <div className="flex justify-between">
                              <span>Uploaded by</span>
                              <span className="font-semibold text-gray-700">{doc.uploadedBy?.name || 'Admin'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Date</span>
                              <span className="font-semibold text-gray-700">{formatDate(doc.createdAt)}</span>
                            </div>
                            {doc.expiryDate && (
                              <div className="flex justify-between">
                                <span>Expires</span>
                                <span className={`font-semibold ${isExpired ? 'text-red-600' : 'text-gray-700'}`}>
                                  {formatDate(doc.expiryDate)} {isExpired && '(Expired)'}
                                </span>
                              </div>
                            )}
                          </div>

                          <a
                            href={`/api/compliance/documents/${doc._id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-auto w-full flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-sm py-2.5 rounded-xl border border-rose-200 transition-colors"
                          >
                            ⬇️ Download
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
