import { useState, useEffect, useCallback } from 'react';
import HRSidebar from '../components/HRSidebar.jsx';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export default function SalaryManagement() {
    const [payslips, setPayslips] = useState([]);
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    
    const [loanForm, setLoanForm] = useState({ amount: '', repaymentMonths: '', reason: '' });
    const [submittingLoan, setSubmittingLoan] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState('payslips');

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonthName, setSelectedMonthName] = useState(new Date().toLocaleString('default', { month: 'long' }));
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [accountCreatedYear, setAccountCreatedYear] = useState(new Date().getFullYear());
    const selectedMonth = `${selectedMonthName} ${selectedYear}`;

    // Modals
    const [isRunPayrollModalOpen, setIsRunPayrollModalOpen] = useState(false);
    const [payrollConfigs, setPayrollConfigs] = useState({});
    const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.0);

    // Statistics
    const [payrollStats, setPayrollStats] = useState({
        totalNetPay: 0,
        totalTaxes: 0,
        pendingPayouts: 0
    });

    const authHeaders = useCallback(() => ({
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json'
    }), []);

    const fetchEmployees = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/employees`, { headers: authHeaders() });
            if (res.ok) {
                const data = await res.json();
                setEmployees(data.filter(e => e.status !== 'Archived'));
            }
        } catch (err) {
            console.error(err);
        }
    }, [authHeaders]);

    const fetchPayrollData = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_BASE}/payroll?month=${selectedMonth}`, {
                headers: authHeaders()
            });

            if (res.ok) {
                const data = await res.json();
                setPayslips(data);

                let net = 0; let taxes = 0; let pending = 0;
                data.forEach(slip => {
                    net += slip.netPay || 0;
                    taxes += (slip.pfDeduction + slip.esiDeduction + slip.tds + slip.professionalTax) || 0;
                    if (slip.status !== 'Paid') pending += slip.netPay || 0;
                });

                setPayrollStats({ totalNetPay: net, totalTaxes: taxes, pendingPayouts: pending });
            } else {
                toast.error("Failed to load payroll data.");
            }
        } catch {
            toast.error("Network error while reaching payroll service.");
        } finally {
            setIsLoading(false);
        }
    }, [authHeaders, selectedMonth]);

    const fetchLoans = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/loans`, { headers: authHeaders() });
            if (res.ok) setLoans(await res.json());
        } catch (err) {
            console.error(err);
        }
    }, [authHeaders]);

    useEffect(() => {
        const fetchAdminProfile = async () => {
            try {
                const res = await fetch(`${API_BASE}/auth/admin-profile`, { headers: authHeaders() });
                if (res.ok) {
                    const data = await res.json();
                    if (data.createdAt) {
                        setAccountCreatedYear(new Date(data.createdAt).getFullYear());
                    } else if (data.companyStartDate) {
                        setAccountCreatedYear(new Date(data.companyStartDate).getFullYear());
                    }
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchAdminProfile();
    }, [authHeaders]);

    useEffect(() => {
        const loadData = async () => {
            if (activeTab === 'payslips' || activeTab === 'reports') {
                await fetchPayrollData();
            }
            if (activeTab === 'loans') {
                await fetchLoans();
            }
            if (activeTab === 'payslips' && employees.length === 0) {
                await fetchEmployees();
            }
        };

        void loadData();
    }, [activeTab, employees.length, fetchEmployees, fetchLoans, fetchPayrollData]);

    // --- PAYROLL ACTIONS ---
    const openPayrollConfig = () => {
        setPayrollConfigs({});
        setIsRunPayrollModalOpen(true);
    };

    const handleConfigChange = (empId, field, value) => {
        setPayrollConfigs(prev => ({
            ...prev,
            [empId]: {
                ...prev[empId],
                [field]: Number(value)
            }
        }));
    };

    async function handleRunPayroll() {
        setIsGenerating(true);
        try {
            const res = await fetch(`${API_BASE}/payroll/run-payroll`, {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ month: selectedMonth, configs: payrollConfigs, overtimeMultiplier })
            });

            const data = await res.json();
            if (res.ok) {
                toast.success(data.message);
                setIsRunPayrollModalOpen(false);
                fetchPayrollData();
            } else {
                toast.error(data.message || "Failed to generate payroll.");
            }
        } catch {
            toast.error("Critical error during payroll generation.");
        } finally {
            setIsGenerating(false);
        }
    };

    async function handleDisbursePayment(id, name, amount) {
        if (!window.confirm(`Disburse ₹${amount.toLocaleString()} to ${name}?`)) return;
        try {
            const res = await fetch(`${API_BASE}/payroll/${id}/pay`, {
                method: 'PATCH',
                headers: authHeaders()
            });
            if (res.ok) {
                toast.success("Payment marked as Paid!");
                fetchPayrollData();
            }
        } catch {
            toast.error("Error processing payment.");
        }
    };

    // --- LOAN ACTIONS ---
    async function handleApplyLoan(e) {
        e.preventDefault();
        setSubmittingLoan(true);
        try {
            const res = await fetch(`${API_BASE}/loans`, {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify(loanForm)
            });
            const data = await res.json();
            if (res.ok) {
                toast.success('Loan application submitted successfully!');
                setLoanForm({ amount: '', repaymentMonths: '', reason: '' });
                fetchLoans();
            } else {
                toast.error(data.message || 'Failed to apply for loan');
            }
        } catch (err) {
            toast.error('Error submitting loan request.');
        } finally {
            setSubmittingLoan(false);
        }
    }


    const downloadCSV = (data, filename) => {
        if (!data || data.length === 0) { toast.error('No payroll data found. Please run payroll for this month first.'); return; }
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(r => Object.values(r).map(v => `"${v ?? ''}"`).join(',')).join('\n');
        const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename + '.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    async function handleDownloadReport(type) {
        try {
            const endpoint = type === 'bank' ? `${API_BASE}/payroll/reports/bank-transfer?month=${selectedMonth}`
                : type === 'pf' ? `${API_BASE}/payroll/reports/pf-register?month=${selectedMonth}`
                : `${API_BASE}/payroll/reports/tds-register?month=${selectedMonth}`;
            const res = await fetch(endpoint, { headers: authHeaders() });
            if (!res.ok) {
                // Fallback: generate from local payslips data
                const reportData = filteredPayslips.map(slip => ({
                    EmpID: slip.employeeId?.empId || 'N/A',
                    Name: slip.employeeId?.name || 'Unknown',
                    Month: slip.month,
                    BasicPay: slip.basicPay,
                    HRA: slip.hra,
                    NetPay: slip.netPay,
                    PFDeduction: slip.pfDeduction,
                    ESIDeduction: slip.esiDeduction,
                    TDS: slip.tds,
                    Status: slip.status
                }));
                downloadCSV(reportData, `payroll-${type}-${selectedMonth}`);
                return;
            }
            const data = await res.json();
            downloadCSV(data, `payroll-${type}-${selectedMonth}`);
        } catch {
            // Fallback: generate from local payslips data
            const reportData = filteredPayslips.map(slip => ({
                EmpID: slip.employeeId?.empId || 'N/A',
                Name: slip.employeeId?.name || 'Unknown',
                Month: slip.month,
                NetPay: slip.netPay,
                PFDeduction: slip.pfDeduction,
                ESIDeduction: slip.esiDeduction,
                TDS: slip.tds
            }));
            downloadCSV(reportData, `payroll-${type}-${selectedMonth}`);
        }
    };

    const handleBulkPrint = () => {
        if (!filteredPayslips || filteredPayslips.length === 0) {
            toast.error("No payslips available to print for this month.");
            return;
        }

        const printFrame = document.createElement('iframe');
        printFrame.style.position = 'fixed';
        printFrame.style.right = '0';
        printFrame.style.bottom = '0';
        printFrame.style.width = '0';
        printFrame.style.height = '0';
        printFrame.style.border = '0';
        document.body.appendChild(printFrame);

        let htmlContent = `
            <html>
            <head>
                <title>Bulk Payslips - ${selectedMonth}</title>
                <style>
                    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background: #fff; color: #333; margin: 0; padding: 0; }
                    .payslip-page { page-break-after: always; padding: 40px; box-sizing: border-box; width: 100%; max-width: 800px; margin: 0 auto; }
                    .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 30px; }
                    .header h1 { margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px; }
                    .header p { margin: 5px 0 0; font-size: 14px; color: #666; }
                    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; font-size: 14px; }
                    .info-group strong { display: inline-block; width: 130px; color: #555; }
                    .amount-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                    .amount-table th, .amount-table td { border: 1px solid #ddd; padding: 12px; text-align: right; }
                    .amount-table th { background-color: #f8f9fa; font-weight: bold; text-align: left; }
                    .amount-table td.label { text-align: left; font-weight: bold; color: #444; }
                    .total-row td { font-size: 16px; font-weight: bold; background-color: #f1f5f9; }
                    .footer { text-align: center; font-size: 12px; color: #888; margin-top: 50px; border-top: 1px solid #eee; padding-top: 10px; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                        .payslip-page { padding: 20px; }
                    }
                </style>
            </head>
            <body>
        `;

        filteredPayslips.forEach(slip => {
            const empName = slip.employeeId?.name || 'Unknown';
            const empId = slip.employeeId?.empId || 'N/A';
            const dept = slip.employeeId?.department || 'N/A';
            const pan = slip.employeeId?.panNumber || 'N/A';
            const acc = slip.employeeId?.accountNumber || 'N/A';

            const earningsTotal = slip.basicPay + slip.hra + slip.specialAllowance + slip.bonus + slip.incentives + (slip.gratuity || 0) + slip.overtimePay;
            const deductionsTotal = slip.pfDeduction + slip.esiDeduction + slip.professionalTax + slip.tds + slip.loanEmi;

            htmlContent += `
                <div class="payslip-page">
                    <div class="header">
                        <h1>Payslip</h1>
                        <p>Salary Statement for ${selectedMonth}</p>
                    </div>
                    
                    <div class="info-grid">
                        <div class="info-group">
                            <div><strong>Employee Name:</strong> ${empName}</div>
                            <div><strong>Employee ID:</strong> ${empId}</div>
                            <div><strong>Department:</strong> ${dept}</div>
                            <div><strong>Shift:</strong> ${slip.employeeId?.shift?.name || 'Standard'}</div>
                        </div>
                        <div class="info-group">
                            <div><strong>PAN Number:</strong> ${pan}</div>
                            <div><strong>Account No:</strong> ${acc}</div>
                            <div><strong>Status:</strong> ${slip.status}</div>
                        </div>
                    </div>

                    <table class="amount-table">
                        <thead>
                            <tr>
                                <th>Earnings</th>
                                <th>Amount (₹)</th>
                                <th>Deductions</th>
                                <th>Amount (₹)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="label">Basic Pay</td>
                                <td>${slip.basicPay.toLocaleString()}</td>
                                <td class="label">Provident Fund (PF)</td>
                                <td>${slip.pfDeduction.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td class="label">House Rent Allowance</td>
                                <td>${slip.hra.toLocaleString()}</td>
                                <td class="label">ESI</td>
                                <td>${slip.esiDeduction.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td class="label">Special Allowance</td>
                                <td>${slip.specialAllowance.toLocaleString()}</td>
                                <td class="label">Professional Tax</td>
                                <td>${slip.professionalTax.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td class="label">Bonus, Inc. & Gratuity</td>
                                <td>${(slip.bonus + slip.incentives + (slip.gratuity || 0)).toLocaleString()}</td>
                                <td class="label">TDS</td>
                                <td>${slip.tds.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td class="label">Overtime Pay</td>
                                <td>${slip.overtimePay.toLocaleString()}</td>
                                <td class="label">Loan EMI</td>
                                <td>${slip.loanEmi.toLocaleString()}</td>
                            </tr>
                            <tr class="total-row">
                                <td class="label">Gross Earnings</td>
                                <td>${earningsTotal.toLocaleString()}</td>
                                <td class="label">Total Deductions</td>
                                <td>${deductionsTotal.toLocaleString()}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div style="text-align: right; margin-top: 20px;">
                        <h2 style="margin: 0; color: #10b981; font-size: 24px;">Net Payable: ₹${slip.netPay.toLocaleString()}</h2>
                        <p style="margin: 5px 0 0; font-size: 12px; color: #666;">*This is a computer-generated document and does not require a signature.</p>
                    </div>

                    <div class="footer">
                        Generated via HRMS Platform &bull; Confidential
                    </div>
                </div>
            `;
        });

        htmlContent += `</body></html>`;

        const doc = printFrame.contentWindow.document;
        doc.open();
        doc.write(htmlContent);
        doc.close();

        printFrame.contentWindow.focus();
        setTimeout(() => {
            printFrame.contentWindow.print();
            setTimeout(() => {
                document.body.removeChild(printFrame);
            }, 1000);
        }, 500);
    };

    const filteredPayslips = payslips.filter(slip => {
        const empName = slip.employeeId?.name || '';
        const empId = slip.employeeId?.empId || '';
        return empName.toLowerCase().includes(searchTerm.toLowerCase()) || empId.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const monthsList = [
        'January', 'February', 'March', 'April', 'May', 'June', 
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const currentYear = new Date().getFullYear();
    const yearsList = [];
    for (let y = accountCreatedYear; y <= currentYear; y++) {
        yearsList.push(y);
    }
    if (yearsList.length === 0) yearsList.push(currentYear);

    return (
        <div className="min-h-screen flex bg-[#f8fafc] font-sans">
            <ToastContainer position="top-right" autoClose={3000} />
            <HRSidebar activeModule="payroll" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64 relative">
                <div className="border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-black text-rose-600 uppercase tracking-[0.35em]">Command Center</p>
                        <h1 className="mt-2 text-3xl font-black text-gray-900 tracking-tight">Payroll Operations</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage salaries, loans, incentives, and statutory reports.</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <div className="flex gap-2 w-full sm:w-auto">
                            <select value={selectedMonthName} onChange={(e) => setSelectedMonthName(e.target.value)} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold bg-white outline-none w-full sm:w-auto">
                                {monthsList.map(m => (
                                    <option key={m} value={m}>{m}</option>
                                ))}
                            </select>
                            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold bg-white outline-none w-full sm:w-auto">
                                {yearsList.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex bg-gray-100 p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
                            {['payslips', 'loans', 'reports'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${activeTab === tab ? 'bg-white shadow text-rose-700' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* RUN PAYROLL MODAL */}
                {isRunPayrollModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-4xl shadow-2xl max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className="text-xl font-black">Configure Payroll: {selectedMonth}</h3>
                                    <div className="flex gap-4 items-center mt-2">
                                        <p className="text-xs text-gray-500">Allocate department-wise bonuses before processing. Gratuity and Incentives are auto-calculated.</p>
                                        <label className="text-xs font-bold flex items-center gap-2">
                                            Overtime Multiplier: 
                                            <input type="number" step="0.1" className="border rounded px-2 py-1 w-20" value={overtimeMultiplier} onChange={e => setOvertimeMultiplier(Number(e.target.value))} />
                                        </label>
                                    </div>
                                </div>
                                <button onClick={() => setIsRunPayrollModalOpen(false)} className="text-gray-500 hover:bg-gray-100 p-2 rounded-full">✕</button>
                            </div>
                            
                            <div className="overflow-x-auto mb-6 border border-gray-200 rounded-xl">
                                {(()=>{
                                    const uniqueDepartments = [...new Set(employees.map(emp => emp.department))].filter(Boolean);
                                    return (
                                        <table className="w-full text-left text-sm whitespace-nowrap">
                                            <thead className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase font-black tracking-wider text-gray-500">
                                                <tr>
                                                    <th className="p-3">Department</th>
                                                    <th className="p-3">Bonus (₹)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {uniqueDepartments.map(dept => (
                                                    <tr key={dept} className="hover:bg-gray-50">
                                                        <td className="p-3">
                                                            <p className="font-bold text-gray-900">{dept}</p>
                                                        </td>
                                                        <td className="p-3">
                                                            <input type="number" placeholder="0" className="w-48 border rounded px-3 py-2 text-sm" onChange={(e) => handleConfigChange(dept, 'bonus', e.target.value)} />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    );
                                })()}
                            </div>
                            <div className="flex justify-end gap-3">
                                <button onClick={() => setIsRunPayrollModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200">Cancel</button>
                                <button onClick={handleRunPayroll} disabled={isGenerating} className="px-6 py-2.5 bg-rose-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-rose-700 disabled:opacity-50 flex items-center gap-2">
                                    {isGenerating ? 'Processing Ledger...' : '⚡ Process Payroll Now'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* PAYSLIPS TAB */}
                {activeTab === 'payslips' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="p-6 bg-white border border-gray-200 rounded-3xl shadow-sm">
                                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Net Payroll</span>
                                <span className="text-3xl font-black text-slate-900 block">₹{payrollStats.totalNetPay.toLocaleString()}</span>
                            </div>
                            <div className="p-6 bg-linear-to-br from-amber-50 to-white border border-amber-200 rounded-3xl shadow-sm">
                                <span className="block text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Pending Payouts</span>
                                <span className="text-3xl font-black text-amber-600 block">₹{payrollStats.pendingPayouts.toLocaleString()}</span>
                            </div>
                            <div className="p-6 bg-linear-to-br from-rose-50 to-white border border-rose-200 rounded-3xl shadow-sm">
                                <span className="block text-[10px] font-black text-rose-600 uppercase tracking-widest mb-1">Total Compliance Tax</span>
                                <span className="text-3xl font-black text-rose-600 block">₹{payrollStats.totalTaxes.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="flex justify-between flex-wrap gap-4 bg-white p-4 rounded-3xl border border-gray-200 shadow-sm">
                            <input type="text" placeholder="Search employee..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full max-w-sm px-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl outline-none" />
                            <div className="flex gap-2">
                                <button onClick={handleBulkPrint} className="px-4 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-slate-800 shadow">📥 Bulk Payslips PDF</button>
                                <button onClick={openPayrollConfig} className="px-4 py-2 bg-rose-600 text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-rose-700 shadow">⚡ Run Payroll</button>
                            </div>
                        </div>

                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                            {isLoading ? (
                                <div className="p-16 text-center text-xs font-black text-rose-400 uppercase tracking-widest animate-pulse">Syncing Ledgers...</div>
                            ) : filteredPayslips.length === 0 ? (
                                <div className="p-16 text-center">
                                    <p className="text-lg font-bold text-slate-700">No Payroll Data Found</p>
                                    <p className="text-sm text-slate-500 mt-1">Run payroll for {selectedMonth} to generate records.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-slate-50 border-b border-slate-200">
                                            <tr>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Employee</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Earnings</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Deductions (Inc. EMI)</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Net Payable</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Status</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 font-medium">
                                            {filteredPayslips.map((slip) => (
                                                <tr key={slip._id} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <p className="font-bold text-slate-900">{slip.employeeId?.name || 'Unknown'}</p>
                                                        <p className="text-[10px] text-slate-500 font-mono tracking-wider">{slip.employeeId?.empId}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-700">
                                                        ₹{(slip.basicPay + slip.hra + slip.specialAllowance + slip.bonus + slip.incentives + (slip.gratuity || 0) + slip.overtimePay).toLocaleString()}
                                                        {(slip.bonus > 0 || slip.incentives > 0 || slip.gratuity > 0 || slip.overtimePay > 0) && <span className="ml-2 px-1.5 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-black rounded uppercase">Special</span>}
                                                    </td>
                                                    <td className="px-6 py-4 text-rose-600 font-semibold">
                                                        - ₹{(slip.pfDeduction + slip.esiDeduction + slip.professionalTax + slip.tds + slip.loanEmi).toLocaleString()}
                                                        {slip.loanEmi > 0 && <span className="ml-2 px-1.5 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-black rounded uppercase">EMI</span>}
                                                    </td>
                                                    <td className="px-6 py-4 text-emerald-600 font-black text-base">₹{slip.netPay.toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${slip.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                            {slip.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button
                                                            disabled={slip.status === 'Paid'}
                                                            onClick={() => handleDisbursePayment(slip._id, slip.employeeId?.name, slip.netPay)}
                                                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg border transition-all ${slip.status === 'Paid' ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 shadow-sm'}`}
                                                        >
                                                            {slip.status === 'Paid' ? 'Settled' : 'Pay Now'}
                                                        </button>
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

                {/* LOANS TAB */}
                {activeTab === 'loans' && (
                    <div className="space-y-6">
                        {/* LOAN APPLICATION FORM */}
                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 max-w-2xl">
                            <h2 className="text-lg font-black text-gray-900 mb-4">Request New Loan / Advance</h2>
                            <form onSubmit={handleApplyLoan} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Loan Amount (₹)</label>
                                        <input
                                            type="number"
                                            required
                                            min="1000"
                                            value={loanForm.amount}
                                            onChange={(e) => setLoanForm({ ...loanForm, amount: e.target.value })}
                                            disabled={submittingLoan}
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none transition-all"
                                            placeholder="e.g. 50000"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Repayment Duration</label>
                                        <select
                                            required
                                            value={loanForm.repaymentMonths}
                                            onChange={(e) => setLoanForm({ ...loanForm, repaymentMonths: e.target.value })}
                                            disabled={submittingLoan}
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none transition-all"
                                        >
                                            <option value="">Select duration</option>
                                            {[3, 6, 9, 12, 18, 24, 36].map((m) => (
                                                <option key={m} value={m}>{m} Months</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                {loanForm.amount && loanForm.repaymentMonths && (
                                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-center">
                                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">
                                            Approx. Monthly EMI ≈ ₹{Math.ceil(loanForm.amount / loanForm.repaymentMonths).toLocaleString()}
                                        </span>
                                    </div>
                                )}
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Reason</label>
                                    <textarea
                                        rows={2}
                                        required
                                        value={loanForm.reason}
                                        onChange={(e) => setLoanForm({ ...loanForm, reason: e.target.value })}
                                        disabled={submittingLoan}
                                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none transition-all"
                                        placeholder="Reason for advance..."
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={submittingLoan}
                                        className="px-6 py-2.5 bg-rose-600 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-rose-700 disabled:opacity-50 transition-all shadow-sm shadow-rose-100"
                                    >
                                        {submittingLoan ? 'Submitting...' : 'Apply for Loan'}
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden p-6">
                            <div className="mb-6">
                                <h2 className="text-lg font-black text-gray-900">Loan & Advance Requests</h2>
                                <p className="text-xs text-gray-500 mt-1">Review employee loan requests. EMI deductions will be automatically calculated during payroll runs.</p>
                            </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black tracking-wider text-slate-500">
                                    <tr>
                                        <th className="p-4">Employee</th>
                                        <th className="p-4">Amount Requested</th>
                                        <th className="p-4">Monthly EMI</th>
                                        <th className="p-4">Balance Remaining</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loans.length === 0 ? (
                                        <tr><td colSpan="6" className="py-12 text-center text-slate-400 text-sm">No active loan requests.</td></tr>
                                    ) : (
                                        loans.map(loan => (
                                            <tr key={loan._id} className="hover:bg-slate-50">
                                                <td className="p-4">
                                                    <p className="font-bold text-gray-900">{loan.employeeId?.name}</p>
                                                    <p className="text-[10px] text-gray-500">{loan.reason}</p>
                                                </td>
                                                <td className="p-4 font-mono font-bold text-rose-600">₹{loan.amount.toLocaleString()}</td>
                                                <td className="p-4 font-mono font-bold text-amber-600">₹{loan.emiAmount.toLocaleString()}/mo</td>
                                                <td className="p-4 font-mono font-bold text-rose-600">₹{loan.balanceRemaining.toLocaleString()}</td>
                                                <td className="p-4">
                                                    <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${loan.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : loan.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : loan.status === 'Closed' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                                        {loan.status}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-right">
                                                    <span className="text-[10px] font-bold text-gray-400">View Only</span>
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

                {/* REPORTS TAB */}
                {activeTab === 'reports' && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                            <h2 className="text-xl font-black text-gray-900 mb-6 border-b border-gray-100 pb-4">Statutory & Bank Reports - {selectedMonth}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* Bank Transfer */}
                                <div className="border border-rose-100 bg-rose-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-rose-900 text-sm mb-3">Bank Transfer Sheet</h3>
                                    <p className="text-xs text-rose-700 mb-4 h-8">Download CSV of all Net Payable amounts with Employee Bank Account & IFSC codes for direct banking portal upload.</p>
                                    <button onClick={() => handleDownloadReport('bank')} className="w-full py-2 bg-rose-600 text-white text-xs font-bold rounded-xl shadow hover:bg-rose-700">Download CSV</button>
                                </div>
                                {/* PF Report */}
                                <div className="border border-emerald-100 bg-emerald-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-emerald-900 text-sm mb-3">EPF / PF Register</h3>
                                    <p className="text-xs text-emerald-700 mb-4 h-8">Download EPF contribution format containing UAN, Basic wages, and PF deductions.</p>
                                    <button onClick={() => handleDownloadReport('pf')} className="w-full py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow hover:bg-emerald-700">Download PF Register</button>
                                </div>
                                {/* TDS Report */}
                                <div className="border border-rose-100 bg-rose-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-rose-900 text-sm mb-3">TDS (Tax) Deduction Report</h3>
                                    <p className="text-xs text-rose-700 mb-4 h-8">Comprehensive report of PAN numbers and TDS deductions for 24Q filing.</p>
                                    <button onClick={() => handleDownloadReport('tds')} className="w-full py-2 bg-rose-600 text-white text-xs font-bold rounded-xl shadow hover:bg-rose-700">Download TDS Report</button>
                                </div>
                                {/* ESI Report */}
                                <div className="border border-sky-100 bg-sky-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-sky-900 text-sm mb-3">ESI Report</h3>
                                    <p className="text-xs text-sky-700 mb-4 h-8">Download ESI contribution report formatted for ESIC portal upload.</p>
                                    <button onClick={() => downloadCSV(filteredPayslips.map(s => ({ Name: s.employeeId?.name, ESI: s.esiDeduction, Month: s.month })), `esi-${selectedMonth}`)} className="w-full py-2 bg-rose-700 text-white text-xs font-bold rounded-xl shadow hover:bg-sky-700">Download ESI CSV</button>
                                </div>
                                {/* PTax Report */}
                                <div className="border border-amber-100 bg-amber-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-amber-900 text-sm mb-3">Professional Tax (PT) Report</h3>
                                    <p className="text-xs text-amber-700 mb-4 h-8">State-wise professional tax deduction ledger.</p>
                                    <button onClick={() => downloadCSV(filteredPayslips.map(s => ({ Name: s.employeeId?.name, ProfTax: s.professionalTax, Month: s.month })), `ptax-${selectedMonth}`)} className="w-full py-2 bg-amber-600 text-white text-xs font-bold rounded-xl shadow hover:bg-amber-700">Download PTax CSV</button>
                                </div>
                                {/* Salary Register */}
                                <div className="border border-slate-200 bg-slate-50/50 rounded-2xl p-5">
                                    <h3 className="font-black text-slate-900 text-sm mb-3">Master Salary Register</h3>
                                    <p className="text-xs text-slate-500 mb-4 h-8">Complete holistic view of all components, earnings, and deductions for auditing.</p>
                                    <button onClick={() => downloadCSV(filteredPayslips.map(s => ({ EmpID: s.employeeId?.empId, Name: s.employeeId?.name, BasicPay: s.basicPay, HRA: s.hra, Bonus: s.bonus, PF: s.pfDeduction, ESI: s.esiDeduction, TDS: s.tds, NetPay: s.netPay, Status: s.status })), `master-salary-${selectedMonth}`)} className="w-full py-2 bg-slate-800 text-white text-xs font-bold rounded-xl shadow hover:bg-slate-900">Download Full Register</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
