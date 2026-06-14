import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import AdminSidebar from '../components/AdminSidebar';

const Card = ({ children, className = '' }) => (
    <div className={`rounded-2xl border border-neutral-200/60 bg-white p-6 shadow-sm ${className}`}>
        {children}
    </div>
);

export default function EmployeesArchive() {
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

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
            toast.error('Unable to load archived employees.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchEmployees();
    }, []);

    const archivedEmployees = employees.filter((emp) => emp.status === 'Offboarded');

    async function handleUnarchive(empId) {
        if (!window.confirm('Undo offboarding and restore this employee to active status?')) return;

        try {
            const res = await fetch(`${API_URL}/${empId}`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ status: 'Active' }),
            });

            if (!res.ok) throw new Error('Failed to undo offboarding');
            toast.success('Employee restored successfully');
            fetchEmployees();
        } catch (err) {
            toast.error(err.message);
        }
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer />
            <AdminSidebar activeModule="employees" />
            <main className="flex-1 p-4 md:p-8 overflow-y-auto md:ml-64">
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <p className="text-xs font-black text-rose-600 uppercase tracking-widest">Offboarded Records</p>
                            <h1 className="mt-3 text-4xl font-black tracking-tight text-black">Employee Offboard</h1>
                            <p className="mt-2 max-w-2xl text-sm text-neutral-500">Review offboarded employees and restore them back to active status if needed.</p>
                        </div>
                        <Link
                            to="/admin/Employees"
                            className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-200 transition hover:bg-slate-800"
                        >
                            Back to Directory
                        </Link>
                    </div>

                    <Card>
                        
                        {isLoading ? (
                            <div className="py-20 text-center text-xs font-bold uppercase tracking-widest text-neutral-400">Loading offboarded records...</div>
                        ) : archivedEmployees.length === 0 ? (
                            <div className="py-16 text-center text-sm text-neutral-500">No offboarded employees found.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-neutral-50 border-b border-neutral-200">
                                        <tr>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Employee</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Department</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">Status</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-neutral-400 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {archivedEmployees.map((emp) => (
                                            <tr key={emp._id} className="hover:bg-neutral-50 transition">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-9 w-9 rounded-full bg-rose-100 flex items-center justify-center font-bold text-rose-600 text-xs">
                                                            {emp.name?.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-black">{emp.name}</p>
                                                            <p className="text-[10px] font-mono text-neutral-400">{emp.empId}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="font-semibold text-black">{emp.department || 'N/A'}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-rose-50 text-rose-700 border border-rose-200">
                                                        {emp.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUnarchive(emp._id)}
                                                        className="rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                                                    >
                                                        Undo Offboard
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </div>
            </main>
        </div>
    );
}
