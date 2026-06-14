import { useCallback, useEffect, useState } from 'react';
import HRSidebar from '../components/HrSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function HrAnnouncementManagement() {
    const [activeTab, setActiveTab] = useState('announcements'); // announcements, events
    const [announcements, setAnnouncements] = useState([]);
    const [events, setEvents] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const token = localStorage.getItem('authToken');

    const fetchAnnouncements = useCallback(async () => {
        try {
            const res = await fetch('/api/announcements', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setAnnouncements(await res.json());
        } catch {
            toast.error('Failed to load announcements');
        }
    }, [token]);

    const fetchEvents = useCallback(async () => {
        try {
            const res = await fetch('/api/events', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setEvents(await res.json());
        } catch {
            toast.error('Failed to load events');
        }
    }, [token]);

    const fetchDepartments = useCallback(async () => {
        try {
            const res = await fetch('/api/departments', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setDepartments(await res.json());
        } catch (err) {
            console.error(err);
        }
    }, [token]);

    const fetchEmployees = useCallback(async () => {
        try {
            const res = await fetch('/api/employees', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setEmployees(await res.json());
        } catch (err) {
            console.error(err);
        }
    }, [token]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            fetchAnnouncements();
            fetchEvents();
            fetchDepartments();
            fetchEmployees();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [fetchAnnouncements, fetchDepartments, fetchEvents, fetchEmployees]);

    // Form states
    const [form, setForm] = useState({
        title: '', message: '', targetAudience: 'All', targetDepartment: '', targetUser: ''
    });

    const [eventForm, setEventForm] = useState({
        title: '', description: '', date: '', location: '', status: 'Upcoming'
    });

    async function handleAnnouncementSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const payload = {
                title: form.title,
                message: form.message,
                targetAudience: form.targetAudience,
                targetDepartments: form.targetAudience === 'Specific Department' ? [form.targetDepartment] : [],
                targetUsers: form.targetAudience === 'Specific Users' ? [form.targetUser] : []
            };

            const res = await fetch('/api/announcements', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('Failed to post announcement');
            const newAnnouncement = await res.json();
            setAnnouncements([newAnnouncement, ...announcements]);
            setForm({ title: '', message: '', targetAudience: 'All', targetDepartment: '', targetUser: '' });
            toast.success('Announcement broadcasted successfully!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function handleEventSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/events', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(eventForm)
            });
            if (!res.ok) throw new Error('Failed to create event');
            const newEvent = await res.json();
            setEvents([...events, newEvent].sort((a,b) => new Date(a.date) - new Date(b.date)));
            setEventForm({ title: '', description: '', date: '', location: '', status: 'Upcoming' });
            toast.success('Event created successfully!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    async function handleDeleteAnnouncement(id) {
        if(!window.confirm('Delete this announcement?')) return;
        try {
            const res = await fetch(`/api/announcements/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to delete');
            setAnnouncements(announcements.filter(a => a._id !== id));
            toast.success('Announcement deleted');
        } catch(err) {
            toast.error(err.message);
        }
    };

    async function handleDeleteEvent(id) {
        if(!window.confirm('Delete this event?')) return;
        try {
            const res = await fetch(`/api/events/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to delete');
            setEvents(events.filter(e => e._id !== id));
            toast.success('Event deleted');
        } catch(err) {
            toast.error(err.message);
        }
    };

    return (
        <div className="min-h-screen flex bg-slate-100 text-slate-900">
            <ToastContainer />
            <HRSidebar activeModule="announcements" />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-4xl bg-linear-to-r from-purple-900 via-fuchsia-700 to-purple-600 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-fuchsia-100">
                                    <span role="img" aria-label="megaphone">📢</span> HR Communication Center
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">HR Announcements</h1>
                                <p className="max-w-2xl text-fuchsia-50 text-lg">Broadcast updates, event details, and important notices to the entire company, specific departments, or individual employees.</p>
                                
                                <div className="flex gap-4 mt-6">
                                    <button 
                                        onClick={() => setActiveTab('announcements')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'announcements' ? 'bg-white text-fuchsia-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Notice Board
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('events')}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'events' ? 'bg-white text-fuchsia-700 shadow-md' : 'bg-white/20 text-white hover:bg-white/30'}`}
                                    >
                                        Events & Celebrations
                                    </button>
                                </div>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-fuchsia-100">Total Broadcasts</p>
                                    <p className="mt-2 text-3xl font-black text-white">{announcements.length}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {activeTab === 'announcements' && (
                        <div className="grid gap-6 lg:grid-cols-[1fr,1.5fr]">
                            {/* Create Announcement Form */}
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-slate-900 mb-4">New Broadcast</h2>
                                <form onSubmit={handleAnnouncementSubmit} className="space-y-4">
                                    <label className="block text-sm font-semibold text-slate-700">
                                        Title
                                        <input type="text" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100" />
                                    </label>
                                    <label className="block text-sm font-semibold text-slate-700">
                                        Message
                                        <textarea required rows="4" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"></textarea>
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-slate-700">
                                            Audience
                                            <select value={form.targetAudience} onChange={e => setForm({ ...form, targetAudience: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none">
                                                <option value="All">All</option>
                                                <option value="Specific Department">Specific Department</option>
                                                <option value="Specific Users">Specific Employee</option>
                                            </select>
                                        </label>
                                        {form.targetAudience === 'Specific Department' && (
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Department
                                                <select required value={form.targetDepartment} onChange={e => setForm({ ...form, targetDepartment: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none">
                                                    <option value="">Select Dept</option>
                                                    {departments.map(d => (
                                                        <option key={d._id} value={d.name}>{d.name}</option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                        {form.targetAudience === 'Specific Users' && (
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Employee
                                                <select required value={form.targetUser} onChange={e => setForm({ ...form, targetUser: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none">
                                                    <option value="">Select Employee</option>
                                                    {employees.map(emp => (
                                                        <option key={emp._id} value={emp._id}>{emp.name} ({emp.department || 'No Dept'})</option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                    </div>
                                    <button type="submit" disabled={isLoading} className="w-full rounded-full bg-fuchsia-600 py-3 text-sm font-bold text-white transition hover:bg-fuchsia-700">
                                        {isLoading ? 'Publishing...' : 'Broadcast Announcement'}
                                    </button>
                                </form>
                            </div>

                            {/* Announcements Feed */}
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg">
                                <h2 className="text-xl font-black text-slate-900 mb-6">Recent Broadcasts</h2>
                                <div className="space-y-4">
                                    {announcements.length === 0 ? (
                                        <p className="text-sm text-slate-500">No announcements yet.</p>
                                    ) : (
                                        announcements.map(announcement => (
                                            <div key={announcement._id} className="relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-5 shadow-sm hover:shadow-md transition">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="font-bold text-lg text-slate-800">{announcement.title}</h3>
                                                    <button onClick={() => handleDeleteAnnouncement(announcement._id)} className="text-slate-400 hover:text-red-600" aria-label="Delete announcement">
                                                        <span role="img" aria-hidden="true">🗑️</span>
                                                    </button>
                                                </div>
                                                <p className="text-sm text-slate-600 mb-4 whitespace-pre-wrap">{announcement.message}</p>
                                                <div className="flex justify-between items-center text-xs text-slate-500 border-t border-slate-200 pt-3">
                                                    <div className="flex gap-2">
                                                         <span className={`px-2 py-1 rounded font-bold ${
                                                             announcement.targetAudience === 'All' ? 'bg-rose-100 text-rose-700' :
                                                             announcement.targetAudience === 'Specific Department' ? 'bg-fuchsia-100 text-fuchsia-700' :
                                                             'bg-amber-100 text-amber-700'
                                                         }`}>
                                                             {announcement.targetAudience === 'All' ? 'Global' : 
                                                              announcement.targetAudience === 'Specific Department' ? `Dept: ${announcement.targetDepartments?.[0] || announcement.targetDepartment}` :
                                                              `Individual`}
                                                         </span>
                                                    </div>
                                                    <span>{new Date(announcement.createdAt).toLocaleString()}</span>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'events' && (
                        <div className="grid gap-6 lg:grid-cols-[1fr,2fr]">
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg h-fit">
                                <h2 className="text-xl font-black text-slate-900 mb-4">Create Event</h2>
                                <form onSubmit={handleEventSubmit} className="space-y-4">
                                    <label className="block text-sm font-semibold text-slate-700">
                                        Event Name
                                        <input type="text" required value={eventForm.title} onChange={e => setEventForm({ ...eventForm, title: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                                    </label>
                                    <label className="block text-sm font-semibold text-slate-700">
                                        Description
                                        <textarea required rows="2" value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none"></textarea>
                                    </label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="block text-sm font-semibold text-slate-700">
                                            Date
                                            <input type="date" required value={eventForm.date} onChange={e => setEventForm({ ...eventForm, date: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none" />
                                        </label>
                                        <label className="block text-sm font-semibold text-slate-700">
                                            Location
                                            <input type="text" required value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} className="mt-1 w-full rounded-2xl border border-slate-200 px-4 py-2 outline-none" placeholder="Office / Link" />
                                        </label>
                                    </div>
                                    <button type="submit" disabled={isLoading} className="w-full rounded-full bg-amber-500 py-3 text-sm font-bold text-white transition hover:bg-amber-600">
                                        {isLoading ? 'Creating...' : 'Schedule Event'}
                                    </button>
                                </form>
                            </div>

                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg">
                                <h2 className="text-xl font-black text-slate-900 mb-6">Upcoming Events & Celebrations</h2>
                                <div className="space-y-4">
                                    {events.length === 0 ? (
                                        <p className="text-sm text-slate-500">No events scheduled.</p>
                                    ) : (
                                        events.map(ev => (
                                            <div key={ev._id} className="flex gap-4 p-4 border border-slate-100 rounded-2xl bg-white shadow-sm hover:shadow-md transition">
                                                <div className="shrink-0 w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex flex-col items-center justify-center">
                                                    <span className="text-xs font-bold uppercase">{new Date(ev.date).toLocaleString('default', { month: 'short' })}</span>
                                                    <span className="text-xl font-black">{new Date(ev.date).getDate()}</span>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start">
                                                        <h3 className="font-bold text-lg text-slate-900">{ev.title}</h3>
                                                        <button onClick={() => handleDeleteEvent(ev._id)} className="text-slate-400 hover:text-red-500" aria-label="Delete event">
                                                            <span role="img" aria-hidden="true">✖️</span>
                                                        </button>
                                                    </div>
                                                    <p className="text-sm text-slate-600 line-clamp-2 mt-1">{ev.description}</p>
                                                    <div className="mt-2 flex gap-4 text-xs font-bold text-slate-500">
                                                        <span className="flex items-center gap-1">
                                                            <span role="img" aria-label="location">📍</span> {ev.location}
                                                        </span>
                                                        <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">{ev.status}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
