import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import AdminSidebar from '../components/AdminSidebar';
import Papa from 'papaparse';
import DocumentGeneratorModal from './DocumentGeneratorModal';

const Card = ({ children, className = '' }) => (
    <div className={`rounded-2xl border border-neutral-200/60 bg-white p-6 shadow-sm ${className}`}>
        {children}
    </div>
);

const SectionHeader = ({ title, subtitle }) => (
    <div className="mb-5">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-neutral-400">{title}</h3>
        {subtitle && <p className="text-sm font-semibold text-neutral-600 mt-1">{subtitle}</p>}
    </div>
);

import { usePersistentTab } from '../hooks/usePersistentTab';

export default function EmployeesTab() {
    const [subTab, setSubTab] = usePersistentTab('adminEmployeesTab', 'directory', ['directory', 'lifecycle', 'documents', 'data sync']);
    const [viewMode, setViewMode] = useState('list');
    const [searchQuery, setSearchQuery] = useState('');

    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formData, setFormData] = useState({});
    
    // Status Change / Promotion state
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [statusFormData, setStatusFormData] = useState({
        eventType: 'Promotion',
        newRole: '',
        newDepartment: '',
        notes: ''
    });

    // A3: Exit/Offboard modal state
    const [offboardModalOpen, setOffboardModalOpen] = useState(false);
    const [offboardFormData, setOffboardFormData] = useState({ exitDate: '', exitReason: 'Resignation', exitNotes: '', exitInterviewNotes: '', initiateFnf: true });
    const [offboardTarget, setOffboardTarget] = useState(null);

    // A4: Transfer modal state
    const [transferModalOpen, setTransferModalOpen] = useState(false);
    const [transferFormData, setTransferFormData] = useState({ newDepartment: '', newWorkLocation: 'Office', effectiveDate: '', notes: '' });
    const [availableDepartments, setAvailableDepartments] = useState([]);
    const [availableRoles, setAvailableRoles] = useState([]);

    // A5: Promote modal state
    const [promoteModalOpen, setPromoteModalOpen] = useState(false);
    const [promoteFormData, setPromoteFormData] = useState({ newRole: '', newSalary: '', newGratuityPercentage: '', effectiveDate: '', notes: '' });

    // A6: OTP Verification for Bank Changes
    const [bankOtpModalOpen, setBankOtpModalOpen] = useState(false);
    const [bankOtpCode, setBankOtpCode] = useState("");
    const [isBankChangeVerified, setIsBankChangeVerified] = useState(false);

    // Initial Data Fetchab (for promotion history)
    const [detailSubTab, setDetailSubTab] = useState('info');

    // Document modal state
    const [docModalOpen, setDocModalOpen] = useState(false);
    const [selectedDocType, setSelectedDocType] = useState(null);

    const API_URL = '/api/employees';
    const token = localStorage.getItem('authToken');
    const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };

    async function fetchEmployees() {
        setIsLoading(true);
        try {
            const res = await fetch(API_URL, { headers });
            if (!res.ok) throw new Error('Failed to fetch employees');
            const data = await res.json();
            setEmployees(data);
        } catch (err) {
            console.error(err);
            toast.error('Could not load employee database.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        setTimeout(() => fetchEmployees(), 0);
        // Fetch departments for Transfer modal
        async function fetchDepts() {
            try {
                const res = await fetch('/api/departments', { headers });
                if (res.ok) {
                    const data = await res.json();
                    setAvailableDepartments(data.map(d => d.name || d));
                }
            } catch (err) { console.error(err); }
        };
        // Fetch roles for Role dropdowns
        async function fetchRoles() {
            try {
                const res = await fetch('/api/roles', { headers });
                if (res.ok) {
                    const data = await res.json();
                    const combined = ['employee', 'hr', ...data.map(r => r.title || r)];
                    setAvailableRoles([...new Set(combined)]);
                }
            } catch (err) { console.error(err); }
        };
        fetchDepts();
        fetchRoles();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Lock body scroll when modal/drawer is open
    useEffect(() => {
        if (selectedEmployee || isFormOpen || statusModalOpen || offboardModalOpen || promoteModalOpen || docModalOpen || bankOtpModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [selectedEmployee, isFormOpen, statusModalOpen, offboardModalOpen, promoteModalOpen, docModalOpen, bankOtpModalOpen]);

    async function handleSaveEmployee(e) {
        if (e) e.preventDefault();
        
        const isEditing = !!formData._id;
        const originalEmp = isEditing ? employees.find(emp => emp._id === formData._id) : null;
        
        // OTP Verification check for Admin changing an existing account number
        if (isEditing && originalEmp && originalEmp.accountNumber && formData.accountNumber !== originalEmp.accountNumber) {
            if (!isBankChangeVerified) {
                toast.info("Security lock: OTP required to change an existing Salary Account.");
                setBankOtpModalOpen(true);
                return;
            }
        }

        setIsSaving(true);
        const method = isEditing ? 'PUT' : 'POST';
        const url = isEditing ? `${API_URL}/${formData._id}` : `${API_URL}/create-employee`;

        let payload = { ...formData };
        
        // Default probation to 0 if left untouched
        if (!payload.probationPeriodValue) {
            payload.probationPeriodValue = 0;
            payload.probationPeriodUnit = 'Days';
        }

        if (payload.probationPeriodValue !== undefined && payload.probationPeriodUnit) {
            const today = new Date();
            const val = parseInt(payload.probationPeriodValue, 10) || 0;
            let daysToAdd = 0;
            if (payload.probationPeriodUnit === 'Days') daysToAdd = val;
            if (payload.probationPeriodUnit === 'Weeks') daysToAdd = val * 7;
            if (payload.probationPeriodUnit === 'Months') daysToAdd = val * 30; // Approx 30 days
            
            const probationEnd = new Date(today.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
            const joinDate = new Date(probationEnd.getTime() + 24 * 60 * 60 * 1000); // Day after probation ends
            
            payload.probationEndDate = probationEnd;
            payload.joinDate = joinDate;
        }

        try {
            const res = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const errorText = await res.text();
                throw new Error(errorText || 'Failed to save employee');
            }

            toast.success(isEditing ? 'Employee updated successfully!' : 'New employee onboarded!');
            setIsFormOpen(false);
            fetchEmployees();
            if (selectedEmployee && selectedEmployee._id === formData._id) {
                setSelectedEmployee({ ...selectedEmployee, ...formData });
            }
        } catch (err) {
            toast.error(`Save failed: ${err.message}`);
        } finally {
            setIsSaving(false);
            setIsBankChangeVerified(false); // Reset verification state
        }
    };

    const handleVerifyBankOtp = () => {
        if (bankOtpCode === "1234") {
            toast.success("OTP Verified! Saving bank account changes...");
            setIsBankChangeVerified(true);
            setBankOtpModalOpen(false);
            setBankOtpCode("");
            // Re-trigger save
            setTimeout(() => {
                handleSaveEmployee(null); // Call without event since we already prevented default
            }, 100);
        } else {
            toast.error("Invalid verification code. Bank changes aborted.");
        }
    };

    async function handleToggleStatus(empId, currentStatus, empName) {
        const newStatus = isActiveStatus(currentStatus) ? 'Inactive' : 'Active';
        const actionText = newStatus === 'Inactive' ? 'inactivate' : 'activate';
        if (!window.confirm(`Are you sure you want to ${actionText} ${empName || 'this employee'} with ID ${empId}?`)) return;

        if (newStatus === 'Archived') {
            if (window.confirm('Would you like to initiate Full & Final (FnF) Settlement and calculate pending dues?')) {
                toast.success('FnF Settlement initiated! Final payslip is ready in Payroll.');
            }
        }

        try {
            const res = await fetch(`${API_URL}/${empId}`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ status: newStatus }),
            });
            if (!res.ok) {
                const errorText = await res.text();
                throw new Error(errorText || 'Failed to change status');
            }

            toast.info(`Employee status updated to ${newStatus}`);
            fetchEmployees();
            if (selectedEmployee && selectedEmployee._id === empId) {
                setSelectedEmployee({ ...selectedEmployee, status: newStatus });
            }
        } catch (err) {
            toast.error(err.message);
        }
    };

    // Duplicate variable removed

    async function handleStatusChangeSubmit(e) {
        e.preventDefault();
        setIsSaving(true);
        try {
            const res = await fetch(`${API_URL}/${selectedEmployee._id}/status-change`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(statusFormData),
            });
            if (!res.ok) throw new Error(await res.text() || 'Failed to update status');
            
            toast.success("Employee status updated successfully!");
            setStatusModalOpen(false);
            fetchEmployees();
            
            // Optionally update selected employee immediately if still open
            const updatedData = await res.json();
            setSelectedEmployee(updatedData);
        } catch(err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    // A3: Handle Offboard
    async function handleOffboardSubmit(e) {
        e.preventDefault();
        setIsSaving(true);
        try {
            const target = offboardTarget || selectedEmployee;
            const res = await fetch(`${API_URL}/${target._id}/offboard`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(offboardFormData),
            });
            if (!res.ok) throw new Error(await res.text() || 'Offboarding failed');
            toast.success(`${target.name} has been set to Offboarded/Notice Period.`);
            setOffboardModalOpen(false);
            setOffboardFormData({ exitDate: '', exitReason: 'Resignation', exitNotes: '', exitInterviewNotes: '', initiateFnf: true });
            fetchEmployees();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    // A4: Handle Transfer
    async function handleTransferSubmit(e) {
        e.preventDefault();
        setIsSaving(true);
        try {
            const res = await fetch(`${API_URL}/${selectedEmployee._id}/transfer`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(transferFormData),
            });
            if (!res.ok) throw new Error(await res.text() || 'Transfer failed');
            const updated = await res.json();
            toast.success(`${selectedEmployee.name} transferred to ${transferFormData.newDepartment}.`);
            setTransferModalOpen(false);
            setTransferFormData({ newDepartment: '', newWorkLocation: 'Office', effectiveDate: '', notes: '' });
            fetchEmployees();
            setSelectedEmployee(updated);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    // A5: Handle Promote
    async function handlePromoteSubmit(e) {
        e.preventDefault();
        setIsSaving(true);
        try {
            const res = await fetch(`${API_URL}/${selectedEmployee._id}/promote`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(promoteFormData),
            });
            if (!res.ok) throw new Error(await res.text() || 'Promotion failed');
            const updated = await res.json();
            toast.success(`${selectedEmployee.name} promoted to ${promoteFormData.newRole}!`);
            setPromoteModalOpen(false);
            setPromoteFormData({ newRole: '', newSalary: '', newGratuityPercentage: '', effectiveDate: '', notes: '' });
            fetchEmployees();
            setSelectedEmployee(updated);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const openEditForm = (emp, e) => {
        if (e) e.stopPropagation();
        setFormData(emp);
        setIsFormOpen(true);
    };

    async function handleExportCSV() {
        if (!employees || employees.length === 0) {
            toast.warn('No data found to export');
            return;
        }
        try {
            const res = await fetch(`${API_URL}/bulk-export`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Export failed');
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `employee_export_${new Date().getTime()}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success("Export successful!");
        } catch (err) {
            toast.error("Export error: " + err.message);
        }
    };

    const handleImportCSV = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const data = results.data;
                if (!data || data.length === 0) {
                    toast.error("CSV file is empty or invalid");
                    return;
                }
                
                try {
                    const res = await fetch(`${API_URL}/bulk-import`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({ employees: data })
                    });
                    const resData = await res.json();
                    
                    if (res.ok) {
                        toast.success(`Successfully imported ${resData.insertedCount} employees`);
                        fetchEmployees();
                    } else {
                        toast.error(resData.message || "Import failed");
                    }
                } catch (err) {
                    toast.error(err.message || "Failed to process import");
                }
                
                e.target.value = null; // reset input
            },
            error: (err) => {
                toast.error(`Error parsing CSV: ${err.message}`);
                e.target.value = null;
            }
        });
    };

    const normalizeStatus = (status) => (String(status || '').trim().toLowerCase());
    const isActiveStatus = (status) => normalizeStatus(status) === 'active';
    const isOffboardedStatus = (status) => normalizeStatus(status) === 'offboarded';

    const filteredEmployees = employees.filter((emp) =>
        !isOffboardedStatus(emp.status) &&
        ((emp.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (emp.department || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (emp.empId || '').toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const activeCount = employees.filter((emp) => isActiveStatus(emp.status)).length;
    const offboardedCount = employees.filter((emp) => isOffboardedStatus(emp.status)).length;
    const departmentCount = new Set(employees.map((emp) => emp.department).filter(Boolean)).size;
    const selectedEmp = selectedEmployee;

    const allLifecycleEvents = employees.flatMap(emp => 
        (emp.jobHistory || []).map(event => ({ ...event, employeeName: emp.name, employeeRole: emp.role }))
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer />
            <AdminSidebar activeModule="employees" />
            <main className="flex-1 p-4 md:p-8 overflow-y-auto md:ml-64">
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">HR Command Center</p>
                            <h1 className="mt-3 text-4xl font-black tracking-tight text-black">Employee Management</h1>
                            <p className="mt-2 max-w-2xl text-sm text-neutral-500">Manage the full employee lifecycle, from onboarding and status changes to documents and bulk sync.</p>
                        </div>
                        <div className="flex flex-col items-start gap-3 sm:items-end">
                            <Link
                                to="/admin/Employees/offboarded"
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-black font-bold text-xs rounded-xl shadow-sm hover:shadow-md hover:bg-neutral-50 transition-all border border-neutral-200 uppercase tracking-widest"
                            >
                                View Offboarded
                                {offboardedCount > 0 && (
                                    <span className="ml-2 inline-flex items-center rounded-full bg-orange-500 px-2 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-white border border-orange-600">
                                        {offboardedCount}
                                    </span>
                                )}
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Card className="border-neutral-100 bg-white">
                            <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Total Employees</p>
                            <p className="mt-4 text-4xl font-black text-black">{employees.length}</p>
                        </Card>
                        <Card className="border-neutral-100 bg-white">
                            <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Active / Offboarded</p>
                            <p className="mt-4 text-4xl font-black text-black"><span className="text-black">{activeCount}</span> / <span className="text-orange-500">{offboardedCount}</span></p>
                        </Card>
                        <Card className="border-neutral-100 bg-white">
                            <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Departments</p>
                            <p className="mt-4 text-4xl font-black text-black">{departmentCount}</p>
                        </Card>
                    </div>

                    <div className="rounded-2xl border border-neutral-200 bg-neutral-100 p-1 shadow-sm flex overflow-x-auto">
                        <div className="flex flex-wrap gap-2">
                            {['directory', 'lifecycle', 'documents', 'data sync'].map((st) => (
                                <button
                                    key={st}
                                    type="button"
                                    onClick={() => setSubTab(st)}
                                    className={`px-6 py-2.5 rounded-xl text-sm font-bold uppercase tracking-widest transition-all duration-300 ${subTab === st
                                        ? 'bg-black text-white shadow-md'
                                        : 'text-neutral-500 hover:text-black hover:bg-neutral-200/50'
                                        }`}
                                >
                                    {st === 'data sync' ? 'Data Sync' : st.charAt(0).toUpperCase() + st.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="p-20 text-center text-xs font-bold text-neutral-400 uppercase tracking-widest animate-pulse">Syncing Directory...</div>
                    ) : (
                        <>
                            {subTab === 'directory' && (
                                <Card className="p-0! overflow-hidden">
                                    <div className="p-6 border-b border-neutral-100 flex flex-col sm:flex-row justify-between items-center gap-4">
                                        <div className="relative w-full sm:max-w-xs">
                                            <input
                                                type="text"
                                                placeholder="Search by name, ID, dept..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-orange-500 focus:outline-none"
                                            />
                                            <span className="absolute left-3.5 top-3 text-neutral-400">🔍</span>
                                        </div>
                                        <div className="flex bg-neutral-50 p-1 rounded-lg border border-neutral-200">
                                            <button
                                                onClick={() => setViewMode('list')}
                                                className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-white shadow-sm text-orange-500' : 'text-neutral-400'}`}
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => setViewMode('grid')}
                                                className={`p-1.5 rounded-md ${viewMode === 'grid' ? 'bg-white shadow-sm text-orange-500' : 'text-neutral-400'}`}
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    {viewMode === 'list' ? (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-neutral-50 border-b border-neutral-200">
                                                    <tr>
                                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-500">Employee</th>
                                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-500">Role & Dept</th>
                                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-500">Status</th>
                                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-500 text-right">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-neutral-100 bg-white">
                                                    {filteredEmployees.map((emp) => (
                                                        <tr
                                                            key={emp._id}
                                                            className="hover:bg-neutral-50/60 transition cursor-pointer group"
                                                            onClick={() => setSelectedEmployee(emp)}
                                                        >
                                                            <td className="px-6 py-4">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-9 w-9 rounded-full bg-neutral-100 flex items-center justify-center font-bold text-black text-xs border border-neutral-200">
                                                                        {emp.name?.charAt(0)}
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-bold text-black group-hover:text-orange-500 transition-colors">{emp.name}</p>
                                                                        <p className="text-[10px] font-mono text-neutral-400">{emp.empId}</p>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <p className="font-semibold text-neutral-700">{emp.role}</p>
                                                                <p className="text-xs text-neutral-500">{emp.department}</p>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <span
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleToggleStatus(emp._id, emp.status, emp.name);
                                                                    }}
                                                                    className={`cursor-pointer hover:opacity-80 transition px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${emp.status === 'Active'
                                                                        ? 'bg-orange-50 text-orange-600 border-orange-200'
                                                                        : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                                                                        }`}
                                                                >
                                                                    {emp.status}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                                <button onClick={(e) => openEditForm(emp, e)} className="text-neutral-400 hover:text-orange-500 font-bold text-xs mr-3">
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setOffboardTarget(emp);
                                                                        setOffboardModalOpen(true);
                                                                    }}
                                                                    className="text-rose-400 hover:text-rose-600 font-bold text-xs"
                                                                >
                                                                    {isOffboardedStatus(emp.status) ? 'Edit Offboard' : 'Offboard'}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {filteredEmployees.length === 0 && (
                                                        <tr>
                                                            <td colSpan="4" className="text-center py-10 text-neutral-400 text-sm font-semibold">
                                                                No employees found.
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 bg-neutral-50/50">
                                            {filteredEmployees.map((emp) => (
                                                <div
                                                    key={emp._id}
                                                    onClick={() => setSelectedEmployee(emp)}
                                                    className="bg-white border border-neutral-200 p-5 rounded-2xl shadow-sm hover:shadow-md hover:border-orange-200 transition cursor-pointer text-center flex flex-col items-center"
                                                >
                                                    <div className="h-16 w-16 rounded-full bg-neutral-100 flex items-center justify-center font-black text-black text-xl mb-4 border-2 border-white shadow-sm">
                                                        {emp.name?.charAt(0)}
                                                    </div>
                                                    <h4 className="font-bold text-black text-base">{emp.name}</h4>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mt-1">{emp.empId}</p>
                                                    <div className="mt-4 w-full pt-4 border-t border-neutral-100 space-y-1">
                                                        <p className="text-xs font-semibold text-neutral-600">{emp.role}</p>
                                                        <p className="text-xs text-neutral-500">{emp.department}</p>
                                                    </div>
                                                    <span
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleToggleStatus(emp._id, emp.status, emp.name);
                                                        }}
                                                        className={`cursor-pointer hover:opacity-80 transition mt-4 w-full block py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${isActiveStatus(emp.status)
                                                            ? 'bg-orange-50 text-orange-600 border-orange-200'
                                                            : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                                                            }`}
                                                    >
                                                        {emp.status}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Card>
                            )}

                            {subTab === 'lifecycle' && (
                                <Card>
                                    <SectionHeader title="Employee Lifecycle Events" subtitle="Recent promotions, transfers, and role changes" />
                                    <div className="space-y-4">
                                        {allLifecycleEvents.length > 0 ? allLifecycleEvents.map((event, idx) => (
                                            <div key={idx} className={`flex items-center gap-4 p-4 border rounded-xl ${
                                                event.eventType === 'Promotion' ? 'border-emerald-100 bg-emerald-50/30' : 
                                                event.eventType === 'Transfer' ? 'border-rose-100 bg-orange-50/30' : 'border-neutral-200 bg-neutral-50'
                                            }`}>
                                                <span className="text-2xl">
                                                    {event.eventType === 'Promotion' ? '🚀' : event.eventType === 'Transfer' ? '🔄' : '📌'}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-bold text-black">
                                                        {event.employeeName} {event.eventType === 'Promotion' ? 'promoted to' : 'transferred to'} {event.newRole}
                                                    </p>
                                                    <p className="text-xs text-neutral-500">
                                                        {event.previousDepartment} {'->'} {event.newDepartment} {'|'} {new Date(event.date).toLocaleDateString()}
                                                    </p>
                                                    {event.notes && <p className="text-xs italic text-neutral-500 mt-1">Note: {event.notes}</p>}
                                                </div>
                                            </div>
                                        )) : (
                                            <p className="text-neutral-500 text-sm italic">No lifecycle events recorded yet.</p>
                                        )}
                                    </div>
                                </Card>
                            )}

                            {subTab === 'documents' && (
                                <Card>
                                    <SectionHeader title="Document Generation Engine" subtitle="Automatically generate official HR letters for employees" />
                                    <div className="mb-6 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                                        <label className="block text-xs font-bold text-black mb-2">Select Employee to Generate Documents For:</label>
                                        <select 
                                            value={selectedEmployee?._id || ''} 
                                            onChange={(e) => setSelectedEmployee(employees.find(emp => emp._id === e.target.value))}
                                            className="w-full max-w-md px-4 py-2 rounded-lg border border-neutral-300 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                                        >
                                            <option value="">-- Choose Employee --</option>
                                            {employees.map(emp => (
                                                <option key={emp._id} value={emp._id}>{emp.name} ({emp.empId})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {['Offer Letter', 'ID Card', 'Experience Letter', 'Relieving Letter'].map((doc) => (
                                            <div key={doc} className="border border-neutral-200 rounded-xl p-5 hover:border-orange-500 transition group">
                                                <h4 className="font-bold text-black group-hover:text-orange-500 transition">{doc} Generation</h4>
                                                <p className="text-xs text-neutral-500 mt-2 mb-4">Select an employee above to auto-fill variables and generate PDF.</p>
                                                <button 
                                                    disabled={!selectedEmployee}
                                                    onClick={() => {
                                                        setSelectedDocType(doc);
                                                        setDocModalOpen(true);
                                                    }}
                                                    className="bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 w-full transition"
                                                >
                                                    Initialize Document
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </Card>
                            )}

                            {subTab === 'data sync' && (
                                <Card>
                                    <SectionHeader title="Bulk Data Synchronization" subtitle="Import or Export employee data via CSV/Excel formats" />
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                                        <div className="relative border-2 border-dashed border-neutral-300 rounded-2xl p-10 flex flex-col items-center justify-center text-center bg-neutral-50 hover:bg-neutral-50 transition cursor-pointer">
                                            <span className="text-4xl mb-3">📥</span>
                                            <h4 className="font-bold text-black">Import Employees</h4>
                                            <button className="mt-6 bg-white border border-neutral-200 text-black shadow-sm px-5 py-2 rounded-xl text-xs font-bold hover:text-orange-500 pointer-events-none">Select CSV File</button>
                                            <input 
                                                type="file" 
                                                accept=".csv" 
                                                onChange={handleImportCSV} 
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                title="Upload CSV File"
                                            />
                                        </div>
                                        <div className="border border-neutral-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center bg-white shadow-sm">
                                            <span className="text-4xl mb-3">📤</span>
                                            <h4 className="font-bold text-black">Export Directory</h4>
                                            <button onClick={handleExportCSV} className="mt-6 bg-black text-white shadow-md px-5 py-2 rounded-xl text-xs font-bold hover:bg-neutral-800 transition">Download Backup</button>
                                        </div>
                                    </div>
                                </Card>
                            )}
                        </>
                    )}
                </div>
                {selectedEmp && (
                    <div
                        className="fixed inset-0 z-90 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setSelectedEmployee(null)}
                    >
                        <div
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
                                <div>
                                    <h3 className="text-xl font-black text-black">{selectedEmp.name}</h3>
                                     <p className="text-xs font-semibold text-neutral-500 mt-1">{selectedEmp.empId} &middot; {selectedEmp.department}</p>
                                </div>
                                <button
                                    onClick={() => setSelectedEmployee(null)}
                                    className="h-10 w-10 bg-white border border-neutral-200 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-50 font-bold"
                                >
                                    x
                                </button>
                            </div>
                            <div className="p-6 overflow-y-auto flex-1">
                                {/* A5: Promotion History Sub-Tab */}
                                <div className="mb-4 flex gap-2">
                                    {['info', 'history'].map(st => (
                                        <button
                                            key={st}
                                            onClick={() => setDetailSubTab(st)}
                                            className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                                                detailSubTab === st
                                                    ? 'bg-black text-white shadow'
                                                    : 'bg-neutral-50 text-neutral-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            {st === 'info' ? 'Profile Info' : 'Promotion History'}
                                        </button>
                                    ))}
                                </div>

                                {detailSubTab === 'history' ? (
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h4 className="text-sm font-black text-black">Career Timeline</h4>
                                        </div>
                                        {(selectedEmp.jobHistory || []).length === 0 ? (
                                            <div className="py-8 text-center text-sm text-neutral-400 italic">No career events recorded yet.</div>
                                        ) : (
                                            <div className="relative pl-6 border-l-2 border-neutral-200 space-y-6">
                                                {[...(selectedEmp.jobHistory || [])].reverse().map((ev, idx) => (
                                                    <div key={idx} className="relative">
                                                        <div className="absolute -left-7.25 top-1 h-4 w-4 rounded-full bg-white border-2 border-rose-400 shadow-sm" />
                                                        <div className={`p-4 rounded-xl border ${
                                                            ev.eventType === 'Promotion' ? 'bg-emerald-50 border-emerald-100' :
                                                            ev.eventType === 'Transfer' ? 'bg-sky-50 border-sky-100' : 'bg-neutral-50 border-neutral-200'
                                                        }`}>
                                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                                                    ev.eventType === 'Promotion' ? 'bg-emerald-200 text-emerald-800' :
                                                                    ev.eventType === 'Transfer' ? 'bg-sky-200 text-sky-800' : 'bg-slate-200 text-black'
                                                                }`}>{ev.eventType}</span>
                                                                <span className="text-[10px] text-neutral-400 font-semibold">{ev.date ? new Date(ev.date).toLocaleDateString() : 'N/A'}</span>
                                                            </div>
                                                            {ev.previousRole && ev.newRole && ev.previousRole !== ev.newRole && (
                                                                <p className="text-sm font-bold text-black">{ev.previousRole} {'->'} {ev.newRole}</p>
                                                            )}
                                                            {ev.previousDepartment && ev.newDepartment && ev.previousDepartment !== ev.newDepartment && (
                                                                <p className="text-xs text-neutral-500 mt-0.5">{ev.previousDepartment} {'->'} {ev.newDepartment}</p>
                                                            )}
                                                            {ev.newSalary && (
                                                                <p className="text-xs text-emerald-700 font-semibold mt-1">New Salary: {'Rs.'}{ev.newSalary.toLocaleString()}</p>
                                                            )}
                                                            {ev.notes && <p className="text-xs italic text-neutral-500 mt-1 border-t border-neutral-100 pt-1">Note: {ev.notes}</p>}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                                    <Card className="xl:col-span-1 flex flex-col items-center text-center h-fit">
                                        <div className="h-24 w-24 rounded-full bg-linear-to-tr from-rose-500 to-purple-500 text-white flex items-center justify-center text-3xl font-black shadow-lg">
                                            {selectedEmp.name?.charAt(0)}
                                        </div>
                                        <h3 className="text-lg font-black text-black mt-4">{selectedEmp.name}</h3>
                                        <p className="text-sm font-semibold text-orange-500">{selectedEmp.role}</p>
                                        <span
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggleStatus(selectedEmp._id, selectedEmp.status, selectedEmp.name);
                                            }}
                                            className={`cursor-pointer hover:opacity-80 transition mt-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${selectedEmp.status === 'Active'
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-rose-100 text-rose-700'
                                                }`}
                                        >
                                            {selectedEmp.status}
                                        </span>
                                        <div className="w-full mt-6 pt-6 border-t border-neutral-100 space-y-3 text-left">
                                            <div>
                                                <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Email</p>
                                                <p className="text-sm font-semibold text-black">{selectedEmp.email || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Phone</p>
                                                <p className="text-sm font-semibold text-black">{selectedEmp.phone || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Location</p>
                                                <p className="text-sm font-semibold text-black">{selectedEmp.address || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </Card>
                                    <div className="space-y-6 xl:col-span-2">
                                        <Card>
                                            <SectionHeader title="Professional Information" />
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4">
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Department</p>
                                                    <p className="text-sm font-semibold text-black">{selectedEmp.department || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Employment Type</p>
                                                    <p className="text-sm font-semibold text-black">{selectedEmp.type || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Work Model</p>
                                                    <p className="text-sm font-semibold text-black">{selectedEmp.location || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Date of Joining</p>
                                                    <p className="text-sm font-semibold text-black">
                                                        {selectedEmp.joinDate ? new Date(selectedEmp.joinDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : (selectedEmp.doj || 'N/A')}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Reporting Manager</p>
                                                    <p className="text-sm font-semibold text-black">{selectedEmp.manager || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Probation End</p>
                                                    <p className="text-sm font-semibold text-black">
                                                        {selectedEmp.probationEndDate ? new Date(selectedEmp.probationEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : (selectedEmp.probationEnd || 'N/A')}
                                                    </p>
                                                </div>
                                            </div>
                                        </Card>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <Card>
                                                <SectionHeader title="Personal Details" />
                                                <div className="space-y-4">
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">Date of Birth</span>
                                                        <span className="text-xs font-bold text-black">{selectedEmp.dob || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">Gender</span>
                                                        <span className="text-xs font-bold text-black">{selectedEmp.gender || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">Blood Group</span>
                                                        <span className="text-xs font-bold text-rose-600">{selectedEmp.bloodGroup || 'N/A'}</span>
                                                    </div>
                                                    
                                                </div>
                                            </Card>
                                            <Card>
                                                <SectionHeader title="Identity & Financials" />
                                                <div className="space-y-4">
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">PAN</span>
                                                        <span className="text-xs font-bold font-mono text-black">
                                                            {selectedEmp.panCard ? <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 text-[10px] uppercase">Uploaded (PDF)</span> : (selectedEmp.panNumber || selectedEmp.pan || 'Missing')}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">Aadhaar</span>
                                                        <span className="text-xs font-bold font-mono text-orange-500">
                                                            {selectedEmp.aadhaarCard ? <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 text-[10px] uppercase">Uploaded (PDF)</span> : (selectedEmp.aadhaarNumber || selectedEmp.aadhaar || 'Missing')}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-50 pb-2">
                                                        <span className="text-xs font-semibold text-neutral-500">Bank Name</span>
                                                        <span className="text-xs font-bold text-black">{selectedEmp.bankName || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex justify-between pb-2">
                                                        <span className={`text-xs font-semibold ${!selectedEmp.accountNumber ? 'text-red-600' : 'text-neutral-500'}`}>Salary A/C</span>
                                                        <span className={`text-xs font-bold ${!selectedEmp.accountNumber ? 'text-red-500 uppercase text-[10px] px-2 py-0.5 bg-red-50 border border-red-100 rounded' : 'text-black'} truncate max-w-37.5`}>
                                                            {selectedEmp.accountNumber || 'Missing (Action Required)'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </Card>
                                        </div>
                                    </div>
                                </div>
                                )}
                            </div>
                            <div className="p-6 border-t border-neutral-100 bg-neutral-50 flex flex-wrap justify-end gap-3">
                                <button
                                    onClick={() => {
                                        setOffboardTarget(selectedEmp);
                                        setOffboardFormData({ exitDate: '', exitReason: 'Resignation', exitNotes: '', exitInterviewNotes: '', initiateFnf: true });
                                        setOffboardModalOpen(true);
                                    }}
                                    className="px-5 py-2 text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition"
                                >
                                    Exit/Offboard
                                </button>
                                <button
                                    onClick={() => setTransferModalOpen(true)}
                                    className="px-5 py-2 text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition"
                                >
                                    Transfer Employee
                                </button>
                                <button
                                    onClick={() => setPromoteModalOpen(true)}
                                    className="px-5 py-2 text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 transition"
                                >
                                    Promote Employee
                                </button>
                                <button
                                    onClick={() => setSelectedEmployee(null)}
                                    className="px-5 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => openEditForm(selectedEmp)}
                                    className="px-6 py-2 text-sm font-bold text-white bg-black rounded-xl shadow-md hover:bg-neutral-800 transition"
                                >
                                    Edit Profile
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {isFormOpen && (
                    <div className="fixed inset-0 z-100 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
                                <div>
                                    <h3 className="text-xl font-black text-black">{formData._id ? 'Edit Employee Details' : 'Onboard New Employee'}</h3>
                                    <p className="text-xs font-semibold text-neutral-500 mt-1">Update the employee profile and save changes.</p>
                                </div>
                                <button onClick={() => setIsFormOpen(false)} className="h-8 w-8 bg-white border border-neutral-200 rounded-full text-neutral-500 hover:bg-neutral-50 font-bold">x</button>
                            </div>
                            <div className="p-6 overflow-y-auto flex-1">
                                <form id="empForm" onSubmit={handleSaveEmployee} className="space-y-8">
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-4 border-b border-neutral-100 pb-2">Basic Information</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Full Name *</label>
                                                <input required type="text" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Employee ID *</label>
                                                <input required type="text" value={formData.empId || ''} onChange={(e) => setFormData({ ...formData, empId: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Email Address *</label>
                                                <input required type="email" value={formData.email || ''} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-4 border-b border-neutral-100 pb-2">Professional Alignment</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Designation / Role</label>
                                                <select required value={formData.role || ''} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none capitalize">
                                                    {availableRoles.length === 0 && <option value="" disabled>Loading roles...</option>}
                                                    <option value="" disabled>Select Role</option>
                                                    {availableRoles.map((r, i) => <option key={i} value={r}>{r}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Department</label>
                                                <input required type="text" value={formData.department || ''} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Employment Type</label>
                                                <select required value={formData.employmentType || 'Full-time'} onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none">
                                                    <option value="Full-time">Full-time</option>
                                                    <option value="Part-time">Part-time</option>
                                                    <option value="Contract">Contract</option>
                                                    <option value="Intern">Intern</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Work Model</label>
                                                <select required value={formData.workLocation || 'Office'} onChange={(e) => setFormData({ ...formData, workLocation: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none">
                                                    <option value="Office">Office</option>
                                                    <option value="Remote">Remote</option>
                                                    <option value="Hybrid">Hybrid</option>
                                                </select>
                                            </div>
                                            <div className="col-span-2 flex gap-2">
                                                <div className="flex-1">
                                                    <label className="block text-xs font-bold text-black mb-1">Probation Duration</label>
                                                    <input type="number" min="0" placeholder="e.g. 3" value={formData.probationPeriodValue || ''} onChange={(e) => setFormData({ ...formData, probationPeriodValue: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none" />
                                                </div>
                                                <div className="flex-1">
                                                    <label className="block text-xs font-bold text-black mb-1">Unit</label>
                                                    <select value={formData.probationPeriodUnit || 'Months'} onChange={(e) => setFormData({ ...formData, probationPeriodUnit: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none">
                                                        <option value="Days">Days</option>
                                                        <option value="Weeks">Weeks</option>
                                                        <option value="Months">Months</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-4 border-b border-neutral-100 pb-2">Identity & Financials</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">PAN Details</label>
                                                <div className="flex gap-2">
                                                    <input type="text" readOnly value={formData.panNumber || formData.pan || 'N/A'} className="flex-1 text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none bg-neutral-50 text-neutral-500" />
                                                    {formData.panCard && typeof formData.panCard === 'string' && (
                                                        <button type="button" onClick={() => window.open(`/uploads/${formData.panCard}`, '_blank')} className="px-3 py-2 bg-orange-50 text-orange-500 rounded-lg text-xs font-bold hover:bg-orange-100 whitespace-nowrap">View PDF</button>
                                                    )}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Aadhaar Details</label>
                                                <div className="flex gap-2">
                                                    <input type="text" readOnly value={formData.aadhaarNumber || formData.aadhaar || 'N/A'} className="flex-1 text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none bg-neutral-50 text-neutral-500" />
                                                    {formData.aadhaarCard && typeof formData.aadhaarCard === 'string' && (
                                                        <button type="button" onClick={() => window.open(`/uploads/${formData.aadhaarCard}`, '_blank')} className="px-3 py-2 bg-orange-50 text-orange-500 rounded-lg text-xs font-bold hover:bg-orange-100 whitespace-nowrap">View PDF</button>
                                                    )}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Bank Name</label>
                                                <input type="text" placeholder="e.g. HDFC Bank" value={formData.bankName || ''} onChange={(e) => setFormData({ ...formData, bankName: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-black mb-1">Salary A/C Number</label>
                                                <input type="text" placeholder="Account Number" value={formData.accountNumber || ''} onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })} className="w-full text-sm px-3 py-2 rounded-lg border border-red-300 focus:ring-2 focus:ring-red-400 outline-none bg-red-50" />
                                            </div>
                                        </div>
                                    </div>
                                </form>
                            </div>
                            <div className="p-6 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-3">
                                <button onClick={() => setIsFormOpen(false)} className="px-5 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                <button form="empForm" type="submit" disabled={isSaving} className="px-6 py-2 text-sm font-bold text-white bg-black rounded-xl shadow-md hover:bg-neutral-800 disabled:bg-rose-300 transition">
                                    {isSaving ? 'Processing...' : formData._id ? 'Save Changes' : 'Onboard Employee'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {docModalOpen && selectedEmployee && selectedDocType && (
                    <DocumentGeneratorModal 
                        type={selectedDocType} 
                        employee={selectedEmployee} 
                        onClose={() => setDocModalOpen(false)} 
                    />
                )}
                
                {statusModalOpen && selectedEmployee && (
                    <div className="fixed inset-0 z-110 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
                                <div>
                                    <h3 className="text-xl font-black text-black">Change Status / Role</h3>
                                    <p className="text-xs font-semibold text-neutral-500 mt-1">Log a promotion or transfer for {selectedEmployee.name}</p>
                                </div>
                                <button onClick={() => setStatusModalOpen(false)} className="h-8 w-8 bg-white border border-neutral-200 rounded-full text-neutral-500 hover:bg-neutral-50 font-bold">x</button>
                            </div>
                            <div className="p-6">
                                <form id="statusForm" onSubmit={handleStatusChangeSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Event Type</label>
                                        <select 
                                            value={statusFormData.eventType} 
                                            onChange={(e) => setStatusFormData({...statusFormData, eventType: e.target.value})}
                                            className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none"
                                        >
                                            <option value="Promotion">Promotion</option>

                                            <option value="Role Change">Role Change</option>
                                            <option value="Increment">Increment</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">New Role / Designation</label>
                                        <select
                                            className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none capitalize"
                                            value={statusFormData.newRole} 
                                            onChange={(e) => setStatusFormData({...statusFormData, newRole: e.target.value})}
                                        >
                                            <option value="" disabled>Select a role...</option>
                                            {availableRoles.map((r, i) => <option key={i} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">New Department</label>
                                        <input 
                                            type="text" required 
                                            value={statusFormData.newDepartment} 
                                            onChange={(e) => setStatusFormData({...statusFormData, newDepartment: e.target.value})}
                                            className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Notes / Remarks</label>
                                        <textarea 
                                            value={statusFormData.notes} 
                                            onChange={(e) => setStatusFormData({...statusFormData, notes: e.target.value})}
                                            className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none"
                                            rows="3"
                                        />
                                    </div>
                                </form>
                            </div>
                            <div className="p-6 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-3">
                                <button onClick={() => setStatusModalOpen(false)} className="px-5 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                <button form="statusForm" type="submit" disabled={isSaving} className="px-6 py-2 text-sm font-bold text-white bg-black rounded-xl shadow-md hover:bg-neutral-800 disabled:bg-rose-300 transition">
                                    {isSaving ? 'Saving...' : 'Confirm Change'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* OFFBOARD MODAL */}
                {offboardModalOpen && (
                    <div className="fixed inset-0 z-110 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
                            <div className="p-5 border-b border-neutral-100 bg-rose-50 flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-black text-rose-900">🚪 Exit / Offboard Employee</h3>
                                    <p className="text-xs text-rose-600 mt-0.5">{offboardTarget?.name}</p>
                                </div>
                                <button onClick={() => setOffboardModalOpen(false)} className="h-8 w-8 bg-white border border-rose-200 rounded-full text-rose-500 hover:bg-rose-100 font-bold">x</button>
                            </div>
                            <form onSubmit={handleOffboardSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto scrollbar-thin">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Last Working Day *</label>
                                    <input required type="date" value={offboardFormData.exitDate}
                                        onChange={e => setOffboardFormData({...offboardFormData, exitDate: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-400 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Exit Reason *</label>
                                    <select value={offboardFormData.exitReason}
                                        onChange={e => setOffboardFormData({...offboardFormData, exitReason: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-400 outline-none">
                                        <option>Resignation</option>
                                        <option>Termination</option>
                                        <option>Retirement</option>
                                        <option>Contract End</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Exit Interview Notes</label>
                                    <textarea rows="3" value={offboardFormData.exitInterviewNotes}
                                        onChange={e => setOffboardFormData({...offboardFormData, exitInterviewNotes: e.target.value})}
                                        placeholder="Record feedback from the exit interview..."
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-400 outline-none resize-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">General Notes</label>
                                    <textarea rows="2" value={offboardFormData.exitNotes}
                                        onChange={e => setOffboardFormData({...offboardFormData, exitNotes: e.target.value})}
                                        placeholder="Handover details, asset recovery status..."
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-400 outline-none resize-none" />
                                </div>
                                <div className="pt-2 border-t border-neutral-100 flex items-center gap-3">
                                    <input type="checkbox" id="fnfCheck" checked={offboardFormData.initiateFnf} onChange={(e) => setOffboardFormData({...offboardFormData, initiateFnf: e.target.checked})} className="w-4 h-4 text-rose-600 border-gray-300 rounded focus:ring-rose-500" />
                                    <label htmlFor="fnfCheck" className="text-xs font-bold text-neutral-800">Initiate Full & Final (FnF) Settlement</label>
                                </div>
                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setOffboardModalOpen(false)} className="flex-1 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                    <button type="submit" disabled={isSaving} className="flex-1 py-2 text-sm font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 disabled:bg-rose-300 transition">
                                        {isSaving ? 'Processing...' : 'Confirm Exit'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
                
                {/* TRANSFER MODAL */}
                {transferModalOpen && selectedEmployee && (
                    <div className="fixed inset-0 z-110 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                            <div className="p-5 border-b border-neutral-100 bg-rose-50 flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-black text-rose-900">🔄 Transfer Employee</h3>
                                    <p className="text-xs text-rose-600 mt-0.5">{selectedEmployee.name} — Current Dept: {selectedEmployee.department}</p>
                                </div>
                                <button onClick={() => setTransferModalOpen(false)} className="h-8 w-8 bg-white border border-rose-200 rounded-full text-rose-500 hover:bg-rose-100 font-bold">x</button>
                            </div>
                            <form onSubmit={handleTransferSubmit} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">New Department *</label>
                                    <input required type="text" value={transferFormData.newDepartment}
                                        onChange={e => setTransferFormData({...transferFormData, newDepartment: e.target.value})}
                                        list="deptList"
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-500 outline-none" />
                                    <datalist id="deptList">
                                        {availableDepartments.map((dept, idx) => <option key={idx} value={dept} />)}
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">New Work Location</label>
                                    <select value={transferFormData.newWorkLocation}
                                        onChange={e => setTransferFormData({...transferFormData, newWorkLocation: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-500 outline-none">
                                        <option value="Office">Office</option>
                                        <option value="Remote">Remote</option>
                                        <option value="Hybrid">Hybrid</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Effective Date</label>
                                    <input type="date" value={transferFormData.effectiveDate}
                                        onChange={e => setTransferFormData({...transferFormData, effectiveDate: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Notes</label>
                                    <textarea rows="2" value={transferFormData.notes}
                                        onChange={e => setTransferFormData({...transferFormData, notes: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-rose-500 outline-none resize-none" />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button type="button" onClick={() => setTransferModalOpen(false)} className="flex-1 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                    <button type="submit" disabled={isSaving} className="flex-1 py-2 text-sm font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 disabled:bg-rose-300 transition">
                                        {isSaving ? 'Processing...' : 'Confirm Transfer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* PROMOTE MODAL */}
                {promoteModalOpen && selectedEmployee && (
                    <div className="fixed inset-0 z-110 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                            <div className="p-5 border-b border-neutral-100 bg-orange-50 flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-black text-rose-900">🏅 Promote Employee</h3>
                                    <p className="text-xs text-orange-500 mt-0.5">{selectedEmployee.name} — Current Role: {selectedEmployee.role}</p>
                                </div>
                                <button onClick={() => setPromoteModalOpen(false)} className="h-8 w-8 bg-white border border-rose-200 rounded-full text-rose-500 hover:bg-orange-100 font-bold">x</button>
                            </div>
                            <form onSubmit={handlePromoteSubmit} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">New Role / Title *</label>
                                    <select required value={promoteFormData.newRole}
                                        onChange={e => setPromoteFormData({...promoteFormData, newRole: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 focus:ring-2 focus:ring-orange-500 outline-none capitalize">
                                        <option value="" disabled>Select a new role...</option>
                                        {availableRoles.map((r, i) => <option key={i} value={r}>{r}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">New Annual Salary (Rs.)</label>
                                    <input type="number" value={promoteFormData.newSalary}
                                        onChange={e => setPromoteFormData({...promoteFormData, newSalary: e.target.value})}
                                        placeholder="Optional — leave blank to keep current"
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">New Gratuity Percentage (%)</label>
                                    <input type="number" step="0.1" min="0" value={promoteFormData.newGratuityPercentage}
                                        onChange={e => setPromoteFormData({...promoteFormData, newGratuityPercentage: e.target.value})}
                                        placeholder="Optional — e.g. 10 (Leave blank for default 15/26 rule)"
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Effective Date</label>
                                    <input type="date" value={promoteFormData.effectiveDate}
                                        onChange={e => setPromoteFormData({...promoteFormData, effectiveDate: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Notes</label>
                                    <textarea rows="2" value={promoteFormData.notes}
                                        onChange={e => setPromoteFormData({...promoteFormData, notes: e.target.value})}
                                        className="w-full text-sm px-3 py-2 rounded-lg border border-neutral-200 outline-none resize-none" />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button type="button" onClick={() => setPromoteModalOpen(false)} className="flex-1 py-2 text-sm font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                    <button type="submit" disabled={isSaving} className="flex-1 py-2 text-sm font-bold text-white bg-black rounded-xl hover:bg-neutral-800 disabled:bg-rose-300 transition">
                                        {isSaving ? 'Processing...' : 'Confirm Promotion'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Bank OTP Verification Modal */}
                {bankOtpModalOpen && (
                    <div className="fixed inset-0 z-110 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="p-6 border-b border-amber-100 flex justify-between items-center bg-amber-50/50">
                                <div>
                                    <h3 className="text-lg font-black text-amber-900">Security Verification</h3>
                                    <p className="text-[10px] font-bold text-amber-600 mt-1 uppercase tracking-widest">Action Requires OTP</p>
                                </div>
                                <button onClick={() => { setBankOtpModalOpen(false); setIsSaving(false); }} className="h-8 w-8 bg-white border border-amber-200 rounded-full text-amber-500 hover:bg-amber-100 font-bold">x</button>
                            </div>
                            <div className="p-6 bg-white space-y-4">
                                <p className="text-xs font-semibold text-neutral-600">You are attempting to change an existing Salary Account. An OTP has been sent to the employee's registered mobile number.</p>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-2">Enter 4-Digit OTP</label>
                                    <input type="text" maxLength="4" placeholder="••••" value={bankOtpCode} onChange={(e) => setBankOtpCode(e.target.value.replace(/\D/g, ''))} className="w-full text-center text-lg tracking-widest px-4 py-3 rounded-xl border border-neutral-200 focus:border-amber-400 focus:ring-2 focus:ring-amber-400 outline-none font-mono font-black" />
                                </div>
                            </div>
                            <div className="p-6 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-3">
                                <button onClick={() => { setBankOtpModalOpen(false); setIsSaving(false); }} className="px-5 py-2 text-xs font-bold text-neutral-600 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-50 transition">Cancel</button>
                                <button onClick={handleVerifyBankOtp} disabled={bankOtpCode.length !== 4} className="px-6 py-2 text-xs font-bold text-white bg-amber-600 rounded-xl shadow-md hover:bg-amber-700 disabled:bg-amber-300 transition">Verify & Save</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
