import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AdminSidebar from '../components/AdminSidebar.jsx';
import HRSidebar from '../components/HRSidebar.jsx';
import EmployeeSidebar from '../components/EmployeeSidebar.jsx';

const API_BASE = '/api';

// ─────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────
const STATUS_COLORS = {
    'Not Started': 'bg-slate-100 text-slate-600 border-slate-200',
    'In Progress':  'bg-amber-50 text-amber-700 border-amber-200',
    'Review':       'bg-rose-50 text-rose-700 border-rose-200',
    'Completed':    'bg-emerald-50 text-emerald-700 border-emerald-200',
    'On Hold':      'bg-rose-50 text-rose-700 border-rose-200',
};

const TASK_STATUS_COLORS = {
    'Todo':        { bg: 'bg-slate-500', light: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
    'In Progress': { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    'Review':      { bg: 'bg-rose-500', light: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
    'Completed':   { bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
};

const PRIORITY_COLORS = {
    Low:    'bg-slate-100 text-slate-600',
    Medium: 'bg-amber-100 text-amber-700',
    High:   'bg-rose-100 text-rose-700',
};

const getDeadlineStatus = (deadline) => {
    if (!deadline) return { label: 'No Date', cls: 'text-slate-400' };
    const diff = Math.ceil((new Date(deadline) - new Date()) / 86400000);
    if (diff < 0)  return { label: `${Math.abs(diff)}d overdue`, cls: 'text-rose-600 font-bold' };
    if (diff === 0) return { label: 'Due today', cls: 'text-amber-600 font-bold' };
    if (diff <= 3) return { label: `${diff}d left`, cls: 'text-amber-500' };
    return { label: new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), cls: 'text-slate-500' };
};

// ─────────────────────────────────────────────────
// KANBAN BOARD (Team Leader + Team Member view)
// ─────────────────────────────────────────────────
function KanbanBoard({ project, userRole, positionLevel, onBack }) {
    const token = localStorage.getItem('authToken');
    const COLS = ['Todo', 'In Progress', 'Review', 'Completed'];
    const [tasks, setTasks] = useState([]);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', deadline: '', priority: 'Medium' });
    const [draggedTask, setDraggedTask] = useState(null);

    const isLeader = userRole === 'admin' || userRole === 'hr' || positionLevel === 'Team Leader' || positionLevel === 'Team Lead' || positionLevel === 'Project Manager';

    const fetchTasks = useCallback(async () => {
        setLoadingTasks(true);
        try {
            const res = await axios.get(`${API_BASE}/tasks/project/${project._id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(res.data);
        } catch {
            toast.error('Failed to load tasks.');
        } finally {
            setLoadingTasks(false);
        }
    }, [project._id, token]);

    useEffect(() => { fetchTasks(); }, [fetchTasks]);

    const handleCreateTask = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API_BASE}/tasks`, { ...taskForm, project: project._id }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Task created!');
            setIsTaskModalOpen(false);
            setTaskForm({ title: '', description: '', assignedTo: '', deadline: '', priority: 'Medium' });
            fetchTasks();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Error creating task.');
        }
    };

    const handleStatusChange = async (taskId, newStatus) => {
        try {
            const updated = await axios.patch(`${API_BASE}/tasks/${taskId}/status`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(prev => prev.map(t => t._id === taskId ? updated.data : t));
        } catch (err) {
            toast.error(err.response?.data?.message || 'Permission denied.');
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm('Delete this task?')) return;
        try {
            await axios.delete(`${API_BASE}/tasks/${taskId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTasks(prev => prev.filter(t => t._id !== taskId));
            toast.success('Task deleted.');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Cannot delete task.');
        }
    };

    const onDragStart = (task) => setDraggedTask(task);
    const onDragOver = (e) => { e.preventDefault(); e.currentTarget.classList.add('bg-rose-50/50'); };
    const onDragLeave = (e) => { e.currentTarget.classList.remove('bg-rose-50/50'); };
    const onDrop = (e, col) => {
        e.preventDefault();
        e.currentTarget.classList.remove('bg-rose-50/50');
        if (draggedTask && draggedTask.status !== col) handleStatusChange(draggedTask._id, col);
        setDraggedTask(null);
    };

    const tasksByCol = (col) => tasks.filter(t => t.status === col);
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'Completed').length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return (
        <div className="min-h-screen flex bg-[#0f0f1a] font-sans" style={{ fontFamily: "'Inter', sans-serif" }}>
            <ToastContainer position="top-right" autoClose={3000} theme="dark" />
            {userRole === 'admin' ? <AdminSidebar activeModule="projects" /> :
             userRole === 'hr'    ? <HRSidebar activeModule="projects" /> :
                                    <EmployeeSidebar activeModule="projects" />}

            <main className="flex-1 flex flex-col md:ml-64 overflow-hidden">
                {/* KANBAN HEADER */}
                <div className="px-6 py-4 border-b border-white/10 bg-[#0f0f1a]/80 backdrop-blur-sm flex-shrink-0">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={onBack}
                                className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl transition-all"
                            >
                                ← Back
                            </button>
                            <div>
                                <h1 className="text-xl font-black text-white tracking-tight">{project.title}</h1>
                                <p className="text-xs text-slate-500 mt-0.5">{project.description}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 flex-wrap">
                            {/* Progress */}
                            <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
                                <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-rose-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                                </div>
                                <span className="text-xs font-bold text-slate-300">{completedTasks}/{totalTasks}</span>
                                <span className={`text-xs font-black ${STATUS_COLORS[project.status]} px-2 py-0.5 rounded-full border`}>{project.status}</span>
                            </div>

                            {/* Team Lead info */}
                            {project.teamLead && (
                                <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-2 rounded-xl">
                                    <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-black">
                                        {project.teamLead.name?.charAt(0)}
                                    </div>
                                    <span className="text-xs font-semibold text-slate-300">{project.teamLead.name}</span>
                                    <span className="text-[10px] text-slate-500">Lead</span>
                                </div>
                            )}

                            {isLeader && (
                                <button
                                    onClick={() => setIsTaskModalOpen(true)}
                                    className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-rose-900/40 flex items-center gap-2"
                                >
                                    <span>+ Add Task</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* KANBAN COLUMNS */}
                <div className="flex-1 overflow-x-auto p-6">
                    {loadingTasks ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="flex flex-col items-center gap-4">
                                <div className="w-10 h-10 rounded-full border-2 border-rose-500/30 border-t-rose-500 animate-spin" />
                                <p className="text-slate-500 text-sm font-semibold">Loading tasks...</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex gap-5 min-w-max h-full">
                            {COLS.map(col => {
                                const colTasks = tasksByCol(col);
                                const colConfig = TASK_STATUS_COLORS[col];
                                return (
                                    <div
                                        key={col}
                                        onDragOver={onDragOver}
                                        onDragLeave={onDragLeave}
                                        onDrop={e => onDrop(e, col)}
                                        className="w-72 flex flex-col bg-white/5 border border-white/10 rounded-2xl overflow-hidden transition-all"
                                    >
                                        {/* Column Header */}
                                        <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
                                            <div className="flex items-center gap-2.5">
                                                <div className={`w-2.5 h-2.5 rounded-full ${colConfig.bg}`} />
                                                <span className="font-black text-white text-sm">{col}</span>
                                            </div>
                                            <span className="text-[10px] font-black text-slate-500 bg-white/10 px-2 py-0.5 rounded-full">
                                                {colTasks.length}
                                            </span>
                                        </div>

                                        {/* Task Cards */}
                                        <div className="flex-1 overflow-y-auto p-3 space-y-3">
                                            {colTasks.map(task => {
                                                const dl = getDeadlineStatus(task.deadline);
                                                return (
                                                    <div
                                                        key={task._id}
                                                        draggable={isLeader}
                                                        onDragStart={() => onDragStart(task)}
                                                        className="bg-[#1a1a2e] border border-white/10 rounded-xl p-4 cursor-grab active:cursor-grabbing hover:border-rose-500/40 hover:shadow-lg hover:shadow-rose-900/20 transition-all group"
                                                    >
                                                        {/* Priority */}
                                                        <div className="flex items-center justify-between mb-2.5">
                                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.Medium}`}>
                                                                {task.priority || 'Medium'}
                                                            </span>
                                                            {isLeader && (
                                                                <button
                                                                    onClick={() => handleDeleteTask(task._id)}
                                                                    className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-rose-400 text-xs font-bold transition-all"
                                                                    title="Delete task"
                                                                >
                                                                    ✕
                                                                </button>
                                                            )}
                                                        </div>

                                                        <h4 className="font-bold text-white text-sm mb-1.5 leading-snug">{task.title}</h4>
                                                        {task.description && (
                                                            <p className="text-xs text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                                                        )}

                                                        {/* Assigned To */}
                                                        {task.assignedTo && (
                                                            <div className="flex items-center gap-2 mb-3">
                                                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white flex-shrink-0">
                                                                    {task.assignedTo.name?.charAt(0).toUpperCase() || '?'}
                                                                </div>
                                                                <span className="text-xs font-semibold text-slate-400 truncate">{task.assignedTo.name}</span>
                                                            </div>
                                                        )}

                                                        {/* Footer: Deadline + Move Status */}
                                                        <div className="flex items-center justify-between pt-2.5 border-t border-white/5">
                                                            <span className={`text-[10px] font-bold ${dl.cls}`}>📅 {dl.label}</span>
                                                            <select
                                                                value={task.status}
                                                                onChange={(e) => handleStatusChange(task._id, e.target.value)}
                                                                className="text-[10px] font-bold rounded-lg px-2 py-1 outline-none bg-white/10 text-slate-300 border border-white/10 hover:bg-white/15 cursor-pointer"
                                                                onClick={e => e.stopPropagation()}
                                                            >
                                                                {COLS.map(s => {
                                                                    // Members can't mark Completed
                                                                    if (s === 'Completed' && !isLeader) return null;
                                                                    return <option key={s} value={s}>{s}</option>;
                                                                })}
                                                            </select>
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {/* Empty State */}
                                            {colTasks.length === 0 && (
                                                <div className="h-24 flex items-center justify-center border border-dashed border-white/10 rounded-xl">
                                                    <span className="text-xs text-slate-600 font-bold">Drop tasks here</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            {/* CREATE TASK MODAL */}
            {isTaskModalOpen && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setIsTaskModalOpen(false)}>
                    <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="p-5 border-b border-white/10 flex justify-between items-center">
                            <h2 className="text-lg font-black text-white">New Task</h2>
                            <button onClick={() => setIsTaskModalOpen(false)} className="text-slate-500 hover:text-white font-bold text-xl leading-none transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleCreateTask} className="p-5 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Task Title *</label>
                                <input required type="text" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white placeholder-slate-600 focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none transition-all" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} placeholder="e.g. Design Login Page" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
                                <textarea className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white placeholder-slate-600 focus:ring-2 focus:ring-rose-500 focus:border-transparent outline-none h-20 resize-none transition-all" value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})} placeholder="Task details and requirements..." />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Assign To *</label>
                                    <select required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all" value={taskForm.assignedTo} onChange={e => setTaskForm({...taskForm, assignedTo: e.target.value})}>
                                        <option value="" className="bg-[#1a1a2e]">Select Member</option>
                                        {project.members?.map(emp => (
                                            <option key={emp._id} value={emp._id} className="bg-[#1a1a2e]">{emp.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Priority</label>
                                    <select className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all" value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}>
                                        <option value="Low" className="bg-[#1a1a2e]">Low</option>
                                        <option value="Medium" className="bg-[#1a1a2e]">Medium</option>
                                        <option value="High" className="bg-[#1a1a2e]">High</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Deadline</label>
                                <input type="date" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:ring-2 focus:ring-rose-500 outline-none transition-all" value={taskForm.deadline} onChange={e => setTaskForm({...taskForm, deadline: e.target.value})} />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" onClick={() => setIsTaskModalOpen(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-400 hover:text-white hover:bg-white/10 transition-all">Cancel</button>
                                <button type="submit" className="bg-rose-600 hover:bg-rose-500 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-rose-900/40">Create Task</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────
// ADMIN PROJECT LIST VIEW
// ─────────────────────────────────────────────────
function AdminProjectList({ projects, employees, isLoading, onCreateProject, onDeleteProject, onOpenKanban, form, setForm, isModalOpen, setIsModalOpen }) {
    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-start mb-8">
                <div>
                    <p className="text-xs font-black text-rose-400 uppercase tracking-widest">Project Management</p>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">Project Portfolios</h1>
                    <p className="text-sm text-slate-500 mt-1.5">{projects.length} project{projects.length !== 1 ? 's' : ''} across your organization</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-3 rounded-xl font-bold text-sm transition-all shadow-md shadow-rose-200 flex items-center gap-2"
                >
                    <span>+ New Project</span>
                </button>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                    <div className="w-10 h-10 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin" />
                    <p className="text-slate-400 text-sm font-semibold">Loading projects...</p>
                </div>
            ) : projects.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                    <span className="text-5xl mb-4">🗂️</span>
                    <p className="font-black text-slate-700 text-lg">No projects yet</p>
                    <p className="text-sm text-slate-400 mt-2">Create your first project and assign it to a team leader</p>
                    <button onClick={() => setIsModalOpen(true)} className="mt-5 bg-rose-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-rose-700 transition-all">
                        + Create Project
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {projects.map(proj => {
                        const dl = getDeadlineStatus(proj.deadline);
                        const statusCls = STATUS_COLORS[proj.status] || STATUS_COLORS['Not Started'];
                        return (
                            <div
                                key={proj._id}
                                onClick={() => onOpenKanban(proj)}
                                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group overflow-hidden relative"
                            >
                                {/* Status stripe */}
                                <div className={`absolute top-0 left-0 right-0 h-1 ${
                                    proj.status === 'Completed' ? 'bg-emerald-500' :
                                    proj.status === 'In Progress' ? 'bg-amber-500' :
                                    proj.status === 'On Hold' ? 'bg-rose-400' :
                                    proj.status === 'Review' ? 'bg-rose-500' : 'bg-slate-300'
                                }`} />

                                <div className="flex justify-between items-start mb-3 mt-1">
                                    <h3 className="font-black text-lg text-slate-800 leading-tight group-hover:text-rose-600 transition-colors pr-2">{proj.title}</h3>
                                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border whitespace-nowrap flex-shrink-0 ${statusCls}`}>{proj.status}</span>
                                </div>

                                <p className="text-sm text-slate-500 mb-4 line-clamp-2 min-h-[2.5rem]">{proj.description || 'No description provided.'}</p>

                                {/* Team Info */}
                                <div className="bg-slate-50 rounded-xl p-3 mb-4 border border-slate-100 space-y-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-full bg-rose-100 flex items-center justify-center text-xs font-black text-rose-600">
                                            {proj.teamLead?.name?.charAt(0) || '?'}
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide leading-none">Team Lead</p>
                                            <p className="text-xs font-bold text-slate-700">{proj.teamLead?.name || 'Unassigned'}</p>
                                        </div>
                                    </div>
                                    {proj.members?.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                            <div className="flex -space-x-2">
                                                {proj.members.slice(0, 4).map((m, i) => (
                                                    <div key={i} className="w-6 h-6 rounded-full bg-gradient-to-br from-rose-400 to-purple-500 flex items-center justify-center text-[9px] font-black text-white border border-white">
                                                        {m.name?.charAt(0)}
                                                    </div>
                                                ))}
                                                {proj.members.length > 4 && (
                                                    <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[9px] font-black text-slate-600 border border-white">
                                                        +{proj.members.length - 4}
                                                    </div>
                                                )}
                                            </div>
                                            <span className="text-[10px] font-semibold text-slate-500">{proj.members.length} member{proj.members.length !== 1 ? 's' : ''}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Footer */}
                                <div className="flex justify-between items-center" onClick={e => e.stopPropagation()}>
                                    <span className={`text-xs font-bold ${dl.cls}`}>📅 {dl.label}</span>
                                    <button
                                        onClick={() => onDeleteProject(proj._id)}
                                        className="text-rose-400 hover:text-rose-600 text-xs font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-all"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* CREATE PROJECT MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-rose-600 to-purple-600">
                            <div>
                                <h2 className="text-xl font-black text-white">Create New Project</h2>
                                <p className="text-rose-200 text-xs mt-0.5">Assign a project to your team</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-white/70 hover:text-white font-bold text-xl leading-none transition-colors">✕</button>
                        </div>
                        <form onSubmit={onCreateProject} className="p-6 overflow-y-auto flex-1 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Project Title *</label>
                                <input required type="text" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-rose-500 outline-none transition-all" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Q3 Marketing Campaign" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Description</label>
                                <textarea className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-rose-500 outline-none h-24 resize-none transition-all" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Project goals and scope..." />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Assign Team Lead</label>
                                    <select className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-rose-500 outline-none" value={form.teamLead} onChange={e => setForm({...form, teamLead: e.target.value})}>
                                        <option value="">Select Team Lead</option>
                                        {employees.map(emp => (
                                            <option key={emp._id} value={emp._id}>{emp.name} {emp.positionLevel ? `(${emp.positionLevel})` : ''}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Deadline</label>
                                    <input type="date" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-rose-500 outline-none" value={form.deadline} onChange={e => setForm({...form, deadline: e.target.value})} />
                                </div>
                            </div>
                            {/* Removed Team Members selection as per user request */}
                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-all">Cancel</button>
                                <button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-rose-200">Create Project →</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────
export default function ProjectsManagement() {
    const [projects, setProjects] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);

    const userRole = localStorage.getItem('userRole') || 'employee';
    const positionLevel = localStorage.getItem('userPositionLevel') || 'Team Member';
    const isAdmin = userRole === 'admin';
    const isHR = userRole === 'hr';
    const isLeader = positionLevel === 'Team Leader' || positionLevel === 'Team Lead' || positionLevel === 'Project Manager';

    const [form, setForm] = useState({
        title: '', description: '', department: '', teamLead: '', members: [], status: 'Not Started', deadline: ''
    });

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('authToken');
            const headers = { Authorization: `Bearer ${token}` };
            const [projRes, empRes] = await Promise.all([
                axios.get(`${API_BASE}/projects`, { headers }),
                axios.get(`${API_BASE}/projects/employees`, { headers })
            ]);
            setProjects(projRes.data);
            setEmployees(empRes.data);
        } catch (error) {
            toast.error('Failed to load project data.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleCreateProject = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('authToken');
            await axios.post(`${API_BASE}/projects`, form, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Project created and team notified!');
            setIsModalOpen(false);
            setForm({ title: '', description: '', department: '', teamLead: '', members: [], status: 'Not Started', deadline: '' });
            fetchData();
        } catch {
            toast.error('Error creating project.');
        }
    };

    const handleDeleteProject = async (projectId) => {
        if (!window.confirm('Delete this project and all its tasks?')) return;
        try {
            const token = localStorage.getItem('authToken');
            await axios.delete(`${API_BASE}/projects/${projectId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Project deleted.');
            fetchData();
        } catch {
            toast.error('Error deleting project.');
        }
    };

    const openKanban = (proj) => setSelectedProject(proj);
    const closeKanban = () => { setSelectedProject(null); fetchData(); };

    // ── KANBAN VIEW (for Team Leader / Member / HR in a project)
    if (selectedProject || (!isAdmin && !isHR)) {
        const proj = selectedProject || (projects.length > 0 ? projects[0] : null);

        // No projects yet for employee
        if (!proj) {
            return (
                <div className="min-h-screen flex bg-[#0f0f1a] font-sans" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <ToastContainer />
                    {userRole === 'hr' ? <HRSidebar activeModule="projects" /> : <EmployeeSidebar activeModule="projects" />}
                    <main className="flex-1 md:ml-64 flex flex-col items-center justify-center text-center p-8">
                        <span className="text-6xl mb-4">🗂️</span>
                        <h2 className="text-xl font-black text-white">No Projects Assigned</h2>
                        <p className="text-slate-500 text-sm mt-2">You haven't been assigned to any projects yet.</p>
                        <p className="text-slate-600 text-xs mt-1">Contact your admin or team lead.</p>
                    </main>
                </div>
            );
        }

        // If employee/hr without a selected project, show project picker first
        if (!selectedProject && (isHR || !isAdmin)) {
            return (
                <div className="min-h-screen flex bg-[#0f0f1a] font-sans" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <ToastContainer position="top-right" autoClose={3000} theme="dark" />
                    {isHR ? <HRSidebar activeModule="projects" /> : <EmployeeSidebar activeModule="projects" />}
                    <main className="flex-1 md:ml-64 p-6 overflow-y-auto">
                        <div className="max-w-5xl mx-auto">
                            <div className="mb-8">
                                <p className="text-xs font-black text-rose-400 uppercase tracking-widest">My Projects</p>
                                <h1 className="text-2xl font-black text-white tracking-tight mt-1">
                                    {isLeader ? 'Team Projects' : 'My Assigned Projects'}
                                </h1>
                                <p className="text-sm text-slate-500 mt-1">
                                    {isLeader ? 'Click a project to manage tasks for your team.' : 'Click a project to view and update your tasks.'}
                                </p>
                            </div>
                            {isLoading ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="w-10 h-10 rounded-full border-2 border-rose-500/30 border-t-rose-500 animate-spin" />
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {projects.map(proj => {
                                        const dl = getDeadlineStatus(proj.deadline);
                                        return (
                                            <div
                                                key={proj._id}
                                                onClick={() => openKanban(proj)}
                                                className="bg-white/5 border border-white/10 rounded-2xl p-5 cursor-pointer hover:border-rose-500/50 hover:bg-white/10 hover:-translate-y-1 transition-all group"
                                            >
                                                <div className="flex items-start justify-between mb-3">
                                                    <h3 className="font-black text-white text-lg group-hover:text-rose-300 transition-colors">{proj.title}</h3>
                                                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border whitespace-nowrap flex-shrink-0 ml-2 ${STATUS_COLORS[proj.status] || STATUS_COLORS['Not Started']}`}>{proj.status}</span>
                                                </div>
                                                <p className="text-sm text-slate-500 mb-4 line-clamp-2">{proj.description}</p>
                                                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                                                    <span>Lead: <span className="text-slate-300">{proj.teamLead?.name || 'Unassigned'}</span></span>
                                                    <span className={dl.cls}>📅 {dl.label}</span>
                                                </div>
                                                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                                                    <div className="flex -space-x-2">
                                                        {proj.members?.slice(0, 5).map((m, i) => (
                                                            <div key={i} className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white border-2 border-[#0f0f1a]">
                                                                {m.name?.charAt(0)}
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <span className="text-xs font-bold text-rose-400 group-hover:text-rose-300">Open Board →</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </main>
                </div>
            );
        }

        return (
            <KanbanBoard
                project={proj}
                userRole={userRole}
                positionLevel={positionLevel}
                onBack={isAdmin || isHR ? closeKanban : (() => setSelectedProject(null))}
            />
        );
    }

    // ── ADMIN LIST VIEW
    return (
        <div className="min-h-screen flex bg-[#f8fafc] font-sans">
            <ToastContainer position="top-right" autoClose={3000} />
            <AdminSidebar activeModule="projects" />
            <main className="flex-1 p-4 md:p-8 overflow-y-auto md:ml-64">
                <AdminProjectList
                    projects={projects}
                    employees={employees}
                    isLoading={isLoading}
                    onCreateProject={handleCreateProject}
                    onDeleteProject={handleDeleteProject}
                    onOpenKanban={openKanban}
                    form={form}
                    setForm={setForm}
                    isModalOpen={isModalOpen}
                    setIsModalOpen={setIsModalOpen}
                />
            </main>
        </div>
    );
}
