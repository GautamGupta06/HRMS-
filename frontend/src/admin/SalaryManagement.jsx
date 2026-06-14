import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../components/AdminSidebar.jsx';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export default function SalaryManagement() {
    const [payslips, setPayslips] = useState([]);
    const [loans, setLoans] = useState([]);
    const [employees, setEmployees] = useState([]);
    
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
    const [isComponentsModalOpen, setIsComponentsModalOpen] = useState(false);
    const [payrollSettings, setPayrollSettings] = useState({
        includeHolidays: true,
        includeLeaves: true,
        basis: 'flat_30',
        enabledComponents: []
    });
    const [availableComponents, setAvailableComponents] = useState([]);
    const [newComponentInput, setNewComponentInput] = useState('');
    const [isSavingComponents, setIsSavingComponents] = useState(false);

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

    const fetchCompanySettings = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/company-settings`, { headers: authHeaders() });
            if (res.ok) {
                const data = await res.json();
                if (data.payrollSettings) {
                    setPayrollSettings({
                        includeHolidays: data.payrollSettings.includeHolidays !== false,
                        includeLeaves: data.payrollSettings.includeLeaves !== false,
                        basis: data.payrollSettings.basis || 'flat_30',
                        enabledComponents: data.payrollSettings.enabledComponents || []
                    });
                }
            }
        } catch (err) {
            console.error("Error loading payroll components:", err);
        }
    }, [authHeaders]);

    const fetchAvailableComponents = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/master-data?category=SalaryComponent`, { headers: authHeaders() });
            if (res.ok) {
                setAvailableComponents(await res.json());
            }
        } catch (err) {
            console.error("Error loading master components:", err);
        }
    }, [authHeaders]);

    const handleComponentAdd = async (e) => {
        if (e) e.preventDefault();
        const val = newComponentInput.trim();
        if (!val) return;
        
        if (availableComponents.some(comp => comp.name.toLowerCase() === val.toLowerCase())) {
            toast.error('Component already exists');
            return;
        }

        setIsSavingComponents(true);
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/master-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    category: 'SalaryComponent',
                    name: val,
                    isActive: true
                })
            });
            if (res.ok) {
                toast.success('Salary component added successfully!');
                setNewComponentInput('');
                await fetchAvailableComponents();
            } else {
                const errData = await res.json();
                throw new Error(errData.message || 'Failed to add component');
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSavingComponents(false);
        }
    };

    const handleComponentDelete = async (id, name) => {
        const compObj = availableComponents.find(c => c._id === id || c.name === name);
        const isGlobal = !compObj || !compObj.companyId;
        const token = localStorage.getItem('authToken');

        if (isGlobal) {
            if (!confirm('Are you sure you want to remove this global component?')) return;
            try {
                const res = await fetch('/api/master-data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({
                        category: 'SalaryComponent',
                        name: name,
                        isActive: false
                    })
                });
                if (res.ok) {
                    toast.success('Salary component removed successfully!');
                    await fetchAvailableComponents();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to remove component');
                }
            } catch (err) {
                toast.error(err.message);
            }
        } else {
            if (!confirm('Are you sure you want to delete this custom component?')) return;
            try {
                const res = await fetch(`/api/master-data/${id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    toast.success('Salary component deleted successfully!');
                    await fetchAvailableComponents();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to delete component');
                }
            } catch (err) {
                toast.error(err.message);
            }
        }
    };

    const handleSaveComponents = async () => {
        try {
            const settingsRes = await fetch(`${API_BASE}/company-settings`, { headers: authHeaders() });
            let currentSettings = {};
            if (settingsRes.ok) {
                currentSettings = await settingsRes.json();
            }
            const updated = {
                ...currentSettings,
                payrollSettings
            };
            const res = await fetch(`${API_BASE}/company-settings`, {
                method: 'PUT',
                headers: authHeaders(),
                body: JSON.stringify(updated)
            });
            if (res.ok) {
                toast.success("Salary components and calculation algorithm updated!");
                setIsComponentsModalOpen(false);
            } else {
                toast.error("Failed to update salary components.");
            }
        } catch {
            toast.error("Error saving components.");
        }
    };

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
        fetchCompanySettings();
        fetchAvailableComponents();
    }, [authHeaders, fetchCompanySettings, fetchAvailableComponents]);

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
    async function handleLoanAction(id, action) {
        if (!window.confirm(`Mark this loan as ${action}?`)) return;
        try {
            const res = await fetch(`${API_BASE}/loans/${id}/${action.toLowerCase()}`, {
                method: 'PUT',
                headers: authHeaders()
            });
            if (res.ok) {
                toast.success(`Loan ${action}d successfully!`);
                fetchLoans();
            } else {
                toast.error('Failed to update loan.');
            }
        } catch {
            toast.error('Error updating loan.');
        }
    };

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
            const deductionsTotal = slip.pfDeduction + slip.esiDeduction + slip.professionalTax + slip.tds + slip.loanEmi + (slip.lopDeduction || 0);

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
                            <tr>
                                <td class="label"></td>
                                <td></td>
                                <td class="label">Loss of Pay (LOP)</td>
                                <td>${(slip.lopDeduction || 0).toLocaleString()}</td>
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
            <AdminSidebar activeModule="salary" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64 relative">
                <div className="border-b border-neutral-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-black text-orange-500 uppercase tracking-[0.35em]">Command Center</p>
                        <h1 className="mt-2 text-3xl font-black text-black tracking-tight">Payroll Operations</h1>
                        <p className="text-sm text-neutral-500 mt-1">Manage salaries, loans, incentives, and statutory reports.</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <div className="flex gap-2 w-full sm:w-auto">
                            <select value={selectedMonthName} onChange={(e) => setSelectedMonthName(e.target.value)} className="px-4 py-2.5 rounded-xl border border-neutral-200 text-sm font-bold bg-white outline-none w-full sm:w-auto">
                                {monthsList.map(m => (
                                    <option key={m} value={m}>{m}</option>
                                ))}
                            </select>
                            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="px-4 py-2.5 rounded-xl border border-neutral-200 text-sm font-bold bg-white outline-none w-full sm:w-auto">
                                {yearsList.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex bg-neutral-50 p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
                            {['payslips', 'loans', 'reports'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition whitespace-nowrap ${activeTab === tab ? 'bg-white shadow text-orange-600' : 'text-neutral-500 hover:text-black'}`}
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
                                        <p className="text-xs text-neutral-500">Allocate department-wise bonuses before processing. Gratuity and Incentives are auto-calculated.</p>
                                        <label className="text-xs font-bold flex items-center gap-2">
                                            Overtime Multiplier: 
                                            <input type="number" step="0.1" className="border rounded px-2 py-1 w-20" value={overtimeMultiplier} onChange={e => setOvertimeMultiplier(Number(e.target.value))} />
                                        </label>
                                    </div>
                                </div>
                                <button onClick={() => setIsRunPayrollModalOpen(false)} className="text-neutral-500 hover:bg-neutral-50 p-2 rounded-full">✕</button>
                            </div>
                            
                            <div className="overflow-x-auto mb-6 border border-neutral-200 rounded-xl">
                                {(()=>{
                                    const uniqueDepartments = [...new Set(employees.map(emp => emp.department))].filter(Boolean);
                                    return (
                                        <table className="w-full text-left text-sm whitespace-nowrap">
                                            <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-black tracking-wider text-neutral-500">
                                                <tr>
                                                    <th className="p-3">Department</th>
                                                    <th className="p-3">Bonus (₹)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {uniqueDepartments.map(dept => (
                                                    <tr key={dept} className="hover:bg-neutral-50">
                                                        <td className="p-3">
                                                            <p className="font-bold text-black">{dept}</p>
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
                                <button onClick={() => setIsRunPayrollModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-neutral-600 bg-neutral-50 rounded-xl hover:bg-gray-200">Cancel</button>
                                <button onClick={handleRunPayroll} disabled={isGenerating} className="px-6 py-2.5 bg-black text-white text-sm font-bold rounded-xl shadow-md hover:bg-neutral-800 disabled:opacity-50 flex items-center gap-2">
                                    {isGenerating ? 'Processing Ledger...' : '⚡ Process Payroll Now'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* SALARY COMPONENTS MODAL */}
                {isComponentsModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-black text-black">⚙️ Salary Components Settings</h3>
                                <button onClick={() => setIsComponentsModalOpen(false)} className="text-neutral-500 hover:bg-neutral-50 p-2 rounded-full font-bold">✕</button>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Deduction & Calculation Basis</label>
                                    <select
                                        value={payrollSettings.basis || 'flat_30'}
                                        onChange={e => setPayrollSettings(prev => ({ ...prev, basis: e.target.value }))}
                                        className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm"
                                    >
                                        <option value="flat_30">Flat 30 Days</option>
                                        <option value="actual_month_days">Actual Month Days</option>
                                        <option value="working_days">Working Days (Excludes Sundays & Holidays)</option>
                                    </select>
                                    <p className="text-[10px] text-neutral-400 mt-1">Determines the denominator for monthly base salary calculation.</p>
                                </div>

                                <div className="space-y-2 pt-2">
                                    <label className="flex items-center gap-2 font-bold text-xs cursor-pointer select-none text-black">
                                        <input
                                            type="checkbox"
                                            checked={!!payrollSettings.includeHolidays}
                                            onChange={e => setPayrollSettings(prev => ({ ...prev, includeHolidays: e.target.checked }))}
                                            className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500"
                                        />
                                        Include Calendar Holidays as Paid Days
                                    </label>
                                    <label className="flex items-center gap-2 font-bold text-xs cursor-pointer select-none text-black">
                                        <input
                                            type="checkbox"
                                            checked={!!payrollSettings.includeLeaves}
                                            onChange={e => setPayrollSettings(prev => ({ ...prev, includeLeaves: e.target.checked }))}
                                            className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500"
                                        />
                                        Include Approved Leaves as Paid Days
                                    </label>
                                </div>

                                <div className="pt-2 border-t border-neutral-100">
                                    <label className="block text-sm font-bold text-black mb-2">Enable Salary Components</label>
                                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                        {availableComponents.map(comp => {
                                            const isChecked = !payrollSettings.enabledComponents || 
                                                              payrollSettings.enabledComponents.length === 0 || 
                                                              payrollSettings.enabledComponents.includes(comp.name);
                                            return (
                                                <div key={comp._id} className="flex items-center justify-between group py-0.5">
                                                    <label className="flex items-center gap-2 font-semibold text-xs cursor-pointer select-none text-neutral-700">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={e => {
                                                                let newEnabled = [...(payrollSettings.enabledComponents || [])];
                                                                if (newEnabled.length === 0 && availableComponents.length > 0) {
                                                                    newEnabled = availableComponents.map(c => c.name);
                                                                }
                                                                if (e.target.checked) {
                                                                    if (!newEnabled.includes(comp.name)) newEnabled.push(comp.name);
                                                                } else {
                                                                    newEnabled = newEnabled.filter(name => name !== comp.name);
                                                                }
                                                                setPayrollSettings(prev => ({ ...prev, enabledComponents: newEnabled }));
                                                            }}
                                                            className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500"
                                                        />
                                                        {comp.name}
                                                    </label>
                                                    <button
                                                        type="button"
                                                        title="Delete component"
                                                        onClick={() => handleComponentDelete(comp._id, comp.name)}
                                                        className="text-red-400 hover:text-red-600 text-xs font-black mr-1"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            );
                                        })}
                                        {availableComponents.length === 0 && (
                                            <p className="text-xs text-neutral-400 italic">No custom components found in Master Data. All default components will be calculated.</p>
                                        )}
                                    </div>
                                    <div className="flex gap-2 mt-3 pt-2 border-t border-neutral-100">
                                        <input
                                            type="text"
                                            value={newComponentInput}
                                            onChange={e => setNewComponentInput(e.target.value)}
                                            placeholder="New component name..."
                                            className="flex-1 rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-rose-400 bg-neutral-50 focus:bg-white text-black font-sans"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleComponentAdd}
                                            disabled={isSavingComponents}
                                            className="bg-black hover:bg-neutral-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition disabled:opacity-50"
                                        >
                                            {isSavingComponents ? 'Adding...' : '+ Add'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button onClick={() => setIsComponentsModalOpen(false)} className="px-4 py-2 text-xs font-bold text-neutral-600 bg-neutral-50 rounded-xl hover:bg-gray-200">Cancel</button>
                                <button onClick={handleSaveComponents} className="px-5 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-bold rounded-xl shadow-md">Save Settings</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* PAYSLIPS TAB */}
                {activeTab === 'payslips' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="p-6 bg-white border border-neutral-200 rounded-3xl shadow-sm">
                                <span className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">Total Net Payroll</span>
                                <span className="text-3xl font-black text-black block">₹{payrollStats.totalNetPay.toLocaleString()}</span>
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

                        <div className="flex justify-between flex-wrap gap-4 bg-white p-4 rounded-3xl border border-neutral-200 shadow-sm">
                            <input type="text" placeholder="Search employee..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full max-w-sm px-4 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl outline-none" />
                            <div className="flex gap-2 font-sans">
                                <button onClick={() => setIsComponentsModalOpen(true)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-neutral-800 text-xs font-bold uppercase tracking-widest rounded-xl shadow">⚙️ Salary Components</button>
                                <button onClick={handleBulkPrint} className="px-4 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-slate-800 shadow">📥 Bulk Payslips PDF</button>
                                <button onClick={openPayrollConfig} className="px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-neutral-800 shadow">⚡ Run Payroll</button>
                            </div>
                        </div>

                        <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden">
                            {isLoading ? (
                                <div className="p-16 text-center text-xs font-black text-rose-400 uppercase tracking-widest animate-pulse">Syncing Ledgers...</div>
                            ) : filteredPayslips.length === 0 ? (
                                <div className="p-16 text-center">
                                    <p className="text-lg font-bold text-black">No Payroll Data Found</p>
                                    <p className="text-sm text-neutral-500 mt-1">Run payroll for {selectedMonth} to generate records.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-neutral-50 border-b border-neutral-200">
                                            <tr>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider">Employee</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider">Earnings</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider">Deductions (Inc. EMI)</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider">Net Payable</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider">Status</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-neutral-500 uppercase tracking-wider text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 font-medium">
                                            {filteredPayslips.map((slip) => (
                                                <tr key={slip._id} className="hover:bg-neutral-50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <p className="font-bold text-black">{slip.employeeId?.name || 'Unknown'}</p>
                                                        <p className="text-[10px] text-neutral-500 font-mono tracking-wider">{slip.employeeId?.empId}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-black">
                                                        ₹{(slip.basicPay + slip.hra + slip.specialAllowance + slip.bonus + slip.incentives + (slip.gratuity || 0) + slip.overtimePay).toLocaleString()}
                                                        {(slip.bonus > 0 || slip.incentives > 0 || slip.gratuity > 0 || slip.overtimePay > 0) && <span className="ml-2 px-1.5 py-0.5 bg-orange-100 text-rose-800 text-[9px] font-black rounded uppercase">Special</span>}
                                                    </td>
                                                    <td className="px-6 py-4 text-rose-600 font-semibold">
                                                        - ₹{(slip.pfDeduction + slip.esiDeduction + slip.professionalTax + slip.tds + slip.loanEmi + (slip.lopDeduction || 0)).toLocaleString()}
                                                        {slip.loanEmi > 0 && <span className="ml-2 px-1.5 py-0.5 bg-rose-100 text-rose-800 text-[9px] font-black rounded uppercase">EMI</span>}
                                                        {slip.lopDeduction > 0 && <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-black rounded uppercase">LOP</span>}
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
                                                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg border transition-all ${slip.status === 'Paid' ? 'bg-neutral-50 text-neutral-400 border-neutral-200 cursor-not-allowed' : 'bg-orange-50 text-orange-600 border-rose-200 hover:bg-orange-100 shadow-sm'}`}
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
                    <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden p-6">
                        <div className="mb-6">
                            <h2 className="text-lg font-black text-black">Loan & Advance Requests</h2>
                            <p className="text-xs text-neutral-500 mt-1">Review employee loan requests. EMI deductions will be automatically calculated during payroll runs.</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-black tracking-wider text-neutral-500">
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
                                        <tr><td colSpan="6" className="py-12 text-center text-neutral-400 text-sm">No active loan requests.</td></tr>
                                    ) : (
                                        loans.map(loan => (
                                            <tr key={loan._id} className="hover:bg-neutral-50">
                                                <td className="p-4">
                                                    <p className="font-bold text-black">{loan.employeeId?.name}</p>
                                                    <p className="text-[10px] text-neutral-500">{loan.reason}</p>
                                                </td>
                                                <td className="p-4 font-mono font-bold text-orange-500">₹{loan.amount.toLocaleString()}</td>
                                                <td className="p-4 font-mono font-bold text-amber-600">₹{loan.emiAmount.toLocaleString()}/mo</td>
                                                <td className="p-4 font-mono font-bold text-rose-600">₹{loan.balanceRemaining.toLocaleString()}</td>
                                                <td className="p-4">
                                                    <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider border ${loan.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : loan.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : loan.status === 'Closed' ? 'bg-orange-50 text-orange-600 border-rose-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                                        {loan.status}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-right">
                                                    {loan.status === 'Pending' && (
                                                        <div className="flex justify-end gap-2">
                                                            <button onClick={() => handleLoanAction(loan._id, 'Rejected')} className="px-3 py-1.5 text-[10px] font-black text-rose-600 bg-rose-50 rounded-lg border border-rose-100 uppercase hover:bg-rose-100">Reject</button>
                                                            <button onClick={() => handleLoanAction(loan._id, 'Approved')} className="px-3 py-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 rounded-lg border border-emerald-100 uppercase hover:bg-emerald-100">Approve</button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* REPORTS TAB */}
                {activeTab === 'reports' && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-3xl border border-neutral-200 shadow-sm p-6">
                            <h2 className="text-xl font-black text-black mb-6 border-b border-neutral-100 pb-4">Statutory & Bank Reports - {selectedMonth}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* Bank Transfer */}
                                <div className="border border-rose-100 bg-orange-50/30 rounded-2xl p-5">
                                    <h3 className="font-black text-rose-900 text-sm mb-3">Bank Transfer Sheet</h3>
                                    <p className="text-xs text-orange-600 mb-4 h-8">Download CSV of all Net Payable amounts with Employee Bank Account & IFSC codes for direct banking portal upload.</p>
                                    <button onClick={() => handleDownloadReport('bank')} className="w-full py-2 bg-black text-white text-xs font-bold rounded-xl shadow hover:bg-neutral-800">Download CSV</button>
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
                                <div className="border border-neutral-200 bg-neutral-50/50 rounded-2xl p-5">
                                    <h3 className="font-black text-black text-sm mb-3">Master Salary Register</h3>
                                    <p className="text-xs text-neutral-500 mb-4 h-8">Complete holistic view of all components, earnings, and deductions for auditing.</p>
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