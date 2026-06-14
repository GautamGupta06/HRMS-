import { useState, useEffect } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase();
  const cfg =
    s === 'approved' || s === 'paid' || s === 'credited'
      ? 'bg-neutral-950 text-white border-black'
      : s === 'rejected' || s === 'failed'
      ? 'bg-rose-50 text-rose-600 border-rose-200'
      : 'bg-neutral-50 text-neutral-600 border-neutral-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-black border uppercase tracking-widest shadow-sm ${cfg}`}
    >
      {status || 'Pending'}
    </span>
  );
};

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="animate-pulse bg-white rounded-3xl border border-neutral-200 p-6 space-y-4 shadow-sm">
    <div className="h-3 bg-neutral-100 rounded w-1/3" />
    <div className="h-6 bg-neutral-100 rounded w-1/2" />
    <div className="h-3 bg-neutral-100 rounded w-1/4" />
  </div>
);

// ─── Currency Formatter ───────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

// ─── API base ─────────────────────────────────────────────────────────────────
const API = '';

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('authToken')}`,
  'Content-Type': 'application/json',
});

// ─── TAB IDs ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'payslips', label: 'Payslips', icon: '📄' },
  { id: 'salary-breakup', label: 'Salary Breakup', icon: '📊' },
  { id: 'loans', label: 'Loans & Advances', icon: '💳' },
  { id: 'reimbursements', label: 'Reimbursements', icon: '🧾' },
];

// ══════════════════════════════════════════════════════════════════════════════
//  TAB 1 — PAYSLIPS
// ══════════════════════════════════════════════════════════════════════════════
function PayslipsTab() {
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/payroll/my-payslips`, { headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load payslips.');
        setPayslips(data.payslips || data || []);
      } catch (err) {
        toast.error(`❌ ${err.message}`);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleDownloadPDF(payslip) {
    setDownloading(payslip._id);
    try {
      const res = await fetch(`${API}/api/payroll/payslip/${payslip._id}/pdf`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('PDF generation failed.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Payslip_${payslip.month || payslip._id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('✅ Payslip downloaded successfully!');
    } catch (err) {
      // Fallback: generate PDF from payslip data in browser
      try {
        generateClientPDF(payslip);
        toast.success('✅ Payslip downloaded (client-generated).');
      } catch {
        toast.error(`❌ ${err.message}`);
      }
    } finally {
      setDownloading(null);
    }
  };

  // Simple client-side PDF fallback using print
  const generateClientPDF = (payslip) => {
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>Payslip</title>
      <style>body{font-family:sans-serif;padding:40px;color:#111}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ddd;padding:8px}th{background:#f5f5f5}</style>
      </head><body>
      <h2>Payslip — ${payslip.month || 'N/A'}</h2>
      <table>
        <tr><th>Component</th><th>Amount</th></tr>
        <tr><td>Basic Salary</td><td>${fmt(payslip.basic)}</td></tr>
        <tr><td>HRA</td><td>${fmt(payslip.hra)}</td></tr>
        <tr><td>Allowances</td><td>${fmt(payslip.allowances)}</td></tr>
        <tr><td>PF Deduction</td><td>- ${fmt(payslip.pfDeduction)}</td></tr>
        <tr><td>TDS Deduction</td><td>- ${fmt(payslip.tdsDeduction)}</td></tr>
        <tr><th>Net Pay</th><th>${fmt(payslip.netPay)}</th></tr>
      </table>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-black tracking-tight">My Payslips</h2>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Monthly salary credit records</p>
        </div>
        <span className="text-xs font-black text-gray-400 uppercase tracking-widest bg-neutral-50 px-3 py-1 rounded-md border border-neutral-200">
          {payslips.length} records
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : payslips.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-neutral-200 shadow-sm text-center">
          <div className="text-5xl mb-4 opacity-40">📄</div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No payslips found</p>
          <p className="text-xs text-gray-300 mt-1 font-bold">Payslips will appear here once processed by payroll.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {payslips.map((ps) => (
            <div
              key={ps._id}
              className="group bg-white rounded-3xl border border-neutral-200 shadow-sm hover:shadow-md hover:scale-[1.015] hover:border-neutral-300 transition-all duration-300 overflow-hidden flex flex-col"
            >
              {/* Card Top Accent */}
              <div className="h-1.5 bg-gradient-to-r from-orange-500 to-orange-600" />
              <div className="p-6 space-y-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Pay Period</span>
                    <p className="text-base font-black text-black mt-0.5 tracking-tight">
                      {ps.month || (ps.periodStart ? new Date(ps.periodStart).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : 'N/A')}
                    </p>
                  </div>
                  <StatusBadge status={ps.status || 'Paid'} />
                </div>

                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200 shadow-sm">
                    <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Gross Pay</span>
                    <span className="text-sm font-black text-black">{fmt(ps.grossPay || ps.gross)}</span>
                  </div>
                  <div className="bg-neutral-950 rounded-2xl p-4 border border-black shadow-sm">
                    <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Net Pay</span>
                    <span className="text-sm font-black text-white">{fmt(ps.netPay || ps.net)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center text-[10px] text-gray-400 font-bold border-t border-neutral-100 pt-4 flex-1">
                  <div>
                    <div className="font-black text-black text-xs">{fmt(ps.pfDeduction || ps.pf)}</div>
                    <div className="uppercase tracking-widest text-[9px] mt-0.5">PF</div>
                  </div>
                  <div>
                    <div className="font-black text-black text-xs">{fmt(ps.tdsDeduction || ps.tds)}</div>
                    <div className="uppercase tracking-widest text-[9px] mt-0.5">TDS</div>
                  </div>
                  <div>
                    <div className="font-black text-black text-xs">{fmt(ps.allowances)}</div>
                    <div className="uppercase tracking-widest text-[9px] mt-0.5">Allow.</div>
                  </div>
                </div>

                <button
                  onClick={() => handleDownloadPDF(ps)}
                  disabled={downloading === ps._id}
                  className="w-full mt-auto py-3.5 rounded-2xl bg-neutral-100 hover:bg-neutral-200 text-black text-[9px] font-black uppercase tracking-widest transition-all shadow-sm active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2 border border-neutral-200"
                >
                  {downloading === ps._id ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>⬇️ Download PDF</>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  TAB 2 — SALARY BREAKUP
// ══════════════════════════════════════════════════════════════════════════════
function SalaryBreakupTab() {
  const [profile, setProfile] = useState(null);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/employees/profile`, { headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load salary details.');
        setProfile(data.employee || data);

        const settingsRes = await fetch(`${API}/api/company-settings`, { headers: authHeaders() });
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setCompanySettings(settingsData);
        }
      } catch (err) {
        toast.error(`❌ ${err.message}`);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse h-14 bg-neutral-100 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-20 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">
        No salary data available.
      </div>
    );
  }

  const isPfConfigured = !!companySettings?.payrollSettings?.isPfConfigured;
  const base = profile.baseSalary || profile.salary || 0;

  if (!isPfConfigured || base === 0) {
    return (
      <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-20 text-center flex flex-col items-center justify-center min-h-[300px]">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-sm font-black text-black uppercase tracking-widest mb-2">Salary is not structured</h3>
        <p className="text-xs text-gray-400 font-bold max-w-md uppercase tracking-wider">
          Salary structure is not defined by the admin yet.
        </p>
      </div>
    );
  }

  const hra = profile.hra || Math.round(base * 0.4);
  const allowances = profile.allowances || profile.specialAllowance || Math.round(base * 0.2);
  const pf = isPfConfigured ? (profile.pfDeduction || Math.round(base * 0.12)) : 0;
  const tds = profile.tdsDeduction || profile.tds || Math.round(base * 0.1);
  const gross = base + hra + allowances;
  const net = gross - pf - tds;

  const components = [
    { label: 'Basic Salary', type: 'earning', value: base },
    { label: 'House Rent Allowance (HRA)', type: 'earning', value: hra },
    { label: 'Special Allowances', type: 'earning', value: allowances },
    { label: 'Gross Salary', type: 'gross', value: gross },
    { label: 'Provident Fund (PF)', type: 'deduction', value: pf, isNotConfigured: !isPfConfigured },
    { label: 'Tax Deducted at Source (TDS)', type: 'deduction', value: tds },
    { label: 'Net Take-Home', type: 'net', value: net },
  ];

  const revisions = profile.salaryRevisions || profile.revisionHistory || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-black tracking-tight">Salary Breakup</h2>
        <p className="text-xs text-gray-400 font-bold mt-1 uppercase tracking-wider">Annual CTC breakdown and component details</p>
      </div>

      {/* CTC Banner */}
      <div className="relative overflow-hidden bg-black rounded-[2rem] p-8 text-white shadow-xl shadow-black/10 border border-neutral-800">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full border-[30px] border-white/20" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full border-[20px] border-white/20" />
        </div>
        <div className="relative z-10">
          <span className="text-[10px] font-black uppercase tracking-widest text-orange-500">Annual CTC</span>
          <div className="text-5xl font-black mt-2 tracking-tighter">{fmt(gross * 12)}</div>
          <div className="flex flex-wrap gap-8 mt-8">
            <div>
              <div className="text-[9px] text-gray-400 uppercase tracking-widest font-black mb-1">Monthly Gross</div>
              <div className="text-xl font-black">{fmt(gross)}</div>
            </div>
            <div className="w-px bg-neutral-800" />
            <div>
              <div className="text-[9px] text-gray-400 uppercase tracking-widest font-black mb-1">Monthly Net</div>
              <div className="text-xl font-black text-orange-400">{fmt(net)}</div>
            </div>
            <div className="w-px bg-neutral-800" />
            <div>
              <div className="text-[9px] text-gray-400 uppercase tracking-widest font-black mb-1">Total Deductions</div>
              <div className="text-xl font-black">{fmt(pf + tds)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Breakup Table */}
      <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-1">
        <div className="px-6 py-5 border-b border-neutral-100 bg-neutral-50 rounded-t-[1.3rem]">
          <h3 className="text-[11px] font-black text-black uppercase tracking-widest">Monthly Component Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-white text-[9px] font-black text-gray-400 uppercase tracking-widest border-b border-neutral-100">
                <th className="px-6 py-4 text-left">Component</th>
                <th className="px-6 py-4 text-left">Type</th>
                <th className="px-6 py-4 text-right">Monthly</th>
                <th className="px-6 py-4 text-right">Annual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {components.map((c) => (
                <tr
                  key={c.label}
                  className={`text-sm transition-colors ${
                    c.type === 'net'
                      ? 'bg-neutral-50/80'
                      : c.type === 'gross'
                      ? 'bg-neutral-50/50'
                      : 'hover:bg-neutral-50/40'
                  }`}
                >
                  <td className={`px-6 py-4 font-bold ${c.type === 'net' ? 'text-black font-black' : 'text-gray-800'}`}>
                    {c.label}
                  </td>
                  <td className="px-6 py-4">
                    {c.type === 'earning' && (
                      <span className="text-[9px] font-black bg-neutral-100 text-neutral-600 border border-neutral-200 px-2.5 py-1 rounded-md uppercase tracking-widest">
                        Earning
                      </span>
                    )}
                    {c.type === 'deduction' && (
                      <span className="text-[9px] font-black bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1 rounded-md uppercase tracking-widest">
                        Deduction
                      </span>
                    )}
                    {(c.type === 'gross' || c.type === 'net') && (
                      <span className="text-[9px] font-black bg-neutral-950 text-white border border-black px-2.5 py-1 rounded-md uppercase tracking-widest shadow-sm">
                        {c.type === 'gross' ? 'Subtotal' : 'Net Pay'}
                      </span>
                    )}
                  </td>
                  <td className={`px-6 py-4 text-right font-mono font-black ${c.type === 'deduction' ? 'text-rose-600' : c.type === 'net' ? 'text-black' : 'text-black'}`}>
                    {c.isNotConfigured ? "Not Structured" : (c.type === 'deduction' ? `- ${fmt(c.value)}` : fmt(c.value))}
                  </td>
                  <td className={`px-6 py-4 text-right font-mono text-sm ${c.type === 'deduction' ? 'text-rose-400' : 'text-gray-500'} font-bold`}>
                    {c.isNotConfigured ? "Not Structured" : (c.type === 'deduction' ? `- ${fmt(c.value * 12)}` : fmt(c.value * 12))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revision History */}
      <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-1">
        <div className="px-6 py-5 border-b border-neutral-100 bg-neutral-50 rounded-t-[1.3rem]">
          <h3 className="text-[11px] font-black text-black uppercase tracking-widest">Salary Revision History</h3>
        </div>
        <div className="p-6">
          {revisions.length === 0 ? (
            <div className="text-center py-12 text-[10px] font-black text-gray-400 uppercase tracking-widest">
              No revision history on record.
            </div>
          ) : (
            <div className="space-y-4">
              {revisions.map((r, i) => (
                <div key={i} className="flex items-center justify-between p-5 rounded-2xl border border-neutral-200 bg-neutral-50 hover:bg-white hover:shadow-sm hover:border-black transition-all">
                  <div>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                      {r.effectiveDate ? new Date(r.effectiveDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'N/A'}
                    </span>
                    <p className="text-sm font-black text-black mt-1">{r.reason || 'Annual Increment'}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-black">+ {fmt(r.incrementAmount || (r.newSalary - r.oldSalary))}</div>
                    <div className="text-[10px] font-bold text-gray-500 font-mono mt-1 uppercase tracking-widest">{fmt(r.newSalary)} /mo</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PF Details & Form 16 Tax Documents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* PF Details Card */}
        <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-6 space-y-6 hover:border-neutral-300 transition-all">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-xs font-black text-black uppercase tracking-widest">Provident Fund (PF) Registry</h3>
            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Corporate Retirement Scheme</p>
          </div>
          
          <div className="space-y-4">
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
              <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Universal Account Number (UAN)</span>
              <span className="text-sm font-mono font-black text-black tracking-wider">
                {companySettings?.payrollSettings?.corporateUan || "Not Structured"}
              </span>
            </div>

            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
              <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">PF Account Number</span>
              <span className="text-xs font-mono font-black text-black tracking-wider">
                {companySettings?.payrollSettings?.corporatePfAccountNumber || "Not Structured"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                <span className="block text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Contribution %</span>
                <span className="text-xs font-black text-black">12% of Basic</span>
              </div>
              <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                <span className="block text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Employer Match</span>
                <span className="text-xs font-black text-orange-500">100% matched</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form 16 Tax Documents Card */}
        <div className="bg-neutral-950 text-white rounded-3xl border border-neutral-900 shadow-xl overflow-hidden p-6 space-y-6 hover:border-neutral-800 transition-all flex flex-col justify-between">
          <div>
            <div className="border-b border-neutral-800 pb-3">
              <h3 className="text-xs font-black text-white uppercase tracking-widest">Form 16 & Tax Documents</h3>
              <p className="text-[9px] font-bold text-orange-500 uppercase tracking-wider mt-0.5">Income Tax Act declarations</p>
            </div>
            
            <p className="text-[11px] font-medium text-neutral-400 mt-4 leading-relaxed">
              Download your Form 16 tax statement (Part A & Part B) for your annual tax declarations and filings.
            </p>
          </div>

          <div className="space-y-4">
            <div className="bg-neutral-900 p-4 rounded-2xl border border-neutral-800 flex items-center justify-between">
              <div>
                <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest mb-0.5">Document Year</span>
                <span className="text-xs font-black text-white">FY 2025 - 2026 (Staged)</span>
              </div>
              <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded">Tax Declared</span>
            </div>

            <button
              type="button"
              onClick={() => {
                const win = window.open('', '_blank');
                win.document.write(`
                  <html><head><title>Form 16 - ${profile.name}</title>
                  <style>body{font-family:sans-serif;padding:40px;color:#111;line-height:1.6}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border:1px solid #ddd;padding:8px}th{background:#f5f5f5}</style>
                  </head><body>
                  <h2>FORM NO. 16</h2>
                  <p>Certificate under section 203 of the Income-tax Act, 1961 for tax deducted at source from income under the head "Salaries".</p>
                  <hr/>
                  <p><strong>Employee Name:</strong> ${profile.name}</p>
                  <p><strong>PAN:</strong> ASDP8765G</p>
                  <p><strong>UAN:</strong> ${companySettings?.payrollSettings?.corporateUan || "Not Structured"}</p>
                  <p><strong>Assessment Year:</strong> 2026-2027</p>
                  <table>
                    <tr><th>Description</th><th>Amount (Rs.)</th></tr>
                    <tr><td>Gross Salary (Section 17)</td><td>${fmt(gross * 12)}</td></tr>
                    <tr><td>Standard Deduction (Section 16)</td><td>Rs. 75,000</td></tr>
                    <tr><td>Tax Deducted at Source (TDS)</td><td>${fmt(tds * 12)}</td></tr>
                    <tr><td>Provident Fund Deduction</td><td>${fmt(pf * 12)}</td></tr>
                  </table>
                  </body></html>
                `);
                win.document.close();
                win.print();
                toast.success("📄 Form 16 print preview triggered.");
              }}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              ⬇️ Download Form 16 (Part A & B)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  TAB 3 — LOANS & ADVANCES
// ══════════════════════════════════════════════════════════════════════════════
function LoansTab() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [expandedLoan, setExpandedLoan] = useState(null);

  // Form
  const [form, setForm] = useState({ amount: '', reason: '', repaymentMonths: '' });

  async function fetchLoans() {
    try {
      const res = await fetch(`${API}/api/payroll/loans`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load loan records.');
      setLoans(data.loans || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLoans(); }, []);

  async function handleApply(e) {
    e.preventDefault();
    if (!form.amount || !form.reason || !form.repaymentMonths) {
      toast.error('⚠️ All fields are required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/payroll/loans`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          amount: Number(form.amount),
          reason: form.reason.trim(),
          repaymentMonths: Number(form.repaymentMonths),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Loan application failed.');
      toast.success('🎉 Loan application submitted for review!');
      setForm({ amount: '', reason: '', repaymentMonths: '' });
      fetchLoans();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-black text-black tracking-tight">Loans & Advances</h2>
        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Apply for salary advances and track repayments</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Apply Form */}
        <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 space-y-6 h-fit hover:border-neutral-300 transition-colors">
          <h3 className="text-[11px] font-black text-black uppercase tracking-widest border-b border-neutral-100 pb-3">
            New Loan Application
          </h3>

          <form onSubmit={handleApply} className="space-y-5">
            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                Loan Amount (₹)
              </label>
              <input
                type="number"
                min="1000"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="e.g. 50000"
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
              />
            </div>
            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                Repayment Period (Months)
              </label>
              <select
                value={form.repaymentMonths}
                onChange={(e) => setForm({ ...form, repaymentMonths: e.target.value })}
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
              >
                <option value="">Select duration</option>
                {[3, 6, 9, 12, 18, 24, 36].map((m) => (
                  <option key={m} value={m}>{m} Months</option>
                ))}
              </select>
            </div>

            {form.amount && form.repaymentMonths && (
              <div className="p-4 bg-neutral-950 border border-black shadow-sm rounded-2xl text-center">
                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                  Monthly EMI ≈ {fmt(Math.ceil(form.amount / form.repaymentMonths))}
                </span>
              </div>
            )}

            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                Reason for Loan
              </label>
              <textarea
                rows={3}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Brief reason for the advance..."
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 focus:bg-white text-black placeholder-gray-400 focus:ring-2 focus:ring-black outline-none transition-all resize-none shadow-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>

        {/* Loans List */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
          ) : loans.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-neutral-200 shadow-sm">
              <div className="text-5xl mb-4 opacity-40">💳</div>
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">No loan records</p>
            </div>
          ) : (
            loans.map((loan) => {
              const emi = loan.repaymentMonths ? Math.ceil((loan.amount) / loan.repaymentMonths) : 0;
              const isExpanded = expandedLoan === loan._id;
              return (
                <div key={loan._id} className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden hover:shadow-md hover:border-neutral-300 transition-all duration-300 group">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1.5">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                          Applied {loan.createdAt ? new Date(loan.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                        </span>
                        <p className="text-xl font-black text-black tracking-tight">{fmt(loan.amount)}</p>
                        <p className="text-xs font-bold text-gray-500 max-w-xs">{loan.reason}</p>
                      </div>
                      <div className="text-right space-y-3">
                        <StatusBadge status={loan.status} />
                        <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest font-mono">{loan.repaymentMonths} months • {fmt(emi)}/mo</div>
                      </div>
                    </div>

                    {/* Repayment Schedule Toggle */}
                    {loan.status?.toLowerCase() === 'approved' && loan.repaymentSchedule?.length > 0 && (
                      <button
                        onClick={() => setExpandedLoan(isExpanded ? null : loan._id)}
                        className="mt-6 text-[9px] font-black text-black hover:text-orange-500 uppercase tracking-widest flex items-center gap-2 transition-colors bg-neutral-50 px-4 py-2 rounded-xl border border-neutral-200 group-hover:border-black"
                      >
                        {isExpanded ? '▲ Hide' : '▼ View'} Repayment Schedule
                      </button>
                    )}
                  </div>

                  {/* Repayment Schedule */}
                  {isExpanded && loan.repaymentSchedule?.length > 0 && (
                    <div className="border-t border-neutral-100 bg-neutral-50/50 p-2">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-[9px] font-black text-gray-400 uppercase tracking-widest border-b border-neutral-200">
                            <th className="px-5 py-3 text-left">Month</th>
                            <th className="px-5 py-3 text-right">EMI</th>
                            <th className="px-5 py-3 text-right">Balance</th>
                            <th className="px-5 py-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {loan.repaymentSchedule.map((s, i) => (
                            <tr key={i} className="hover:bg-white transition-colors font-bold">
                              <td className="px-5 py-4 text-black text-[10px] uppercase tracking-wider">
                                {s.month || `Month ${i + 1}`}
                              </td>
                              <td className="px-5 py-4 text-right font-mono font-black text-black">{fmt(s.amount || emi)}</td>
                              <td className="px-5 py-4 text-right font-mono text-gray-500">{fmt(s.balance)}</td>
                              <td className="px-5 py-4 text-right">
                                <StatusBadge status={s.status || (new Date(s.dueDate) < new Date() ? 'Paid' : 'Upcoming')} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  TAB 4 — REIMBURSEMENTS
// ══════════════════════════════════════════════════════════════════════════════
const EXPENSE_CATEGORIES = [
  'Travel', 'Accommodation', 'Meals', 'Internet / Communication',
  'Office Supplies', 'Medical', 'Training / Courses', 'Other',
];

function ReimbursementsTab() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    category: '',
    amount: '',
    description: '',
    date: '',
  });

  async function fetchClaims() {
    try {
      const res = await fetch(`${API}/api/expenses`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load reimbursement claims.');
      setClaims(data.expenses || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchClaims(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.category || !form.amount || !form.description || !form.date) {
      toast.error('⚠️ All fields are required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          category: form.category,
          amount: Number(form.amount),
          description: form.description.trim(),
          date: form.date,
          type: 'reimbursement',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Claim submission failed.');
      toast.success('🎉 Reimbursement claim submitted successfully!');
      setForm({ category: '', amount: '', description: '', date: '' });
      fetchClaims();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const totalPending = claims.filter(c => c.status?.toLowerCase() === 'pending').reduce((s, c) => s + (c.amount || 0), 0);
  const totalApproved = claims.filter(c => c.status?.toLowerCase() === 'approved').reduce((s, c) => s + (c.amount || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-black text-black tracking-tight">Reimbursements</h2>
        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Submit and track expense reimbursement claims</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Claims', value: claims.length, unit: 'records', color: 'bg-white text-black border-neutral-200' },
          { label: 'Pending Amount', value: fmt(totalPending), color: 'bg-orange-50 text-orange-500 border-orange-200' },
          { label: 'Approved Amount', value: fmt(totalApproved), color: 'bg-black text-white border-black' },
        ].map((s, i) => (
          <div key={i} className={`rounded-3xl border p-6 shadow-sm hover:scale-[1.02] transition-transform duration-300 ${s.color}`}>
            <div className={`text-[9px] font-black uppercase tracking-widest ${s.color.includes('bg-black') ? 'text-gray-400' : 'text-gray-500'}`}>{s.label}</div>
            <div className="text-2xl font-black mt-2 tracking-tight">{s.value}</div>
            {s.unit && <div className={`text-[9px] font-bold mt-1 uppercase tracking-widest font-mono ${s.color.includes('bg-black') ? 'text-gray-500' : 'text-gray-400'}`}>{s.unit}</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Submit Form */}
        <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 space-y-6 h-fit hover:border-neutral-300 transition-colors">
          <h3 className="text-[11px] font-black text-black uppercase tracking-widest border-b border-neutral-100 pb-3">
            New Claim
          </h3>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
              >
                <option value="">Select category</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Amount (₹)</label>
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="e.g. 2500"
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
              />
            </div>

            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Expense Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
              />
            </div>

            <div>
              <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the expense..."
                disabled={submitting}
                className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 focus:bg-white text-black placeholder-gray-400 focus:ring-2 focus:ring-black outline-none transition-all resize-none shadow-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </button>
          </form>
        </div>

        {/* Claims List */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            [...Array(4)].map((_, i) => <SkeletonCard key={i} />)
          ) : claims.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-neutral-200 shadow-sm">
              <div className="text-5xl mb-4 opacity-40">🧾</div>
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">No claims submitted</p>
            </div>
          ) : (
            claims.map((claim) => (
              <div
                key={claim._id}
                className="bg-white rounded-3xl border border-neutral-200 shadow-sm hover:shadow-md hover:scale-[1.015] hover:border-neutral-300 transition-all duration-300 p-6"
              >
                <div className="flex items-start justify-between gap-5">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-[9px] font-black bg-neutral-100 text-neutral-600 border border-neutral-200 px-2.5 py-1 rounded-md uppercase tracking-widest">
                        {claim.category}
                      </span>
                      <StatusBadge status={claim.status} />
                    </div>
                    <p className="text-sm font-bold text-black mt-3 truncate tracking-tight">{claim.description}</p>
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest font-mono block mt-1">
                      {claim.date ? new Date(claim.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                    </span>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-xl font-black text-black tracking-tight">{fmt(claim.amount)}</div>
                    {claim.settledDate && (
                      <div className="text-[9px] font-black uppercase tracking-widest text-emerald-500 mt-2 font-mono">
                        Settled {new Date(claim.settledDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    )}
                    {claim.rejectionReason && (
                      <div className="text-[10px] font-bold text-rose-500 mt-1 max-w-[160px] text-right">
                        {claim.rejectionReason}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  ROOT COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
export default function EmployeePayroll() {
  const [activeTab, setActiveTab] = useState('payslips');

  return (
    <div className="min-h-screen flex bg-[#f8fafc] font-sans">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="payroll" />

      <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64">

        {/* Page Header */}
        <div className="border-b border-gray-100 pb-6">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">💰</span>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Payroll & Salary</h1>
          </div>
          <p className="text-sm text-gray-500 ml-10">View payslips, salary breakup, loans and reimbursements</p>
        </div>

        {/* Tab Navigation */}
<div className="flex flex-wrap gap-2 p-1.5 bg-white rounded-2xl border border-gray-100 shadow-sm w-fit">
  {TABS.map((tab) => (
    <button
      key={tab.id}
      onClick={() => setActiveTab(tab.id)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all duration-150 ${
        activeTab === tab.id
          ? 'bg-zinc-950 text-white shadow-md shadow-zinc-900/20'
          : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
      }`}
    >
      <span className="text-sm leading-none">{tab.icon}</span>
      <span>{tab.label}</span>
    </button>
  ))}
</div>

        {/* Tab Content */}
        <div>
          {activeTab === 'payslips' && <PayslipsTab />}
          {activeTab === 'salary-breakup' && <SalaryBreakupTab />}
          {activeTab === 'loans' && <LoansTab />}
          {activeTab === 'reimbursements' && <ReimbursementsTab />}
        </div>

      </main>
    </div>
  );
}
