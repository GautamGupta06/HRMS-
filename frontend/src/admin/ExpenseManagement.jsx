import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function ExpenseManagement() {
    const [expenses, setExpenses] = useState([]);
    const [pettyCash, setPettyCash] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [stats, setStats] = useState({ totalPending: 0, totalApproved: 0, totalAmount: 0 });
    const [activeTab, setActiveTab] = useState('claims');

    const [expenseLimits, setExpenseLimits] = useState(null);
    const [showLimitsModal, setShowLimitsModal] = useState(false);
    const [filterCategory, setFilterCategory] = useState('All');
    const [expenseCategories, setExpenseCategories] = useState([]);
    const [showCategoryManager, setShowCategoryManager] = useState(false);
    const [newCategoryInput, setNewCategoryInput] = useState('');
    const [isSavingCategories, setIsSavingCategories] = useState(false);

    const token = localStorage.getItem('authToken');

    useEffect(() => {
        fetchExpenses();
        fetchEmployees();
        fetchPettyCash();
        fetchCompanySettings();
        fetchCategories();
    }, []);

    const defaultCategories = [
        { name: 'Travel', companyId: null, isActive: true },
        { name: 'Food', companyId: null, isActive: true },
        { name: 'Accommodation', companyId: null, isActive: true },
        { name: 'Office Supplies', companyId: null, isActive: true },
        { name: 'Other', companyId: null, isActive: true }
    ];

    async function fetchCategories() {
        try {
            const res = await fetch('/api/master-data?category=ExpenseCategory', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                const activeCats = data.filter(item => item.isActive);
                const finalCats = activeCats.length > 0 ? activeCats : defaultCategories;
                setExpenseCategories(finalCats);
                if (finalCats.length > 0) {
                    setExpenseForm(prev => ({ ...prev, category: prev.category || finalCats[0].name }));
                }
            }
        } catch (err) {
            console.error('Failed to load expense categories', err);
        }
    }

    async function handleCategoryAdd(e) {
        if (e) e.preventDefault();
        const val = newCategoryInput.trim();
        if (!val) return;
        
        if (expenseCategories.some(cat => cat.name.toLowerCase() === val.toLowerCase())) {
            toast.error('Category already exists');
            return;
        }

        setIsSavingCategories(true);
        try {
            const res = await fetch('/api/master-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    category: 'ExpenseCategory',
                    name: val,
                    isActive: true
                })
            });
            if (res.ok) {
                toast.success('Category added successfully!');
                setNewCategoryInput('');
                await fetchCategories();
                setShowCategoryManager(false);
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
        const catObj = expenseCategories.find(c => c._id === id || c.name === name);
        const isGlobal = !catObj || !catObj.companyId;

        if (isGlobal) {
            if (!confirm('Are you sure you want to remove this global category?')) return;
            try {
                const res = await fetch('/api/master-data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                        category: 'ExpenseCategory',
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

    async function fetchCompanySettings() {
        try {
            const res = await fetch('/api/company-settings', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                const limits = data.expenseLimits || { Travel: 0, Food: 0, Accommodation: 0, OfficeSupplies: 0, Other: 0 };
                setExpenseLimits(limits);
                
                const sumLimits = Object.values(limits).reduce((a, b) => a + Number(b || 0), 0);
                if (sumLimits === 0) {
                    setShowLimitsModal(true);
                }
            }
        } catch (err) {
            console.error('Failed to load company settings', err);
        }
    };

    async function handleSaveLimits(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/company-settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ expenseLimits })
            });
            if (!res.ok) throw new Error('Failed to save limits');
            toast.success('Expense limits saved!');
            setShowLimitsModal(false);
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function fetchExpenses() {
        try {
            const res = await fetch('/api/expenses', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setExpenses(data);
                calculateStats(data);
            }
        } catch (err) {
            toast.error('Failed to load expenses');
        }
    };

    async function fetchPettyCash() {
        try {
            const res = await fetch('/api/expenses/pettycash', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                setPettyCash(await res.json());
            }
        } catch (err) {
            console.error('Failed to load petty cash');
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

    const calculateStats = (data) => {
        const totalPending = data.filter(e => e.status === 'Pending').length;
        const totalApproved = data.filter(e => e.status === 'Approved' || e.status === 'Reimbursed').length;
        const totalAmount = data.filter(e => e.status !== 'Rejected').reduce((sum, e) => sum + e.amount, 0);
        setStats({ totalPending, totalApproved, totalAmount });
    };

    async function handleStatusChange(id, newStatus) {
        try {
            const res = await fetch(`/api/expenses/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: newStatus })
            });
            if (!res.ok) throw new Error('Failed to update status');
            toast.success(`Expense marked as ${newStatus}`);
            fetchExpenses();
        } catch (err) {
            toast.error(err.message);
        }
    };

    // --- FORMS ---
    const [expenseForm, setExpenseForm] = useState({
        employeeId: '', category: 'Travel', amount: '', dateIncurred: '', description: '', receipt: null
    });

    async function handleExpenseSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        const formData = new FormData();
        formData.append('employeeId', expenseForm.employeeId);
        formData.append('category', expenseForm.category);
        formData.append('amount', expenseForm.amount);
        formData.append('dateIncurred', expenseForm.dateIncurred);
        formData.append('description', expenseForm.description);
        formData.append('status', 'Pending');
        if (expenseForm.receipt) {
            formData.append('receipt', expenseForm.receipt);
        }

        try {
            const res = await fetch('/api/expenses', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });
            if (!res.ok) throw new Error('Failed to add expense');
            toast.success('Expense claim submitted!');
            setExpenseForm({ employeeId: '', category: expenseCategories[0]?.name || 'Travel', amount: '', dateIncurred: '', description: '', receipt: null });
            fetchExpenses();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const [pettyCashForm, setPettyCashForm] = useState({
        employeeId: '', amount: '', dateIssued: '', purpose: ''
    });

    async function handlePettyCashSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/expenses/pettycash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(pettyCashForm)
            });
            if (!res.ok) throw new Error('Failed to issue petty cash');
            toast.success('Petty cash issued!');
            setPettyCashForm({ employeeId: '', amount: '', dateIssued: '', purpose: '' });
            fetchPettyCash();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function handleSettlePettyCash(id) {
        const returned = prompt("Enter any balance amount returned (leave 0 if fully spent):", "0");
        if (returned === null) return;
        try {
            const res = await fetch(`/api/expenses/pettycash/${id}/settle`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ balanceReturned: Number(returned) })
            });
            if (res.ok) {
                toast.success('Petty cash settled');
                fetchPettyCash();
            }
        } catch (err) {
            toast.error('Error settling cash');
        }
    };

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-4xl bg-linear-to-r from-rose-900 via-pink-700 to-rose-600 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-pink-100">
                                    <span>💸</span> Financial Tracking
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Expense Reimbursements</h1>
                                <p className="max-w-2xl text-pink-50 text-lg">Review expense reports, receipt uploads, petty cash, and corporate spending policies.</p>
                                
                                {/* Tabs */}
                                <div className="flex gap-4 mt-6">
                                    {['claims', 'pettycash', 'analytics'].map(t => (
                                        <button 
                                            key={t}
                                            onClick={() => setActiveTab(t)}
                                            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all capitalize ${activeTab === t ? 'bg-white text-rose-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                        >
                                            {t === 'pettycash' ? 'Petty Cash Ledger' : t}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="grid grid-cols-2 gap-4 w-full">
                                    <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                        <p className="text-xs uppercase tracking-widest text-pink-100">Pending</p>
                                        <p className="mt-2 text-3xl font-black text-white">{stats.totalPending}</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                        <p className="text-xs uppercase tracking-widest text-pink-100">Approved</p>
                                        <p className="mt-2 text-3xl font-black text-white">{stats.totalApproved}</p>
                                    </div>
                                </div>
                                <div className="rounded-2xl bg-white/10 p-4 w-full text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-pink-100">Total Valid Spending</p>
                                    <p className="mt-2 text-3xl font-black text-white">₹{stats.totalAmount.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {activeTab === 'claims' && (
                        <div className="grid gap-6 lg:grid-cols-[1fr,2.5fr]">
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-black mb-4">Submit Claim</h2>
                                <form onSubmit={handleExpenseSubmit} className="space-y-4">
                                    <label className="block text-sm font-semibold text-black">
                                        Employee
                                        <select required value={expenseForm.employeeId} onChange={e => setExpenseForm({...expenseForm, employeeId: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                            <option value="">-- Select Employee --</option>
                                            {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.name}</option>)}
                                        </select>
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Category
                                            <select value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                                {expenseCategories.map(cat => (
                                                    <option key={cat._id || cat.name} value={cat.name}>{cat.name}</option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => setShowCategoryManager(v => !v)}
                                                className="mt-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 underline block"
                                            >
                                                ⚙ Manage Categories
                                            </button>
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Amount (₹)
                                            <input type="number" required value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                    </div>
                                    <label className="block text-sm font-semibold text-black">
                                        Date Incurred
                                        <input type="date" required value={expenseForm.dateIncurred} onChange={e => setExpenseForm({...expenseForm, dateIncurred: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                    </label>
                                    <label className="block text-sm font-semibold text-black">
                                        Description
                                        <textarea required value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" rows="2"></textarea>
                                    </label>
                                    <label className="block text-sm font-semibold text-black">
                                        Receipt / Bill (Optional)
                                        <input type="file" onChange={e => setExpenseForm({...expenseForm, receipt: e.target.files[0]})} className="mt-1 w-full text-xs text-neutral-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100" />
                                    </label>
                                    <button type="submit" disabled={isLoading} className="w-full rounded-full bg-rose-600 py-3 text-sm font-bold text-white transition hover:bg-rose-700">
                                        {isLoading ? 'Submitting...' : 'Submit Claim'}
                                    </button>
                                </form>
                            </div>

                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg overflow-hidden">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-black text-black">Expense Claims</h2>
                                    <select 
                                        value={filterCategory} 
                                        onChange={e => setFilterCategory(e.target.value)} 
                                        className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-semibold outline-none"
                                    >
                                        <option value="All">All Categories</option>
                                        {expenseCategories.map(cat => (
                                            <option key={cat._id || cat.name} value={cat.name}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                <th className="px-4 py-3">Details</th>
                                                <th className="px-4 py-3">Amount</th>
                                                <th className="px-4 py-3">Receipt</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {expenses.filter(e => filterCategory === 'All' || e.category === filterCategory).map(expense => (
                                                <tr key={expense._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                    <td className="px-4 py-3">
                                                        {expense.employeeId ? (
                                                            <>
                                                                <p className="font-bold text-black">{expense.employeeId.name}</p>
                                                                <p className="text-xs text-neutral-500">{expense.employeeId.department}</p>
                                                            </>
                                                        ) : (
                                                            <span className="text-neutral-400 italic">Unknown</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-bold text-black">{expense.category}</p>
                                                        <p className="text-xs text-neutral-500 line-clamp-1">{expense.description}</p>
                                                    </td>
                                                    <td className="px-4 py-3 font-bold text-black">₹{expense.amount.toLocaleString()}</td>
                                                    <td className="px-4 py-3">
                                                        {expense.hasReceipt ? (
                                                            <a href={`/api/expenses/${expense._id}/receipt?token=${token}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-orange-500 hover:underline flex items-center gap-1">
                                                                📄 View
                                                            </a>
                                                        ) : (
                                                            <span className="text-xs text-neutral-400 italic">None</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                                            expense.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                                                            expense.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                                                            expense.status === 'Reimbursed' ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-700'
                                                        }`}>
                                                            {expense.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {expense.status === 'Pending' && (
                                                            <div className="flex gap-2">
                                                                <button onClick={() => handleStatusChange(expense._id, 'Approved')} className="px-3 py-1 bg-emerald-600 text-white rounded text-xs font-bold hover:bg-emerald-700">Approve</button>
                                                                <button onClick={() => handleStatusChange(expense._id, 'Rejected')} className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-bold hover:bg-red-200">Reject</button>
                                                            </div>
                                                        )}
                                                        {expense.status === 'Approved' && (
                                                            <button onClick={() => handleStatusChange(expense._id, 'Reimbursed')} className="px-3 py-1 bg-black text-white rounded text-xs font-bold hover:bg-neutral-800">Mark Reimbursed</button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'pettycash' && (
                        <div className="grid gap-6 lg:grid-cols-[1fr,2.5fr]">
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-black mb-4">Issue Petty Cash</h2>
                                <form onSubmit={handlePettyCashSubmit} className="space-y-4">
                                    <label className="block text-sm font-semibold text-black">
                                        Employee
                                        <select required value={pettyCashForm.employeeId} onChange={e => setPettyCashForm({...pettyCashForm, employeeId: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none">
                                            <option value="">-- Select Employee --</option>
                                            {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.name}</option>)}
                                        </select>
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Amount (₹)
                                            <input type="number" required value={pettyCashForm.amount} onChange={e => setPettyCashForm({...pettyCashForm, amount: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                        <label className="block text-sm font-semibold text-black">
                                            Date Issued
                                            <input type="date" required value={pettyCashForm.dateIssued} onChange={e => setPettyCashForm({...pettyCashForm, dateIssued: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                        </label>
                                    </div>
                                    <label className="block text-sm font-semibold text-black">
                                        Purpose
                                        <input type="text" required value={pettyCashForm.purpose} onChange={e => setPettyCashForm({...pettyCashForm, purpose: e.target.value})} className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none" />
                                    </label>
                                    <button type="submit" disabled={isLoading} className="w-full rounded-full bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800">
                                        {isLoading ? 'Issuing...' : 'Issue Funds'}
                                    </button>
                                </form>
                            </div>

                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg overflow-hidden">
                                <h2 className="text-xl font-black text-black mb-6">Petty Cash Ledger</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                <th className="px-4 py-3">Purpose</th>
                                                <th className="px-4 py-3">Amount</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pettyCash.map(pc => (
                                                <tr key={pc._id} className="border-b border-neutral-100 hover:bg-neutral-50">
                                                    <td className="px-4 py-3">
                                                        {pc.employeeId ? (
                                                            <><p className="font-bold text-black">{pc.employeeId.name}</p><p className="text-xs text-neutral-500">{pc.employeeId.department}</p></>
                                                        ) : (
                                                            <span className="text-neutral-400 italic">Unknown</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">{pc.purpose}</td>
                                                    <td className="px-4 py-3 font-bold text-black">₹{pc.amount.toLocaleString()}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${pc.status === 'Issued' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                            {pc.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {pc.status === 'Issued' && (
                                                            <button onClick={() => handleSettlePettyCash(pc._id)} className="bg-white border border-neutral-300 text-black px-3 py-1 rounded-lg text-xs font-bold hover:bg-neutral-50">
                                                                Mark Settled
                                                            </button>
                                                        )}
                                                        {pc.status === 'Settled' && <p className="text-xs text-neutral-400">Returned: ₹{pc.balanceReturned}</p>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'analytics' && (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            <div className="bg-white rounded-3xl p-6 shadow-lg border border-neutral-200">
                                <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider flex justify-between items-center">
                                    Expense Limits Policy
                                    <button onClick={() => setShowLimitsModal(true)} className="text-xs text-orange-500 bg-orange-50 px-2 py-1 rounded-md font-bold">Edit</button>
                                </h3>
                                <ul className="mt-4 space-y-3">
                                    {expenseLimits ? (
                                        expenseCategories.map(catObj => {
                                            const cat = catObj.name;
                                            let limitKey = cat;
                                            if (cat === 'Office Supplies') limitKey = 'OfficeSupplies';
                                            const limitVal = expenseLimits[cat] !== undefined ? expenseLimits[cat] : (expenseLimits[limitKey] || 0);
                                            return (
                                                <li key={catObj._id || cat} className="flex justify-between items-center text-sm">
                                                    <span className="font-semibold text-black">{cat}</span>
                                                    <span className="font-bold text-rose-600">{limitVal > 0 ? `Max ₹${limitVal.toLocaleString()}` : 'No limit set'}</span>
                                                </li>
                                            );
                                        })
                                    ) : (
                                        <p className="text-xs text-neutral-500">Loading limits...</p>
                                    )}
                                </ul>
                            </div>
                            
                            <div className="bg-white rounded-3xl p-6 shadow-lg border border-neutral-200 lg:col-span-2">
                                <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-wider">Category Spending Distribution</h3>
                                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {expenseCategories.map(catObj => {
                                        const cat = catObj.name;
                                        const catTotal = expenses.filter(e => e.category === cat && e.status !== 'Rejected').reduce((sum, e) => sum + e.amount, 0);
                                        return (
                                            <div key={catObj._id || cat} className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 text-center">
                                                <p className="text-xs font-bold text-neutral-500">{cat}</p>
                                                <p className="mt-2 text-xl font-black text-black">₹{catTotal.toLocaleString()}</p>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Expense Limits Modal */}
            {showLimitsModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden relative">
                        <button onClick={() => setShowLimitsModal(false)} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-neutral-50 text-neutral-500 hover:bg-slate-200 transition-colors">✖</button>
                        <div className="p-6 bg-rose-50 border-b border-rose-100">
                            <h2 className="text-2xl font-black text-rose-900">Set Expense Limits</h2>
                            <p className="text-sm text-rose-700 mt-1">Leave as 0 if you don't want a limit for a category.</p>
                        </div>
                        <form onSubmit={handleSaveLimits} className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                            {expenseCategories.map(catObj => {
                                const cat = catObj.name;
                                let limitKey = cat;
                                if (cat === 'Office Supplies') limitKey = 'OfficeSupplies';
                                const limitVal = expenseLimits?.[cat] !== undefined ? expenseLimits[cat] : (expenseLimits?.[limitKey] || 0);
                                return (
                                    <div key={catObj._id || cat} className="flex justify-between items-center gap-4">
                                        <label className="text-sm font-bold text-black flex-1">{cat}</label>
                                        <div className="relative w-1/2">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 font-bold">₹</span>
                                            <input 
                                                type="number" 
                                                min="0"
                                                value={limitVal}
                                                onChange={e => setExpenseLimits({...expenseLimits, [cat]: Number(e.target.value)})}
                                                className="w-full pl-8 pr-4 py-2 rounded-xl border border-neutral-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                            <div className="pt-4 border-t border-neutral-100">
                                <button type="submit" className="w-full bg-rose-600 text-white font-black py-3 rounded-xl hover:bg-rose-700 transition-colors">
                                    Save Limits
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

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
                            <h3 className="text-lg font-black text-black">⚙ Manage Expense Categories</h3>
                            <div className="flex flex-wrap gap-3 text-[10px] font-bold">
                                <span className="flex items-center gap-1 text-rose-600"><span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>Super Admin Default</span>
                                <span className="flex items-center gap-1 text-neutral-500"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Custom</span>
                            </div>
                        </div>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {expenseCategories.map((catObj, idx) => {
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
                                className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-rose-400 bg-neutral-50 focus:bg-white"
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
        </div>
    );
}
