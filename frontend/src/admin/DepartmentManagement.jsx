import { useEffect, useMemo, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function DepartmentManagement() {
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [form, setForm] = useState({
        name: '',
        code: '',
        capacity: 0,
        head: ''
    });

    const token = localStorage.getItem('authToken');

    useEffect(() => {
        fetchDepartments();
        fetchEmployees();
    }, []);

    async function fetchDepartments() {
        try {
            const res = await fetch('/api/departments', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (!res.ok) throw new Error('Failed to fetch department records.');
            const data = await res.json();
            setDepartments(data);
            if (data.length && !selectedDepartment) {
                setSelectedDepartment(data[0]);
                setFormFromDepartment(data[0]);
            }
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Unable to load departments');
        }
    };

    async function fetchEmployees() {
        try {
            const res = await fetch('/api/employees', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (!res.ok) throw new Error('Failed to fetch employee list.');
            const data = await res.json();
            setEmployees(data);
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Unable to load employees');
        }
    };

    const setFormFromDepartment = (department) => {
        setForm({
            name: department.name || '',
            code: department.code || '',
            capacity: department.capacity || 0,
            head: department.head?._id || ''
        });
    };

    const handleSelectDepartment = (department) => {
        setSelectedDepartment(department);
        setFormFromDepartment(department);
    };

    const resetForm = () => {
        setSelectedDepartment(null);
        setForm({ name: '', code: '', capacity: 0, head: '' });
    };

    const generateCode = (name) => {
        if (!name) return '';
        const words = name.trim().split(/\s+/);
        if (words.length === 1) return words[0].substring(0, 3).toUpperCase();
        return words.map(w => w[0]).join('').toUpperCase().substring(0, 4);
    };

    const handleInputChange = (field, value) => {
        setForm((prev) => {
            const nextForm = { ...prev, [field]: value };
            if (field === 'name' && !selectedDepartment) {
                nextForm.code = generateCode(value);
            }
            return nextForm;
        });
    };

    async function saveDepartment(event) {
        event.preventDefault();
        if (!form.name.trim() || !form.code.trim()) {
            toast.error('Department Name and Code are required.');
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                name: form.name.trim(),
                code: form.code.trim(),
                capacity: Number(form.capacity),
                head: form.head || null
            };
            if (selectedDepartment?._id) payload.id = selectedDepartment._id;

            const res = await fetch('/api/departments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Unable to save department.');

            const updated = departments.filter((dept) => dept._id !== data._id);
            setDepartments([data, ...updated]);
            setSelectedDepartment(data);
            toast.success(`Department ${selectedDepartment ? 'updated' : 'created'} successfully.`);
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Failed to save department.');
        } finally {
            setIsLoading(false);
        }
    };

    async function deleteDepartment(department) {
        if (!confirm(`Delete department "${department.name}"? This cannot be undone.`)) return;
        try {
            const payload = department._id ? { id: department._id } : { name: department.name };
            const res = await fetch('/api/departments', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || 'Unable to remove department.');
            }

            setDepartments((prev) => prev.filter((dept) => dept._id !== department._id));
            if (selectedDepartment?._id === department._id) resetForm();
            toast.success(`Department "${department.name}" deleted.`);
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Failed to delete department.');
        }
    };

    const filteredDepartments = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return departments.filter((department) =>
            department.name.toLowerCase().includes(term) ||
            department.code.toLowerCase().includes(term)
        );
    }, [departments, searchTerm]);

    const selectedDepartmentEmployees = useMemo(() => {
        if (!selectedDepartment) return [];
        return employees.filter((employee) => employee.department === selectedDepartment.name);
    }, [employees, selectedDepartment]);

    const stats = useMemo(() => ({
        totalDepartments: departments.length,
        totalEmployees: employees.length,
        averageTeamSize: departments.length ? Math.round(employees.length / departments.length) : 0,
        unassignedHeads: departments.filter((dept) => !dept.head).length
    }), [departments, employees]);

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 md:px-8 md:py-3 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-4xl font-black uppercase tracking-widest text-orange-500 mb-3">
                                Department
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm min-w-32">
                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Total Teams</p>
                                <p className="mt-2 text-3xl font-black text-black">{stats.totalDepartments}</p>
                            </div>
                            <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm min-w-32">
                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Open Leadership</p>
                                <p className="mt-2 text-3xl font-black text-black">{stats.unassignedHeads}</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-[1.35fr,0.85fr]">
                        <section className="space-y-6">
                            <div className="rounded-4xl border border-neutral-200 bg-white p-6 shadow-lg shadow-black/5">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <div>
                                        <h2 className="text-2xl font-black tracking-tight text-black">Department roster</h2>
                                        <p className="mt-2 text-sm text-neutral-500">Search and select departments to update head assignments and staffing details.</p>
                                    </div>
                                    <div className="min-w-60">
                                        <input
                                            type="search"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            placeholder="Search by name or code"
                                            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        />
                                    </div>
                                </div>

                                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {filteredDepartments.map((department) => {
                                        const employeeCount = employees.filter((employee) => employee.department === department.name).length;
                                        return (
                                            <div key={department._id} className="group overflow-hidden rounded-[24px] border border-neutral-200 bg-white p-5 text-black shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-500 hover:shadow-lg">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <p className="text-[10px] font-black uppercase tracking-widest text-orange-500">{department.code}</p>
                                                        <h3 className="mt-2 text-lg font-black tracking-tight">{department.name}</h3>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectDepartment(department)}
                                                        className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-black transition duration-200 hover:border-orange-500 hover:bg-orange-50"
                                                    >
                                                        Select
                                                    </button>
                                                </div>
                                                <div className="mt-5 grid gap-3 text-sm text-neutral-600 sm:grid-cols-2">
                                                    <div className="rounded-2xl bg-neutral-50 p-3">
                                                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Team size</p>
                                                        <p className="mt-2 text-lg font-black text-black">{employeeCount} / {department.capacity || 0}</p>
                                                    </div>
                                                    <div className="rounded-2xl bg-neutral-50 p-3">
                                                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Head</p>
                                                        <p className="mt-2 text-sm font-bold text-black truncate">{department.head ? department.head.name : 'Unassigned'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {filteredDepartments.length === 0 && (
                                        <div className="rounded-[28px] border border-dashed border-neutral-300 bg-neutral-50 p-10 text-center text-sm text-neutral-500">
                                            No departments match your search.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section className="space-y-6">
                            <div className="rounded-4xl border border-neutral-200 bg-white p-6 shadow-lg shadow-black/5">
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-widest text-orange-500">{selectedDepartment ? 'Edit Department' : 'New Department'}</p>
                                        <h2 className="mt-2 text-2xl font-black text-black">{selectedDepartment ? selectedDepartment.name : 'Department details'}</h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm font-semibold uppercase tracking-widest text-black transition duration-200 hover:border-orange-500 hover:bg-orange-50"
                                    >
                                        Reset
                                    </button>
                                </div>

                                <form onSubmit={saveDepartment} className="mt-6 space-y-5">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <label className="space-y-2 text-[11px] font-black uppercase tracking-widest text-neutral-500">
                                            Department Name
                                            <input
                                                type="text"
                                                value={form.name}
                                                onChange={(e) => handleInputChange('name', e.target.value)}
                                                required
                                                className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                            />
                                        </label>
                                        <label className="space-y-2 text-[11px] font-black uppercase tracking-widest text-neutral-500">
                                            Department Code (Auto-generated)
                                            <input
                                                type="text"
                                                value={form.code}
                                                disabled
                                                placeholder="Auto-generated"
                                                className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-neutral-500 outline-none cursor-not-allowed"
                                            />
                                        </label>
                                    </div>
                                    <label className="block space-y-2 text-[11px] font-black uppercase tracking-widest text-neutral-500">
                                        Maximum Staff Capacity
                                        <input
                                            type="number"
                                            min="1"
                                            value={form.capacity || ''}
                                            onChange={(e) => handleInputChange('capacity', e.target.value)}
                                            required
                                            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        />
                                    </label>

                                    <div className="space-y-2 text-[11px] font-black uppercase tracking-widest text-neutral-500">
                                        <label>Department Head</label>
                                        <select
                                            value={form.head}
                                            onChange={(e) => handleInputChange('head', e.target.value)}
                                            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold text-black outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                        >
                                            <option value="">— No head assigned —</option>
                                            {employees.map((employee) => (
                                                <option key={employee._id} value={employee._id}>
                                                    {employee.name} ({employee.empId})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="flex gap-4 pt-2">
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="flex-1 rounded-2xl bg-black px-4 py-3 text-sm font-bold text-white transition hover:bg-neutral-800 disabled:opacity-60"
                                        >
                                            {isLoading ? 'Saving...' : selectedDepartment ? 'Update Department' : 'Create Department'}
                                        </button>
                                        {selectedDepartment && (
                                            <button
                                                type="button"
                                                onClick={() => deleteDepartment(selectedDepartment)}
                                                className="flex-1 rounded-2xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
                                            >
                                                Remove Department
                                            </button>
                                        )}
                                    </div>
                                </form>
                            </div>

                            <div className="rounded-4xl border border-neutral-200 bg-white p-6 shadow-lg shadow-black/5">
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-black uppercase tracking-widest text-orange-500">Department snapshot</p>
                                            <h2 className="text-2xl font-black text-black">{selectedDepartment ? selectedDepartment.name : 'Select a department'}</h2>
                                        </div>
                                        <span className="rounded-full bg-neutral-50 px-3 py-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                                            {selectedDepartment ? selectedDepartment.code : 'No selection'}
                                        </span>
                                    </div>

                                    {selectedDepartment ? (
                                        <div className="space-y-4">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="rounded-3xl bg-neutral-50 p-4 border border-neutral-100">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Head count</p>
                                                    <p className="mt-3 text-3xl font-black text-black">{selectedDepartmentEmployees.length}</p>
                                                </div>
                                                <div className="rounded-3xl bg-neutral-50 p-4 border border-neutral-100">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Capacity</p>
                                                    <p className="mt-3 text-xl font-black text-black truncate">{selectedDepartmentEmployees.length} / {selectedDepartment.capacity || 0}</p>
                                                </div>
                                            </div>

                                            <div className="rounded-3xl bg-neutral-50 p-4 border border-neutral-100">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Assigned leader</p>
                                                <p className="mt-3 text-xl font-black text-black truncate">{selectedDepartment.head ? selectedDepartment.head.name : 'Unassigned'}</p>
                                            </div>

                                            <div className="rounded-3xl bg-neutral-50 p-4">
                                                <div className="flex items-center justify-between">
                                                    <p className="text-xs uppercase tracking-widest text-neutral-500">Active employees</p>
                                                    <span className="text-xs text-neutral-500">{selectedDepartmentEmployees.length} total</span>
                                                </div>
                                                <div className="mt-4 space-y-3">
                                                    {selectedDepartmentEmployees.slice(0, 5).map((employee) => (
                                                        <div key={employee._id} className="rounded-3xl bg-white p-4 border border-neutral-200 shadow-sm">
                                                            <p className="font-semibold text-black">{employee.name}</p>
                                                            <p className="text-sm text-neutral-500">{employee.role || 'Employee'} • {employee.empId}</p>
                                                        </div>
                                                    ))}
                                                    {selectedDepartmentEmployees.length === 0 && (
                                                        <p className="text-sm text-neutral-500">No employees are assigned to this department yet.</p>
                                                    )}
                                                    {selectedDepartmentEmployees.length > 5 && (
                                                        <p className="text-xs uppercase tracking-widest text-neutral-400">Showing first 5 of {selectedDepartmentEmployees.length}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center text-sm text-neutral-500">
                                            Select a department from the list to inspect headcount, leadership, and the staff roster.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </main>
        </div>
    );
}