import { useState, useEffect, useMemo, useCallback } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = '/api/attendance';

export default function AttendanceManagement() {
    const [attendanceData, setAttendanceData] = useState([]);
    const [advancedReports, setAdvancedReports] = useState([]);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [shifts, setShifts] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [isLoading, setIsLoading] = useState(true);
    const [range, setRange] = useState({ startDate: '', endDate: '' });
    const [employeeId, setEmployeeId] = useState('');
    const [settings, setSettings] = useState(null);
    const [isApiModalOpen, setIsApiModalOpen] = useState(false);
    
    // Tabs
    const [activeTab, setActiveTab] = useState('ledger'); // 'ledger', 'advanced', 'config', 'regularization'
    const [reportType, setReportType] = useState('late'); // 'late', 'early', 'overtime'

    // Regularization state
    const [regularizations, setRegularizations] = useState([]);
    const [isRegLoading, setIsRegLoading] = useState(false);

    // Config Modals
    const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
    const [shiftForm, setShiftForm] = useState({});
    
    const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
    const [holidayForm, setHolidayForm] = useState({});

    const authHeaders = useCallback(() => ({
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json'
    }), []);

    const fetchAttendance = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_BASE}/daily-log`, {
                method: 'GET',
                headers: authHeaders()
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to load attendance registry.');
            setAttendanceData(payload);
        } catch (error) {
            toast.error(`Unable to load attendance data: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [authHeaders]);

    const fetchAdvancedReport = useCallback(async () => {
        setIsLoading(true);
        try {
            const queryString = new URLSearchParams();
            if (range.startDate) queryString.append('startDate', range.startDate);
            if (range.endDate) queryString.append('endDate', range.endDate);
            queryString.append('type', reportType);

            const res = await fetch(`${API_BASE}/reports/advanced?${queryString.toString()}`, {
                method: 'GET',
                headers: authHeaders()
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to fetch advanced report.');
            setAdvancedReports(payload);
        } catch (error) {
            toast.error(`Unable to load advanced reports: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [range.startDate, range.endDate, reportType, authHeaders]);

    const fetchShifts = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/shifts`, {
                method: 'GET',
                headers: authHeaders()
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to load shifts.');
            setShifts(payload);
        } catch (error) {
            toast.error(`Unable to load shifts: ${error.message}`);
        }
    }, [authHeaders]);

    const fetchHolidays = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/holidays`, {
                method: 'GET',
                headers: authHeaders()
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to load holidays.');
            setHolidays(payload);
        } catch (error) {
            toast.error(`Unable to load holidays: ${error.message}`);
        }
    }, [authHeaders]);

    const fetchSettings = useCallback(async () => {
        try {
            const res = await fetch('/api/company-settings', {
                headers: authHeaders()
            });
            if (res.ok) {
                setSettings(await res.json());
            }
        } catch (error) {
            console.error(error);
        }
    }, [authHeaders]);

    const searchAttendance = useCallback(async () => {
        setIsLoading(true);
        try {
            const queryString = new URLSearchParams();
            if (employeeId) queryString.append('employeeId', employeeId);
            if (range.startDate) queryString.append('startDate', range.startDate);
            if (range.endDate) queryString.append('endDate', range.endDate);

            const res = await fetch(`${API_BASE}/report?${queryString.toString()}`, {
                method: 'GET',
                headers: authHeaders()
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to fetch report.');
            setAttendanceData(payload);
        } catch (error) {
            toast.error(`Unable to search attendance: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [employeeId, range.startDate, range.endDate, authHeaders]);

    const fetchRegularizations = useCallback(async () => {
        setIsRegLoading(true);
        try {
            const res = await fetch(`${API_BASE}/regularization`, { headers: authHeaders() });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Failed to fetch regularization requests.');
            setRegularizations(payload);
        } catch (error) {
            toast.error(`Regularization fetch error: ${error.message}`);
        } finally {
            setIsRegLoading(false);
        }
    }, [authHeaders]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchAttendance();
            void fetchShifts();
            void fetchHolidays();
            void fetchRegularizations();
            void fetchSettings();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchAttendance, fetchShifts, fetchHolidays, fetchRegularizations, fetchSettings]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (activeTab === 'advanced') {
                void fetchAdvancedReport();
            }
            if (activeTab === 'regularization') {
                void fetchRegularizations();
            }
        }, 0);
        return () => window.clearTimeout(timer);
    }, [activeTab, fetchAdvancedReport, fetchRegularizations]);

    async function handleRegularizationAction(id, status) {
        try {
            const res = await fetch(`${API_BASE}/regularization/${id}`, {
                method: 'PUT',
                headers: authHeaders(),
                body: JSON.stringify({ status })
            });
            const payload = await res.json();
            if (!res.ok) throw new Error(payload.message || 'Action failed.');
            toast.success(`Request ${status} successfully.`);
            fetchRegularizations();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleSaveShift(e) {
        e.preventDefault();
        try {
            const method = shiftForm._id ? 'PATCH' : 'POST';
            const url = shiftForm._id ? `${API_BASE}/shifts/${shiftForm._id}` : `${API_BASE}/shifts`;
            const res = await fetch(url, {
                method,
                headers: authHeaders(),
                body: JSON.stringify(shiftForm)
            });
            if (!res.ok) throw new Error('Failed to save shift');
            toast.success('Shift saved successfully');
            setIsShiftModalOpen(false);
            fetchShifts();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleSaveHoliday(e) {
        e.preventDefault();
        try {
            if (holidayForm.isMasterData) {
                const token = localStorage.getItem('authToken');
                const payload = {
                    category: 'Holiday',
                    name: holidayForm.name,
                    holidayDate: holidayForm.date,
                    code: holidayForm.state || 'All',
                    description: holidayForm.description || ''
                };
                
                let saveRes = await fetch(`/api/master-data/${holidayForm._id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(payload)
                });
                
                if (saveRes.status === 403) {
                    const createRes = await fetch('/api/master-data', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify({
                            ...payload,
                            isActive: true
                        })
                    });
                    if (!createRes.ok) {
                        const errData = await createRes.json();
                        throw new Error(errData.message || 'Failed to create local holiday template');
                    }
                    toast.success('Global template overridden locally.');
                } else if (!saveRes.ok) {
                    const errData = await saveRes.json();
                    throw new Error(errData.message || 'Failed to update holiday template');
                } else {
                    toast.success('Holiday template updated successfully.');
                }
            } else {
                const method = holidayForm._id ? 'PATCH' : 'POST';
                const url = holidayForm._id ? `${API_BASE}/holidays/${holidayForm._id}` : `${API_BASE}/holidays`;
                const res = await fetch(url, {
                    method,
                    headers: authHeaders(),
                    body: JSON.stringify(holidayForm)
                });
                if (!res.ok) throw new Error('Failed to save holiday');
                toast.success('Holiday saved successfully');
            }
            setIsHolidayModalOpen(false);
            fetchHolidays();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleDeleteHoliday(holiday) {
        if (!window.confirm(`Are you sure you want to delete/remove "${holiday.name}"?`)) return;
        try {
            if (holiday.isMasterData) {
                const token = localStorage.getItem('authToken');
                let deleteRes = await fetch(`/api/master-data/${holiday._id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (deleteRes.status === 403) {
                    const overrideRes = await fetch('/api/master-data', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify({
                            category: 'Holiday',
                            name: holiday.name,
                            isActive: false
                        })
                    });
                    if (!overrideRes.ok) {
                        const errData = await overrideRes.json();
                        throw new Error(errData.message || 'Failed to remove global holiday template');
                    }
                    toast.success('Global holiday template removed locally.');
                } else if (!deleteRes.ok) {
                    const errData = await deleteRes.json();
                    throw new Error(errData.message || 'Failed to delete holiday');
                } else {
                    toast.success('Holiday template deleted successfully.');
                }
            } else {
                const res = await fetch(`${API_BASE}/holidays/${holiday._id}`, {
                    method: 'DELETE',
                    headers: authHeaders()
                });
                if (!res.ok) throw new Error('Failed to delete holiday');
                toast.success('Holiday deleted successfully');
            }
            fetchHolidays();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleSaveSettings(updatedSettings) {
        try {
            const res = await fetch('/api/company-settings', {
                method: 'PUT',
                headers: authHeaders(),
                body: JSON.stringify(updatedSettings)
            });
            if (!res.ok) throw new Error('Failed to update settings');
            toast.success('Attendance methods updated!');
            fetchSettings();
        } catch (err) {
            toast.error(err.message);
        }
    };

    const generateApiKey = () => {
        return 'ak_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
    };

    const filteredAttendance = useMemo(() => {
        return attendanceData.filter((record) => {
            const matchesQuery = query
                ? record.name?.toLowerCase().includes(query.toLowerCase()) ||
                record.empId?.toLowerCase().includes(query.toLowerCase())
                : true;
            const matchesStatus = statusFilter === 'all' ? true : record.status === statusFilter;
            return matchesQuery && matchesStatus;
        });
    }, [attendanceData, query, statusFilter]);

    const attendanceCounts = useMemo(() => {
        const summary = { all: 0, Present: 0, Late: 0, 'Early Leave': 0, Absent: 0, Overtime: 0 };
        attendanceData.forEach((item) => {
            summary.all += 1;
            if (item.status in summary) summary[item.status] += 1;
        });
        return summary;
    }, [attendanceData]);

    const currentMonthHolidays = useMemo(() => {
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth(); // 0-indexed (June = 5)
        const currentYear = currentDate.getFullYear();
        
        return holidays.filter(holiday => {
            if (!holiday.date) return false;
            // holiday.date is expected in YYYY-MM-DD format
            const parts = holiday.date.split('-');
            if (parts.length < 3) return false;
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1; // Convert 1-indexed string month to 0-indexed number
            return month === currentMonth && year === currentYear;
        });
    }, [holidays]);

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            <AdminSidebar activeModule="attendance" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 ml-0 md:ml-64">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-black tracking-tight uppercase">Attendance & Shifts</h1>
                        <p className="text-sm text-neutral-500 mt-1">Manage daily ledgers, advanced reports, shifts, and holiday calendars.</p>
                    </div>
                    <div className="flex bg-neutral-50 p-1 rounded-xl">
                        {['ledger', 'advanced', 'config', 'regularization'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${activeTab === tab ? 'bg-white shadow text-orange-600' : 'text-neutral-500 hover:text-black'}`}
                            >
                                {tab === 'ledger' ? 'Daily Ledger' : tab === 'advanced' ? 'Advanced Reports' : tab === 'config' ? 'Configurations' : 'Regularization'}
                            </button>
                        ))}
                    </div>
                </div>

                {activeTab === 'ledger' && (
                    <div className="grid gap-4 grid-cols-1 xl:grid-cols-[1fr_320px]">
                        <section className="space-y-5">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {['all', 'Present', 'Late', 'Early Leave', 'Absent', 'Overtime'].map((status) => (
                                    <div key={status} className="rounded-3xl border border-neutral-200 p-4 bg-white shadow-sm">
                                        <p className="text-[10px] uppercase tracking-[0.28em] text-neutral-400 font-black">{status}</p>
                                        <p className="text-3xl font-black text-black mt-3">{attendanceCounts[status] ?? 0}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
                                <div className="rounded-3xl border border-neutral-200 p-5 bg-white shadow-sm">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                        <h2 className="text-lg font-black text-black">Attendance Search</h2>
                                        <div className="flex flex-wrap gap-2">
                                            {['all', 'Present', 'Late'].map(s => (
                                                <button
                                                    key={s} type="button" onClick={() => setStatusFilter(s)}
                                                    className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-[0.18em] ${statusFilter === s ? 'bg-black text-white' : 'bg-neutral-50 text-neutral-600'}`}
                                                >{s}</button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-4">
                                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or ID" className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm" />
                                        <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="Employee ID" className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm" />
                                        <input type="date" value={range.startDate} onChange={(e) => setRange({ ...range, startDate: e.target.value })} className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm" />
                                        <input type="date" value={range.endDate} onChange={(e) => setRange({ ...range, endDate: e.target.value })} className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm" />
                                    </div>
                                    <div className="flex flex-wrap gap-3 mt-4">
                                        <button onClick={searchAttendance} className="rounded-2xl bg-black px-5 py-3 text-sm font-black uppercase text-white hover:bg-neutral-800">Search Report</button>
                                        <button onClick={() => { setQuery(''); setRange({ startDate: '', endDate: '' }); setEmployeeId(''); fetchAttendance(); }} className="rounded-2xl border border-neutral-200 bg-white px-5 py-3 text-sm font-black uppercase text-black hover:bg-neutral-50">Reset Filters</button>
                                    </div>
                                </div>
                                <aside className="rounded-3xl border border-neutral-200 p-5 bg-white shadow-sm space-y-4">
                                    <div>
                                        <h3 className="text-base font-black text-black">Holiday Calendar Overview</h3>
                                        <p className="text-xs text-neutral-500 mt-1">Showing National & Company Assigned Holidays for the current month.</p>
                                    </div>
                                    <div className="space-y-3 max-h-75 overflow-y-auto pr-2">
                                        {currentMonthHolidays.length === 0 ? (
                                            <div className="text-sm text-neutral-400">No holidays this month.</div>
                                        ) : (
                                            currentMonthHolidays.map((holiday) => (
                                                <div key={holiday._id} className="rounded-xl border-l-4 border-rose-500 p-3 bg-orange-50/30">
                                                    <p className="text-sm font-black text-rose-900">{holiday.name}</p>
                                                    <p className="text-xs text-orange-600 font-bold">{holiday.date} • {holiday.type}</p>
                                                    <p className="text-[10px] text-neutral-500 mt-1 uppercase tracking-widest">State: {holiday.state}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </aside>
                            </div>

                            <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-4 overflow-x-auto">
                                <table className="min-w-full text-left text-sm uppercase tracking-tight">
                                    <thead>
                                        <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 text-[10px] font-black">
                                            <th className="p-4">Name</th>
                                            <th className="p-4">Emp ID</th>
                                            <th className="p-4">Dept</th>
                                            <th className="p-4">Check In</th>
                                            <th className="p-4">Check Out</th>
                                            <th className="p-4">Hours</th>
                                            <th className="p-4">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 font-bold text-black">
                                        {isLoading ? (
                                            <tr><td colSpan="7" className="py-16 text-center text-xs text-neutral-400">Loading attendance ledger...</td></tr>
                                        ) : filteredAttendance.length === 0 ? (
                                            <tr><td colSpan="7" className="py-16 text-center text-xs text-neutral-400">No attendance records match the current filters.</td></tr>
                                        ) : (
                                            filteredAttendance.map((entry) => (
                                                <tr key={`${entry.empId}-${entry.date}`} onClick={() => setSelectedRecord(entry)} className="hover:bg-neutral-50 cursor-pointer transition-colors">
                                                    <td className="p-4 text-black">{entry.name || 'Unknown'}</td>
                                                    <td className="p-4 text-neutral-500">{entry.empId}</td>
                                                    <td className="p-4 text-neutral-500">{entry.department || 'General'}</td>
                                                    <td className="p-4 font-mono">
                                                        {entry.checkIn || '--:--'} 
                                                        {entry.checkIn && entry.checkInMethod && <span className="block text-[8px] text-neutral-400 mt-0.5 tracking-widest">{entry.checkInMethod}</span>}
                                                    </td>
                                                    <td className="p-4 font-mono">
                                                        {entry.checkOut || '--:--'}
                                                        {entry.checkOut && entry.checkOutMethod && <span className="block text-[8px] text-neutral-400 mt-0.5 tracking-widest">{entry.checkOutMethod}</span>}
                                                    </td>
                                                    <td className="p-4 text-black">{entry.hoursWorked ? `${entry.hoursWorked}h` : '--'}</td>
                                                    <td className="p-4">
                                                        <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase ${entry.status === 'Present' ? 'bg-emerald-50 text-emerald-700' : entry.status === 'Late' ? 'bg-amber-50 text-amber-700' : entry.status === 'Early Leave' ? 'bg-sky-50 text-sky-700' : entry.status === 'Overtime' ? 'bg-orange-50 text-orange-600' : 'bg-rose-50 text-rose-700'}`}>
                                                            {entry.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'advanced' && (
                    <div className="space-y-6">
                        <div className="flex gap-4 p-4 bg-neutral-50 rounded-3xl border border-neutral-200">
                            <div>
                                <label className="block text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider">Report Type</label>
                                <select value={reportType} onChange={e => setReportType(e.target.value)} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm bg-white outline-none">
                                    <option value="late">Late Coming Report</option>
                                    <option value="early">Early Leaving Report</option>
                                    <option value="overtime">Overtime Tracking Report</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider">Start Date</label>
                                <input type="date" value={range.startDate} onChange={e => setRange({...range, startDate: e.target.value})} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm bg-white outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider">End Date</label>
                                <input type="date" value={range.endDate} onChange={e => setRange({...range, endDate: e.target.value})} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm bg-white outline-none" />
                            </div>
                            <div className="flex items-end pb-0.5">
                                <button onClick={fetchAdvancedReport} className="bg-slate-900 text-white font-bold text-xs uppercase tracking-widest px-6 py-2.5 rounded-xl hover:bg-slate-800">Generate</button>
                            </div>
                        </div>

                        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-4 overflow-x-auto">
                            <table className="min-w-full text-left text-sm uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 text-[10px] font-black">
                                        <th className="p-4">Date</th>
                                        <th className="p-4">Employee</th>
                                        <th className="p-4">Shift Details</th>
                                        <th className="p-4">Punch Time</th>
                                        <th className="p-4 text-right">Violation / Overtime</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-black">
                                    {isLoading ? (
                                        <tr><td colSpan="5" className="py-16 text-center text-xs text-neutral-400">Calculating advanced reports...</td></tr>
                                    ) : advancedReports.length === 0 ? (
                                        <tr><td colSpan="5" className="py-16 text-center text-xs text-neutral-400">No records found for this report.</td></tr>
                                    ) : (
                                        advancedReports.map((rec) => (
                                            <tr key={rec.id} className="hover:bg-neutral-50">
                                                <td className="p-4 text-black">{rec.date}</td>
                                                <td className="p-4">
                                                    <p className="text-black">{rec.name}</p>
                                                    <p className="text-xs text-neutral-400 font-mono mt-1">{rec.empId}</p>
                                                </td>
                                                <td className="p-4">
                                                    <p className="text-orange-500 font-mono text-xs">{rec.shiftStartTime} - {rec.shiftEndTime}</p>
                                                </td>
                                                <td className="p-4 font-mono text-neutral-600 text-xs">
                                                    IN: {rec.checkIn || '--:--'} <br/> OUT: {rec.checkOut || '--:--'}
                                                </td>
                                                <td className="p-4 text-right">
                                                    {reportType === 'late' && (
                                                        <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-lg text-xs font-black">+{rec.lateMinutes} mins late</span>
                                                    )}
                                                    {reportType === 'early' && (
                                                        <span className="bg-rose-100 text-rose-800 px-3 py-1 rounded-lg text-xs font-black">-{rec.earlyMinutes} mins early</span>
                                                    )}
                                                    {reportType === 'overtime' && (
                                                        <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-lg text-xs font-black">{rec.overtimeHours} hrs OT</span>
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

                {activeTab === 'config' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Attendance Methods Settings */}
                        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-6 lg:col-span-2">
                            <div className="mb-6">
                                <h2 className="text-xl font-black text-black">Attendance Methods</h2>
                                <p className="text-xs text-neutral-500 mt-1">Select the ways employees are allowed to mark their attendance.</p>
                            </div>
                            {settings && settings.attendanceSettings && (
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="border border-neutral-100 rounded-2xl p-5 bg-neutral-50 flex items-center justify-between">
                                        <div>
                                            <h3 className="font-black text-black">Web / Manual Check-In</h3>
                                            <p className="text-xs text-neutral-500 mt-1">Employees check in via the Web Portal.</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                className="sr-only peer" 
                                                checked={settings.attendanceSettings.allowWebCheckIn}
                                                onChange={(e) => handleSaveSettings({
                                                    ...settings,
                                                    attendanceSettings: { ...settings.attendanceSettings, allowWebCheckIn: e.target.checked }
                                                })}
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                        </label>
                                    </div>

                                    <div className="border border-neutral-100 rounded-2xl p-5 bg-neutral-50 flex items-center justify-between">
                                        <div>
                                            <h3 className="font-black text-black">Mobile App Check-In</h3>
                                            <p className="text-xs text-neutral-500 mt-1">Allow check in via Mobile App (GPS tracking).</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                className="sr-only peer" 
                                                checked={settings.attendanceSettings.allowMobileCheckIn || false}
                                                onChange={(e) => handleSaveSettings({
                                                    ...settings,
                                                    attendanceSettings: { ...settings.attendanceSettings, allowMobileCheckIn: e.target.checked }
                                                })}
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                        </label>
                                    </div>

                                    <div className="border border-neutral-100 rounded-2xl p-5 bg-neutral-50 flex flex-col gap-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 className="font-black text-black">Office QR Code Check-In</h3>
                                                <p className="text-xs text-neutral-500 mt-1">Scan QR code at the reception to punch in.</p>
                                            </div>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input 
                                                    type="checkbox" 
                                                    className="sr-only peer" 
                                                    checked={settings.attendanceSettings.allowQRCodeCheckIn || false}
                                                    onChange={(e) => handleSaveSettings({
                                                        ...settings,
                                                        attendanceSettings: { ...settings.attendanceSettings, allowQRCodeCheckIn: e.target.checked }
                                                    })}
                                                />
                                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                            </label>
                                        </div>
                                        {settings.attendanceSettings.allowQRCodeCheckIn && (
                                            <div className="flex items-center gap-4 mt-2">
                                                <img 
                                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(settings.attendanceSettings.qrCodeData || 'hr_qr_default')}`} 
                                                    alt="Office QR Code" 
                                                    className="w-20 h-20 rounded-lg border shadow-sm"
                                                />
                                                <div>
                                                    <button onClick={() => {
                                                        const newSecret = 'QR_' + Math.random().toString(36).substr(2, 9).toUpperCase();
                                                        handleSaveSettings({
                                                            ...settings,
                                                            attendanceSettings: { ...settings.attendanceSettings, qrCodeData: newSecret }
                                                        });
                                                    }} className="text-[10px] font-black uppercase text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-100 hover:bg-rose-100 mb-1">Regenerate QR</button>
                                                    <p className="text-[9px] text-neutral-400">Scan this code from the employee app.</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="border border-neutral-100 rounded-2xl p-5 bg-neutral-50 flex items-center justify-between">
                                        <div>
                                            <h3 className="font-black text-black">Hardware Machine (Biometric)</h3>
                                            <p className="text-xs text-neutral-500 mt-1">External physical machine via Webhook API.</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {settings.attendanceSettings.allowHardwareCheckIn && (
                                                <button onClick={() => setIsApiModalOpen(true)} className="text-[10px] font-black uppercase text-orange-500 bg-orange-50 px-3 py-1.5 rounded-lg hover:bg-orange-100 border border-orange-100">API Setup</button>
                                            )}
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input 
                                                    type="checkbox" 
                                                    className="sr-only peer" 
                                                    checked={settings.attendanceSettings.allowHardwareCheckIn}
                                                    onChange={(e) => {
                                                        const isChecked = e.target.checked;
                                                        handleSaveSettings({
                                                            ...settings,
                                                            attendanceSettings: { ...settings.attendanceSettings, allowHardwareCheckIn: isChecked }
                                                        });
                                                        if (isChecked) setIsApiModalOpen(true);
                                                    }}
                                                />
                                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Shifts Config */}
                        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-6">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-xl font-black text-black">Shift Management</h2>
                                    <p className="text-xs text-neutral-500 mt-1">Configure rotation rules and allowances.</p>
                                </div>
                                <button onClick={() => { setShiftForm({}); setIsShiftModalOpen(true); }} className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold shadow hover:bg-neutral-800">+ New Shift</button>
                            </div>
                            <div className="space-y-4">
                                {shifts.map(shift => (
                                    <div key={shift._id} className="border border-neutral-100 rounded-2xl p-4 bg-neutral-50 flex justify-between items-center">
                                        <div>
                                            <p className="font-black text-black">{shift.name}</p>
                                            <p className="text-xs text-neutral-500 font-mono mt-1">{shift.startTime} - {shift.endTime} • {shift.totalHours} hrs</p>
                                            <div className="flex gap-2 mt-2">
                                                <span className="bg-orange-100 text-orange-600 text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-widest">{shift.rotationCycle || 'None'}</span>
                                                {shift.nightShiftAllowancePercent > 0 && (
                                                    <span className="bg-amber-100 text-amber-700 text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-widest">{shift.nightShiftAllowancePercent}% Night Allowance</span>
                                                )}
                                            </div>
                                        </div>
                                        <button onClick={() => { setShiftForm(shift); setIsShiftModalOpen(true); }} className="text-orange-500 text-xs font-bold uppercase hover:underline">Edit</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Holidays Config */}
                        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-6">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-xl font-black text-black">Holiday Calendar Settings</h2>
                                    <p className="text-xs text-neutral-500 mt-1">Configure national and regional holidays.</p>
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/attendance/holidays/generate-indian', {
                                                    method: 'POST',
                                                    headers: authHeaders()
                                                });
                                                if(res.ok) {
                                                    toast.success('Indian holidays generated!');
                                                    fetchHolidays();
                                                } else {
                                                    throw new Error('Failed to generate holidays');
                                                }
                                            } catch (err) {
                                                toast.error(err.message);
                                            }
                                        }} 
                                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow hover:bg-emerald-700"
                                    >
                                        Auto-Generate Indian Calendar
                                    </button>
                                    <button onClick={() => { setHolidayForm({ state: 'All', type: 'National' }); setIsHolidayModalOpen(true); }} className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold shadow hover:bg-neutral-800">+ Add Holiday</button>
                                </div>
                            </div>
                            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                                {currentMonthHolidays.length === 0 ? (
                                    <div className="text-sm text-neutral-400">No holidays this month.</div>
                                ) : (
                                    currentMonthHolidays.map(holiday => (
                                        <div key={holiday._id} className="border border-neutral-100 rounded-2xl p-4 bg-neutral-50 flex justify-between items-center">
                                            <div>
                                                <p className="font-black text-black">{holiday.name}</p>
                                                <p className="text-xs text-neutral-500 mt-1">{holiday.date} • {holiday.type}</p>
                                                <div className="mt-2">
                                                    <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-widest">{holiday.state} State(s)</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-3">
                                                <button onClick={() => { setHolidayForm(holiday); setIsHolidayModalOpen(true); }} className="text-orange-500 text-xs font-bold uppercase hover:underline">Edit</button>
                                                <button onClick={() => handleDeleteHoliday(holiday)} className="text-rose-600 text-xs font-bold uppercase hover:underline">Delete</button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'regularization' && (
                    <div className="space-y-6">
                        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm p-6">
                            <div className="mb-6">
                                <h2 className="text-xl font-black text-black">Attendance Regularization Requests</h2>
                                <p className="text-xs text-neutral-500 mt-1">Review and process employee attendance correction requests.</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-left text-sm uppercase tracking-tight">
                                    <thead>
                                        <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 text-[10px] font-black">
                                            <th className="p-4">Employee</th>
                                            <th className="p-4">Date</th>
                                            <th className="p-4">Requested Status</th>
                                            <th className="p-4">Reason</th>
                                            <th className="p-4">Status</th>
                                            <th className="p-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 font-bold text-black">
                                        {isRegLoading ? (
                                            <tr><td colSpan="6" className="py-16 text-center text-xs text-neutral-400">Loading regularization requests...</td></tr>
                                        ) : regularizations.length === 0 ? (
                                            <tr><td colSpan="6" className="py-16 text-center text-xs text-neutral-400">No regularization requests found.</td></tr>
                                        ) : (
                                            regularizations.map(reg => (
                                                <tr key={reg._id} className="hover:bg-neutral-50">
                                                    <td className="p-4">
                                                        <p className="text-black font-black">{reg.employee?.name || 'Unknown'}</p>
                                                        <p className="text-[10px] text-neutral-400 font-mono">{reg.employee?.empId} • {reg.employee?.department}</p>
                                                    </td>
                                                    <td className="p-4 font-mono text-black">{new Date(reg.date).toLocaleDateString()}</td>
                                                    <td className="p-4">
                                                        <span className="bg-orange-50 text-orange-600 px-2 py-1 rounded text-[10px] font-black uppercase">{reg.requestedStatus}</span>
                                                    </td>
                                                    <td className="p-4 text-neutral-500 max-w-xs truncate normal-case">{reg.reason}</td>
                                                    <td className="p-4">
                                                        <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase ${reg.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : reg.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                                                            {reg.status}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right">
                                                        {reg.status === 'Pending' && (
                                                            <div className="flex justify-end gap-2">
                                                                <button onClick={() => handleRegularizationAction(reg._id, 'Rejected')} className="px-3 py-1.5 text-[10px] font-black text-rose-600 bg-rose-50 rounded-lg border border-rose-100 uppercase hover:bg-rose-100">Reject</button>
                                                                <button onClick={() => handleRegularizationAction(reg._id, 'Approved')} className="px-3 py-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 rounded-lg border border-emerald-100 uppercase hover:bg-emerald-100">Approve</button>
                                                            </div>
                                                        )}
                                                        {reg.status !== 'Pending' && (
                                                            <div className="text-right">
                                                                <span className="text-xs text-neutral-400 italic block">Processed</span>
                                                                {reg.actionedByName && (
                                                                    <span className="text-[9px] text-zinc-400 font-bold block mt-0.5 leading-none">
                                                                        by {reg.actionedByName} ({reg.actionedByIdString})
                                                                    </span>
                                                                )}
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
                    </div>
                )}

                {/* Modals */}
                {isShiftModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                            <h3 className="text-xl font-black mb-4">{shiftForm._id ? 'Edit Shift' : 'Create Shift'}</h3>
                            <form onSubmit={handleSaveShift} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Shift Name</label>
                                    <input required type="text" value={shiftForm.name || ''} onChange={e => setShiftForm({...shiftForm, name: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Start Time</label>
                                        <input required type="time" value={shiftForm.startTime || ''} onChange={e => setShiftForm({...shiftForm, startTime: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">End Time</label>
                                        <input required type="time" value={shiftForm.endTime || ''} onChange={e => setShiftForm({...shiftForm, endTime: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Rotation Cycle</label>
                                        <select value={shiftForm.rotationCycle || 'Weekly'} onChange={e => setShiftForm({...shiftForm, rotationCycle: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500">
                                            <option value="None">None</option>
                                            <option value="Weekly">Weekly</option>
                                            <option value="Bi-Weekly">Bi-Weekly</option>
                                            <option value="Monthly">Monthly</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Night Allowance %</label>
                                        <input type="number" min="0" max="100" value={shiftForm.nightShiftAllowancePercent || 0} onChange={e => setShiftForm({...shiftForm, nightShiftAllowancePercent: Number(e.target.value)})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                    <button type="button" onClick={() => setIsShiftModalOpen(false)} className="px-4 py-2 text-sm font-bold text-neutral-600 bg-neutral-50 rounded-xl hover:bg-gray-200">Cancel</button>
                                    <button type="submit" className="px-4 py-2 text-sm font-bold text-white bg-black rounded-xl shadow hover:bg-neutral-800">Save Shift</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {isHolidayModalOpen && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                            <h3 className="text-xl font-black mb-4">{holidayForm._id ? 'Edit Holiday' : 'Create Holiday'}</h3>
                            <form onSubmit={handleSaveHoliday} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Holiday Name</label>
                                    <input required type="text" value={holidayForm.name || ''} onChange={e => setHolidayForm({...holidayForm, name: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-black mb-1">Date</label>
                                    <input required type="date" value={holidayForm.date || ''} onChange={e => setHolidayForm({...holidayForm, date: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Type</label>
                                        <select value={holidayForm.type || 'National'} onChange={e => setHolidayForm({...holidayForm, type: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500">
                                            <option value="National">National</option>
                                            <option value="Optional">Optional</option>
                                            <option value="Regional">Regional</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">State / Region</label>
                                        <select value={holidayForm.state || 'All'} onChange={e => setHolidayForm({...holidayForm, state: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500">
                                            <option value="All">All States</option>
                                            <option value="Delhi">Delhi</option>
                                            <option value="Maharashtra">Maharashtra</option>
                                            <option value="Karnataka">Karnataka</option>
                                            <option value="Tamil Nadu">Tamil Nadu</option>
                                            <option value="Gujarat">Gujarat</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                    <button type="button" onClick={() => setIsHolidayModalOpen(false)} className="px-4 py-2 text-sm font-bold text-neutral-600 bg-neutral-50 rounded-xl hover:bg-gray-200">Cancel</button>
                                    <button type="submit" className="px-4 py-2 text-sm font-bold text-white bg-black rounded-xl shadow hover:bg-neutral-800">Save Holiday</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {isApiModalOpen && settings && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative">
                            {/* FIXED EMOJI HERE */}
                            <button onClick={() => setIsApiModalOpen(false)} className="absolute top-6 right-6 text-neutral-400 hover:text-neutral-600" aria-label="Close modal">
                                <span role="img" aria-hidden="true">✖️</span>
                            </button>
                            <h3 className="text-xl font-black mb-1 text-rose-900">Hardware Integration Setup</h3>
                            <p className="text-sm text-neutral-500 mb-6">Connect your physical attendance machine to the HRMS.</p>
                            
                            <div className="space-y-4">
                                <div className="bg-orange-50/50 p-4 rounded-2xl border border-rose-100">
                                    <label className="block text-[10px] font-black text-rose-800 uppercase tracking-widest mb-2">Webhook URL</label>
                                    <div className="flex">
                                        <input readOnly value={settings.attendanceSettings.hardwareIntegration?.webhookUrl || `http://${window.location.hostname}:5001/api/attendance/device-sync`} className="flex-1 bg-white border border-rose-200 rounded-l-xl px-3 py-2 text-xs font-mono outline-none" />
                                    </div>
                                    <p className="text-[10px] text-neutral-500 mt-2">Paste this URL into your machine's "Cloud Push" or "ADMS" settings.</p>
                                </div>

                                <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
                                    <label className="block text-[10px] font-black text-amber-800 uppercase tracking-widest mb-2">API Secret Key</label>
                                    <div className="flex gap-2">
                                        <input readOnly value={settings.attendanceSettings.hardwareIntegration?.apiKey || 'Not generated yet'} className="flex-1 bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-mono outline-none" />
                                        <button onClick={() => {
                                            const newKey = generateApiKey();
                                            handleSaveSettings({
                                                ...settings,
                                                attendanceSettings: {
                                                    ...settings.attendanceSettings,
                                                    hardwareIntegration: {
                                                        ...settings.attendanceSettings.hardwareIntegration,
                                                        apiKey: newKey,
                                                        webhookUrl: `http://${window.location.hostname}:5001/api/attendance/device-sync`
                                                    }
                                                }
                                            });
                                        }} className="bg-amber-100 text-amber-800 px-3 py-2 rounded-xl text-[10px] font-black uppercase hover:bg-amber-200">Regenerate</button>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-neutral-100 flex justify-between items-center">
                                    <button 
                                        onClick={async () => {
                                            try {
                                                const res = await fetch('/api/attendance/device-sync', {
                                                    method: 'POST',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify({ 
                                                        empId: 'TEST-001', 
                                                        timestamp: new Date().toISOString(), 
                                                        apiKey: settings.attendanceSettings.hardwareIntegration?.apiKey 
                                                    })
                                                });
                                                if (res.ok) {
                                                    toast.success('Test ping successful! Machine connected.');
                                                } else {
                                                    const msg = await res.json();
                                                    throw new Error(msg.message || 'Ping failed');
                                                }
                                            } catch (err) {
                                                toast.error(err.message);
                                            }
                                        }}
                                        className="text-xs font-bold text-neutral-600 bg-neutral-50 px-4 py-2 rounded-xl hover:bg-gray-200"
                                    >
                                        Simulate Device Ping
                                    </button>
                                    <button onClick={() => setIsApiModalOpen(false)} className="bg-black text-white px-5 py-2 rounded-xl text-sm font-bold shadow hover:bg-neutral-800">Done</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Employee Verification Details Modal */}
            {selectedRecord && (
                <div className="fixed inset-0 bg-black/55 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-lg space-y-6 shadow-2xl relative border border-neutral-100 text-left">
                        <button onClick={() => setSelectedRecord(null)} className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 text-xl font-bold">×</button>
                        
                        <div className="border-b border-neutral-100 pb-4">
                            <h3 className="text-base font-black text-black uppercase tracking-widest">{selectedRecord.name}</h3>
                            <p className="text-[10px] font-mono text-neutral-400 mt-1 uppercase">{selectedRecord.empId} • {selectedRecord.department} • {selectedRecord.role}</p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Check-In Detail */}
                            <div className="space-y-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Punch In Details</h4>
                                <div className="space-y-1.5 font-bold">
                                    <p className="text-xs text-neutral-500">Time: <span className="text-black font-mono">{selectedRecord.checkIn || '--:--'}</span></p>
                                    <p className="text-xs text-neutral-500">Method: <span className="text-black font-mono">{selectedRecord.checkInMethod || '--'}</span></p>
                                    <p className="text-xs text-neutral-500">GPS: {selectedRecord.checkInCoordinates ? (
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRecord.checkInCoordinates}`} target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline font-mono text-[11px]">{selectedRecord.checkInCoordinates} 📍</a>
                                    ) : (
                                        <span className="text-neutral-400 italic">Not Traced</span>
                                    )}</p>
                                </div>
                            </div>

                            {/* Check-Out Detail */}
                            <div className="space-y-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                                <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Punch Out Details</h4>
                                <div className="space-y-1.5 font-bold">
                                    <p className="text-xs text-neutral-500">Time: <span className="text-black font-mono">{selectedRecord.checkOut || '--:--'}</span></p>
                                    <p className="text-xs text-neutral-500">Method: <span className="text-black font-mono">{selectedRecord.checkOutMethod || '--'}</span></p>
                                    <p className="text-xs text-neutral-500">GPS: {selectedRecord.checkOutCoordinates ? (
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRecord.checkOutCoordinates}`} target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline font-mono text-[11px]">{selectedRecord.checkOutCoordinates} 📍</a>
                                    ) : (
                                        <span className="text-neutral-400 italic">Not Traced</span>
                                    )}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Snapshot Image */}
                            <div className="flex flex-col items-center justify-center border border-neutral-100 p-4 rounded-2xl bg-neutral-50 min-h-[160px]">
                                <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-3">Check-In Snapshot</h4>
                                {selectedRecord.checkInImage ? (
                                    <img src={selectedRecord.checkInImage} alt="Check-In snapshot" className="w-32 h-32 object-cover rounded-xl border border-neutral-200 shadow-sm" />
                                ) : (
                                    <div className="text-center py-6 text-[10px] text-neutral-400 font-black uppercase tracking-wide">No snapshot captured</div>
                                )}
                            </div>

                            {/* Shift & Lateness */}
                            <div className="flex flex-col justify-between border border-neutral-100 p-4 rounded-2xl bg-neutral-50">
                                <div>
                                    <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-3">Shift & Policy Verification</h4>
                                    <div className="space-y-2 font-bold text-xs text-neutral-500">
                                        <p>Shift: <span className="text-black font-mono">{selectedRecord.shiftName || 'General'}</span></p>
                                        <p>Timing: <span className="text-black font-mono">{selectedRecord.shiftStartTime || '09:00'} - {selectedRecord.shiftEndTime || '18:00'}</span></p>
                                        <p>Grace Period: <span className="text-black font-mono">{selectedRecord.gracePeriodMinutes || 10} Mins</span></p>
                                        <p>Hours Worked: <span className="text-black font-mono">{selectedRecord.hoursWorked || selectedRecord.hours || 0} Hours</span></p>
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-neutral-200/60 flex items-center justify-between font-bold">
                                    <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Shift Status</span>
                                    {selectedRecord.status === 'Absent' ? (
                                        <span className="bg-rose-50 text-rose-700 border border-rose-100 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">Absent</span>
                                    ) : selectedRecord.status === 'Late' ? (
                                        <span className="bg-amber-50 text-amber-700 border border-amber-100 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse">LATE ARRIVAL</span>
                                    ) : selectedRecord.status === 'Early Leave' ? (
                                        <span className="bg-sky-50 text-sky-700 border border-sky-100 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">EARLY LEAVE</span>
                                    ) : (
                                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">ON TIME</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <button onClick={() => setSelectedRecord(null)} className="w-full bg-black hover:bg-black text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow transition-all">Close Verification View</button>
                    </div>
                </div>
            )}
        </div>
    );
}