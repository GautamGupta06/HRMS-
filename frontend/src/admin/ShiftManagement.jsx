import { useState, useEffect } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

const defaultShiftForm = { name: '', startTime: '09:00', endTime: '18:00', totalHours: 8, rotationCycle: 'None', gracePeriodMinutes: 10, nightShiftAllowancePercent: 0 };

export default function ShiftManagement() {
    const [activeTab, setActiveTab] = useState('list');
    const [shifts, setShifts] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
    const [shiftForm, setShiftForm] = useState(defaultShiftForm);
    const [isEditing, setIsEditing] = useState(false);

    // Assign tab state
    const [selectedShiftId, setSelectedShiftId] = useState('');
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
    const [isAssigning, setIsAssigning] = useState(false);

    const authHeaders = () => ({
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json'
    });

    async function fetchShifts() {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_BASE}/shifts`, { headers: authHeaders() });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch shifts.');
            setShifts(data);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function fetchEmployees() {
        try {
            const res = await fetch(`${API_BASE}/employees`, { headers: authHeaders() });
            const data = await res.json();
            if (res.ok) setEmployees(data.filter(e => e.status !== 'Archived'));
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchShifts();
        fetchEmployees();
    }, []);

    const handleOpenCreate = () => {
        setShiftForm(defaultShiftForm);
        setIsEditing(false);
        setIsShiftModalOpen(true);
    };

    const handleOpenEdit = (shift) => {
        setShiftForm({ ...shift });
        setIsEditing(true);
        setIsShiftModalOpen(true);
    };

    async function handleDeleteShift(id, name) {
        if (!window.confirm(`Delete shift "${name}"? This will unassign all employees from this shift.`)) return;
        try {
            const res = await fetch(`${API_BASE}/shifts/${id}`, { method: 'DELETE', headers: authHeaders() });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to delete shift.');
            toast.success('Shift deleted.');
            fetchShifts();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleSaveShift(e) {
        e.preventDefault();
        try {
            const method = isEditing ? 'PUT' : 'POST';
            const url = isEditing ? `${API_BASE}/shifts/${shiftForm._id}` : `${API_BASE}/shifts`;
            const res = await fetch(url, {
                method,
                headers: authHeaders(),
                body: JSON.stringify(shiftForm)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to save shift.');
            toast.success(isEditing ? 'Shift updated!' : 'Shift created!');
            setIsShiftModalOpen(false);
            fetchShifts();
        } catch (err) {
            toast.error(err.message);
        }
    };

    const toggleEmployee = (id) => {
        setSelectedEmployeeIds(prev =>
            prev.includes(id) ? prev.filter(eid => eid !== id) : [...prev, id]
        );
    };

    async function handleAssignShift() {
        if (!selectedShiftId) return toast.error('Please select a shift.');
        if (selectedEmployeeIds.length === 0) return toast.error('Please select at least one employee.');
        setIsAssigning(true);
        try {
            const res = await fetch(`${API_BASE}/shifts/${selectedShiftId}/assign`, {
                method: 'PUT',
                headers: authHeaders(),
                body: JSON.stringify({ employeeIds: selectedEmployeeIds })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to assign shift.');
            toast.success(data.message || 'Shift assigned successfully!');
            setSelectedEmployeeIds([]);
            fetchShifts();
            fetchEmployees();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsAssigning(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-[#f8fafc] font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            <AdminSidebar activeModule="attendance" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-100 pb-6">
                    <div>
                        <p className="text-xs font-black text-orange-500 uppercase tracking-widest">HR Operations</p>
                        <h1 className="text-3xl font-black text-black tracking-tight mt-1">Shift Management</h1>
                        <p className="text-sm text-neutral-500 mt-1">Create, configure, and assign employee work shifts.</p>
                    </div>
                    <div className="flex bg-neutral-50 p-1 rounded-xl">
                        {['list', 'assign'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${activeTab === tab ? 'bg-white shadow text-orange-600' : 'text-neutral-500 hover:text-black'}`}
                            >
                                {tab === 'list' ? 'Shifts List' : 'Assign Shifts'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* SHIFTS LIST TAB */}
                {activeTab === 'list' && (
                    <div className="space-y-6">
                        <div className="flex justify-end">
                            <button onClick={handleOpenCreate} className="bg-black text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest shadow hover:bg-neutral-800 transition">
                                + Create Shift
                            </button>
                        </div>

                        {isLoading ? (
                            <div className="py-20 text-center text-rose-500 font-bold text-sm animate-pulse">Loading shifts...</div>
                        ) : shifts.length === 0 ? (
                            <div className="py-20 text-center border-2 border-dashed border-neutral-200 rounded-3xl text-neutral-400 font-semibold text-sm">
                                No shifts configured yet. Create your first shift.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                {shifts.map(shift => (
                                    <div key={shift._id} className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow group">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-lg font-black text-black">{shift.name}</h3>
                                                <p className="text-xs text-orange-500 font-mono font-bold mt-1">
                                                    {shift.startTime} — {shift.endTime} · {shift.totalHours}h
                                                </p>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${shift.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-50 text-neutral-500'}`}>
                                                {shift.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-2 mb-4">
                                            <span className="bg-orange-50 text-orange-600 border border-rose-100 text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-widest">
                                                {shift.rotationCycle || 'No Rotation'}
                                            </span>
                                            <span className="bg-neutral-50 text-neutral-600 border border-neutral-100 text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-widest">
                                                Grace: {shift.gracePeriodMinutes}m
                                            </span>
                                            {shift.nightShiftAllowancePercent > 0 && (
                                                <span className="bg-amber-50 text-amber-700 border border-amber-100 text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-widest">
                                                    {shift.nightShiftAllowancePercent}% Night
                                                </span>
                                            )}
                                        </div>

                                        <div className="text-xs text-neutral-500 mb-4">
                                            <span className="font-bold text-black">{shift.assignedEmployees?.length || 0}</span> employee(s) assigned
                                        </div>

                                        <div className="flex gap-2 pt-3 border-t border-neutral-100">
                                            <button onClick={() => handleOpenEdit(shift)} className="flex-1 py-1.5 text-[10px] font-black text-orange-500 bg-orange-50 rounded-lg border border-rose-100 uppercase hover:bg-orange-100 transition">
                                                Edit
                                            </button>
                                            <button onClick={() => handleDeleteShift(shift._id, shift.name)} className="flex-1 py-1.5 text-[10px] font-black text-rose-600 bg-rose-50 rounded-lg border border-rose-100 uppercase hover:bg-rose-100 transition">
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ASSIGN SHIFTS TAB */}
                {activeTab === 'assign' && (
                    <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8">
                        {/* Left: Shift picker */}
                        <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm space-y-5">
                            <div>
                                <h2 className="text-lg font-black text-black">Select Shift</h2>
                                <p className="text-xs text-neutral-500 mt-1">Choose which shift to assign to employees.</p>
                            </div>
                            <div className="space-y-3">
                                {shifts.map(shift => (
                                    <label key={shift._id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${selectedShiftId === shift._id ? 'border-rose-400 bg-orange-50' : 'border-neutral-200 hover:border-rose-200'}`}>
                                        <input
                                            type="radio"
                                            name="shift"
                                            value={shift._id}
                                            checked={selectedShiftId === shift._id}
                                            onChange={() => setSelectedShiftId(shift._id)}
                                            className="accent-rose-600"
                                        />
                                        <div>
                                            <p className="font-black text-black text-sm">{shift.name}</p>
                                            <p className="text-[10px] text-orange-500 font-mono">{shift.startTime} – {shift.endTime}</p>
                                        </div>
                                    </label>
                                ))}
                                {shifts.length === 0 && <p className="text-sm text-neutral-400">No shifts available. Create one first.</p>}
                            </div>
                            <button
                                onClick={handleAssignShift}
                                disabled={isAssigning}
                                className="w-full py-2.5 bg-black text-white text-xs font-bold rounded-xl shadow hover:bg-neutral-800 uppercase tracking-widest disabled:opacity-50 transition"
                            >
                                {isAssigning ? 'Assigning...' : `Assign to ${selectedEmployeeIds.length} Employee(s)`}
                            </button>
                        </div>

                        {/* Right: Employee list */}
                        <div className="bg-white border border-neutral-200 rounded-3xl shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-neutral-100">
                                <h2 className="text-lg font-black text-black">Select Employees</h2>
                                <p className="text-xs text-neutral-500 mt-1">Click to select employees to assign to the chosen shift.</p>
                                <div className="mt-3 flex gap-2">
                                    <button onClick={() => setSelectedEmployeeIds(employees.map(e => e._id))} className="px-3 py-1 text-[10px] font-black bg-orange-50 text-orange-600 rounded-lg border border-rose-100 uppercase hover:bg-orange-100">Select All</button>
                                    <button onClick={() => setSelectedEmployeeIds([])} className="px-3 py-1 text-[10px] font-black bg-neutral-50 text-neutral-600 rounded-lg border border-neutral-200 uppercase hover:bg-gray-200">Clear</button>
                                    <span className="ml-auto text-xs font-bold text-neutral-500">{selectedEmployeeIds.length} selected</span>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-black tracking-wider text-neutral-500">
                                        <tr>
                                            <th className="p-4 w-10"></th>
                                            <th className="p-4">Employee</th>
                                            <th className="p-4">Department</th>
                                            <th className="p-4">Current Shift</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {employees.map(emp => {
                                            const empShift = shifts.find(s => s._id === emp.shift?._id || s._id === emp.shift);
                                            const isSelected = selectedEmployeeIds.includes(emp._id);
                                            return (
                                                <tr
                                                    key={emp._id}
                                                    onClick={() => toggleEmployee(emp._id)}
                                                    className={`cursor-pointer transition ${isSelected ? 'bg-orange-50' : 'hover:bg-neutral-50'}`}
                                                >
                                                    <td className="p-4">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleEmployee(emp._id)}
                                                            className="accent-rose-600 w-4 h-4"
                                                            onClick={e => e.stopPropagation()}
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <p className="font-bold text-black">{emp.name}</p>
                                                        <p className="text-[10px] text-neutral-500 font-mono">{emp.empId}</p>
                                                    </td>
                                                    <td className="p-4 text-sm text-neutral-600">{emp.department}</td>
                                                    <td className="p-4">
                                                        {empShift ? (
                                                            <span className="bg-orange-100 text-orange-600 text-[9px] px-2 py-0.5 rounded font-black uppercase">{empShift.name}</span>
                                                        ) : (
                                                            <span className="text-xs text-neutral-400">None</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {employees.length === 0 && (
                                            <tr><td colSpan="4" className="py-12 text-center text-sm text-neutral-400">No active employees found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* SHIFT MODAL */}
                {isShiftModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl">
                            <div className="flex justify-between items-center mb-5">
                                <h3 className="text-xl font-black">{isEditing ? 'Edit Shift' : 'Create New Shift'}</h3>
                                <button onClick={() => setIsShiftModalOpen(false)} className="h-8 w-8 bg-neutral-50 rounded-full text-neutral-500 hover:bg-gray-200 font-bold">✖</button>
                            </div>
                            <form onSubmit={handleSaveShift} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Shift Name *</label>
                                    <input required type="text" value={shiftForm.name || ''} onChange={e => setShiftForm({ ...shiftForm, name: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" placeholder="e.g., Morning Shift" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Start Time *</label>
                                        <input required type="time" value={shiftForm.startTime || '09:00'} onChange={e => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">End Time *</label>
                                        <input required type="time" value={shiftForm.endTime || '18:00'} onChange={e => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Total Hours</label>
                                        <input type="number" min="1" max="24" value={shiftForm.totalHours || 8} onChange={e => setShiftForm({ ...shiftForm, totalHours: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Grace Period (mins)</label>
                                        <input type="number" min="0" max="60" value={shiftForm.gracePeriodMinutes ?? 10} onChange={e => setShiftForm({ ...shiftForm, gracePeriodMinutes: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Rotation Cycle</label>
                                        <select value={shiftForm.rotationCycle || 'None'} onChange={e => setShiftForm({ ...shiftForm, rotationCycle: e.target.value })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500 bg-white">
                                            <option value="None">None</option>
                                            <option value="Weekly">Weekly</option>
                                            <option value="Bi-Weekly">Bi-Weekly</option>
                                            <option value="Monthly">Monthly</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Night Allowance %</label>
                                        <input type="number" min="0" max="100" value={shiftForm.nightShiftAllowancePercent || 0} onChange={e => setShiftForm({ ...shiftForm, nightShiftAllowancePercent: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-3 pt-4 border-t border-neutral-100">
                                    <button type="button" onClick={() => setIsShiftModalOpen(false)} className="px-5 py-2 text-sm font-bold text-neutral-600 bg-neutral-50 rounded-xl hover:bg-gray-200">Cancel</button>
                                    <button type="submit" className="px-6 py-2 text-sm font-bold text-white bg-black rounded-xl shadow hover:bg-neutral-800">
                                        {isEditing ? 'Update Shift' : 'Create Shift'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
