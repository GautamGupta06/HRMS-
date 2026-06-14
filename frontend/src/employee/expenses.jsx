import { useState, useEffect, useRef } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const STATUS_BADGE = {
  Pending: 'bg-neutral-50 text-neutral-600 border-neutral-200',
  Approved: 'bg-neutral-950 text-white border-black',
  Rejected: 'bg-rose-50 text-rose-600 border-rose-200',
};

const CATEGORY_ICONS = {
  Travel: '✈️',
  Food: '🍽️',
  Accommodation: '🏨',
  Equipment: '🛠️',
  Other: '🧾',
};

export default function ExpensesPage() {
  const [activeTab, setActiveTab] = useState('submit');

  // --- Submit Form State ---
  const [category, setCategory] = useState('Travel');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // --- Expense History State ---
  const [expenses, setExpenses] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const token = localStorage.getItem('authToken');

  // Fetch expense history
  async function fetchExpenses() {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/expenses?mine=true', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load expenses.');
      setExpenses(data.expenses || data || []);
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // Submit expense
  async function handleSubmitExpense(e) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      toast.warning('⚠️ Please enter a valid amount.');
      return;
    }

    setIsSubmitting(true);

    // 🕵️‍♂️ Safe Extraction of employeeId from JWT Token
    let extractedEmployeeId = '';
    if (token) {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        const decoded = JSON.parse(jsonPayload);
        // Backend tokens usually use 'id', '_id', or 'userId'
        extractedEmployeeId = decoded.id || decoded._id || decoded.userId || '';
      } catch (err) {
        console.error("Token parsing failure:", err);
      }
    }

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('amount', amount);
      formData.append('description', description.trim());
      
      // ✅ FIXED: Changed 'date' to 'dateIncurred' to match backend requirements
      formData.append('dateIncurred', date); 
      
      // ✅ FIXED: Appended extracted employeeId down inside the payload 
      if (extractedEmployeeId) {
        formData.append('employeeId', extractedEmployeeId);
      }

      if (receipt) formData.append('receipt', receipt);

      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }, // Token holds verification headers context
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit expense.');

      toast.success('🎉 Expense claim submitted successfully!');
      setCategory('Travel');
      setAmount('');
      setDescription('');
      setDate('');
      setReceipt(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchExpenses();
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Compute summary totals
  const totals = expenses.reduce(
    (acc, exp) => {
      const amt = Number(exp.amount) || 0;
      acc.submitted += amt;
      if (exp.status === 'Approved') acc.approved += amt;
      if (exp.status === 'Pending') acc.pending += amt;
      return acc;
    },
    { submitted: 0, approved: 0, pending: 0 }
  );

  const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="light" />

      {/* Sidebar */}
      <EmployeeSidebar activeModule="expenses" />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-white scrollbar-thin scrollbar-thumb-black">

        {/* Page Header */}
        <div className="border-b border-neutral-100 pb-6">
          <h1 className="text-3xl font-black text-black tracking-tight uppercase">Expense Claims</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Submit reimbursement requests and track claim statuses</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 bg-white mb-8 flex-wrap">
          {[
            { id: 'submit', label: '📝 Submit Claim' },
            { id: 'history', label: '📊 History' }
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

        {/* ===================== TAB 1: SUBMIT EXPENSE ===================== */}
        {activeTab === 'submit' && (
          <div className="max-w-2xl">
            <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6 transition-all duration-300 hover:border-neutral-300">
              <h3 className="text-[11px] font-black text-black uppercase tracking-widest border-b border-neutral-100 pb-3">
                New Expense Claim
              </h3>

              <form onSubmit={handleSubmitExpense} className="space-y-5">

                {/* Category & Amount Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={isSubmitting}
                      className="w-full px-4 py-3 text-sm font-black rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                    >
                      {['Travel', 'Food', 'Accommodation', 'Equipment', 'Other'].map((c) => (
                        <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                      disabled={isSubmitting}
                      className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                    />
                  </div>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Expense Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 text-black focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of the expense..."
                    required
                    disabled={isSubmitting}
                    className="w-full px-4 py-3 text-sm font-bold rounded-2xl border border-neutral-200 bg-neutral-50 focus:bg-white text-black placeholder-gray-400 focus:ring-2 focus:ring-black outline-none transition-all resize-none shadow-sm"
                  />
                </div>

                {/* Receipt Upload */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">
                    Receipt (Optional)
                  </label>
                  <label
                    className={`flex items-center gap-4 w-full px-5 py-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer shadow-sm ${
                      receipt
                        ? 'border-orange-500 bg-orange-50/50'
                        : 'border-neutral-200 bg-neutral-50 hover:border-black hover:bg-white'
                    }`}
                  >
                    <span className="text-2xl">{receipt ? '📎' : '⬆️'}</span>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 truncate">
                        {receipt ? receipt.name : 'Click to upload receipt'}
                      </span>
                      {!receipt && (
                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">PNG, JPG, PDF up to 5MB</span>
                      )}
                    </div>
                    {receipt && (
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); setReceipt(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                        className="w-6 h-6 flex items-center justify-center rounded-full bg-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-black transition-colors"
                      >
                        ✖
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setReceipt(e.target.files[0] || null)}
                      className="sr-only"
                      disabled={isSubmitting}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[9px] font-black uppercase tracking-widest transition-all shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Submitting Claim...
                    </>
                  ) : '🚀 Submit Expense Claim'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: EXPENSE HISTORY ===================== */}
        {activeTab === 'history' && (
          <div className="space-y-8">

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                { label: 'Total Submitted', value: fmt(totals.submitted), icon: '🧾', color: 'text-black', bg: 'bg-white border-neutral-200' },
                { label: 'Total Approved', value: fmt(totals.approved), icon: '✅', color: 'text-white', bg: 'bg-neutral-950 border-black' },
                { label: 'Total Pending', value: fmt(totals.pending), icon: '⏳', color: 'text-orange-500', bg: 'bg-orange-50 border-orange-200' },
              ].map((item) => (
                <div key={item.label} className={`p-6 rounded-3xl border shadow-sm flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300 ${item.bg}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{item.icon}</span>
                    <span className={`text-[9px] font-black uppercase tracking-widest ${item.color.includes('white') ? 'text-gray-300' : 'text-gray-500'}`}>{item.label}</span>
                  </div>
                  <span className={`text-3xl font-black tracking-tight ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>

            {/* Expense Table */}
            <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-1">
              {historyLoading ? (
                <div className="flex items-center justify-center py-24">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 animate-pulse">
                      Loading expense history...
                    </span>
                  </div>
                </div>
              ) : expenses.length === 0 ? (
                <div className="text-center py-20">
                  <span className="text-5xl block mb-4 opacity-40">🧾</span>
                  <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                    No expense claims found.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[10px] uppercase tracking-wider">
                    <thead>
                      <tr className="border-b border-neutral-100 bg-neutral-50 text-gray-400 font-black tracking-widest">
                        <th className="p-5 rounded-tl-2xl">Date</th>
                        <th className="p-5">Category</th>
                        <th className="p-5">Description</th>
                        <th className="p-5">Amount</th>
                        <th className="p-5">Status</th>
                        <th className="p-5 rounded-tr-2xl">Reimbursed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 font-bold text-gray-700">
                      {expenses.map((exp) => (
                        <tr key={exp._id} className="hover:bg-neutral-50/40 transition-colors">
                          <td className="p-5 font-mono text-xs text-neutral-500">
                            {/* Handled flexible fallbacks safely */}
                            {exp.dateIncurred || exp.date ? new Date(exp.dateIncurred || exp.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          </td>
                          <td className="p-5">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{CATEGORY_ICONS[exp.category] || '🧾'}</span>
                              <span className="font-black text-black text-xs">{exp.category}</span>
                            </div>
                          </td>
                          <td className="p-5 text-neutral-600 max-w-[200px] truncate normal-case tracking-normal">{exp.description}</td>
                          <td className="p-5 font-mono font-black text-black text-sm">
                            {fmt(Number(exp.amount) || 0)}
                          </td>
                          <td className="p-5">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-black border uppercase tracking-widest shadow-sm ${STATUS_BADGE[exp.status] || 'bg-neutral-50 text-neutral-600 border-neutral-200'}`}>
                              {exp.status}
                            </span>
                          </td>
                          <td className="p-5 font-mono text-xs text-neutral-400">
                            {exp.reimbursementDate
                              ? new Date(exp.reimbursementDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}