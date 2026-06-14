import { useEffect, useState } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function TrainingManagement() {
    const [activeTab, setActiveTab] = useState('programs'); // programs, assignments, skills, analytics
    const [programs, setPrograms] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [skills, setSkills] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const token = localStorage.getItem('authToken');

    const [departments, setDepartments] = useState([]);
    const [trainingCategories, setTrainingCategories] = useState([]);
    const [skillSets, setSkillSets] = useState([]);
    const [showTrainingCatModal, setShowTrainingCatModal] = useState(false);
    const [showSkillSetModal, setShowSkillSetModal] = useState(false);
    const [newTrainingCatInput, setNewTrainingCatInput] = useState('');
    const [newSkillSetInput, setNewSkillSetInput] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchData();
        fetchEmployees();
        fetchDepartments();
        fetchTrainingCategories();
        fetchSkillSets();
    }, []);

    const defaultTrainingCats = [
        { name: 'Technical', companyId: null, isActive: true },
        { name: 'Soft Skills', companyId: null, isActive: true },
        { name: 'Compliance', companyId: null, isActive: true },
        { name: 'Leadership', companyId: null, isActive: true }
    ];

    async function fetchTrainingCategories() {
        try {
            const res = await fetch('/api/master-data?category=Training', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                const active = data.filter(item => item.isActive);
                const finalCats = active.length > 0 ? active : defaultTrainingCats;
                setTrainingCategories(finalCats);
                if (finalCats.length > 0) {
                    setProgramForm(prev => ({ ...prev, category: prev.category || finalCats[0].name }));
                }
            }
        } catch (err) {
            console.error(err);
        }
    }

    async function fetchSkillSets() {
        try {
            const res = await fetch('/api/master-data?category=Skill', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setSkillSets(data.filter(item => item.isActive));
            }
        } catch (err) {
            console.error(err);
        }
    }

    async function handleAddCategory(categoryType, nameInput, setInput, fetchFn, modalSetter) {
        const val = nameInput.trim();
        if (!val) return;
        
        setIsSaving(true);
        try {
            const res = await fetch('/api/master-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    category: categoryType,
                    name: val,
                    isActive: true
                })
            });
            if (res.ok) {
                toast.success(`${categoryType === 'Training' ? 'Training Category' : 'Skill Set'} added!`);
                setInput('');
                await fetchFn();
                modalSetter(false);
            } else {
                const errData = await res.json();
                throw new Error(errData.message || 'Failed to add');
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    }

    async function handleDeleteCategory(id, name, categoryType, list, fetchFn) {
        const catObj = list.find(c => c._id === id || c.name === name);
        const isGlobal = !catObj || !catObj.companyId;

        if (isGlobal) {
            if (!confirm(`Are you sure you want to remove this global ${categoryType === 'Training' ? 'category' : 'skill'}?`)) return;
            try {
                const res = await fetch('/api/master-data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                        category: categoryType,
                        name: name,
                        isActive: false
                    })
                });
                if (res.ok) {
                    toast.success('Removed successfully!');
                    await fetchFn();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to remove');
                }
            } catch (err) {
                toast.error(err.message);
            }
        } else {
            if (!confirm(`Are you sure you want to delete this custom ${categoryType === 'Training' ? 'category' : 'skill'}?`)) return;
            try {
                const res = await fetch(`/api/master-data/${id}`, {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    toast.success('Deleted successfully!');
                    await fetchFn();
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || 'Failed to delete');
                }
            } catch (err) {
                toast.error(err.message);
            }
        }
    }

    async function fetchData() {
        try {
            const [progRes, assignRes, skillsRes] = await Promise.all([
                fetch('/api/training/programs', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/training/assignments', { headers: { Authorization: `Bearer ${token}` } }),
                fetch('/api/training/skills', { headers: { Authorization: `Bearer ${token}` } })
            ]);

            if (progRes.ok) setPrograms(await progRes.json());
            if (assignRes.ok) setAssignments(await assignRes.json());
            if (skillsRes.ok) setSkills(await skillsRes.json());
        } catch (err) {
            toast.error('Failed to load training data');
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

    async function fetchDepartments() {
        try {
            const res = await fetch('/api/departments', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setDepartments(data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const [programForm, setProgramForm] = useState({
        title: '', category: 'Technical', mode: 'Online', startDate: '', endDate: '', trainer: '', status: 'Planned'
    });

    async function handleProgramSubmit(e) {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/training/programs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(programForm)
            });
            if (!res.ok) throw new Error('Failed to create training program');
            const newProgram = await res.json();
            setPrograms([...programs, newProgram]);
            setProgramForm({ title: '', category: 'Technical', mode: 'Online', startDate: '', endDate: '', trainer: '', status: 'Planned' });
            toast.success('Training Program created!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({ status: 'Assigned', effectivenessScore: '' });

    function startEdit(assignment) {
        setEditingId(assignment._id);
        setEditForm({
            status: assignment.status || 'Assigned',
            effectivenessScore: assignment.effectivenessScore || ''
        });
    }

    async function saveEdit(id) {
        try {
            const res = await fetch(`/api/training/assignments/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    status: editForm.status,
                    effectivenessScore: editForm.effectivenessScore ? Number(editForm.effectivenessScore) : null
                })
            });
            if (!res.ok) throw new Error('Failed to update assignment');
            toast.success('Assignment updated successfully!');
            setEditingId(null);
            fetchData();
        } catch (err) {
            toast.error(err.message);
        }
    }

    return (
        <div className="min-h-screen flex bg-neutral-50 text-black">
            <ToastContainer />
            <AdminSidebar />

            <main className="flex-1 px-4 py-6 md:px-8 md:py-10 overflow-y-auto md:ml-64">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Header Section */}
                    <section className="overflow-hidden rounded-[32px] bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-600 p-6 shadow-xl text-white">
                        <div className="grid gap-6 xl:grid-cols-[1.35fr,_0.65fr]">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-xs uppercase tracking-widest text-emerald-100">
                                    <span>🎓</span> Learning Hub
                                </div>
                                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Upskill Your Workforce</h1>
                                <p className="max-w-2xl text-emerald-50 text-lg">Manage training programs, assign courses, track certifications, and identify skill gaps.</p>
                            </div>
                            <div className="flex flex-col justify-center gap-4 sm:flex-row sm:items-center xl:flex-col">
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-emerald-100">Active Programs</p>
                                    <p className="mt-2 text-3xl font-black text-white">{programs.filter(p => p.status === 'Ongoing').length}</p>
                                </div>
                                <div className="rounded-2xl bg-white/10 p-4 text-center backdrop-blur-md">
                                    <p className="text-xs uppercase tracking-widest text-emerald-100">Total Assignments</p>
                                    <p className="mt-2 text-3xl font-black text-white">{assignments.length}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Navigation Tabs */}
                    <div className="flex gap-4 border-b border-neutral-200 pb-2">
                        {['programs', 'assignments', 'skills', 'analytics'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all rounded-full ${activeTab === tab
                                    ? 'bg-emerald-600 text-white shadow-md'
                                    : 'text-neutral-500 hover:bg-slate-200'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="space-y-6">
                        {activeTab === 'programs' && (
                            <div className="grid gap-6 lg:grid-cols-[1fr,_1.5fr]">
                                {/* Create Program Form */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-4">New Training Program</h2>
                                    <form onSubmit={handleProgramSubmit} className="space-y-4">
                                        <label className="block text-sm font-semibold text-black">
                                            Program Title
                                            <input
                                                type="text"
                                                required
                                                value={programForm.title}
                                                onChange={e => setProgramForm({ ...programForm, title: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="block text-sm font-semibold text-black">
                                                Category
                                                <select
                                                    value={programForm.category}
                                                    onChange={e => setProgramForm({ ...programForm, category: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    {trainingCategories.map(cat => (
                                                        <option key={cat._id || cat.name} value={cat.name}>{cat.name}</option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowTrainingCatModal(v => !v)}
                                                    className="mt-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-800 underline block"
                                                >
                                                    ⚙ Manage Categories
                                                </button>
                                            </label>
                                            <label className="block text-sm font-semibold text-black">
                                                Mode
                                                <select
                                                    value={programForm.mode}
                                                    onChange={e => setProgramForm({ ...programForm, mode: e.target.value })}
                                                    className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                                >
                                                    <option>Online</option>
                                                    <option>Offline</option>
                                                    <option>Hybrid</option>
                                                </select>
                                            </label>
                                        </div>
                                        <label className="block text-sm font-semibold text-black">
                                            Trainer Name
                                            <select
                                                required
                                                value={programForm.trainer}
                                                onChange={e => setProgramForm({ ...programForm, trainer: e.target.value })}
                                                className="mt-1 w-full rounded-2xl border border-neutral-200 px-4 py-2 outline-none"
                                            >
                                                <option value="">Select Trainer</option>
                                                {employees.map(emp => (
                                                    <option key={emp._id} value={emp.name}>
                                                        {emp.name} ({emp.department || 'N/A'})
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="w-full rounded-full bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                                        >
                                            {isLoading ? 'Saving...' : 'Create Program'}
                                        </button>
                                    </form>
                                </div>

                                {/* Programs List */}
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-4">Training Directory</h2>
                                    <div className="space-y-4">
                                        {programs.length === 0 ? (
                                            <p className="text-sm text-neutral-500">No training programs available.</p>
                                        ) : (
                                            programs.map(prog => (
                                                <div key={prog._id} className="flex items-center justify-between rounded-2xl border border-neutral-100 bg-neutral-50 p-4">
                                                    <div>
                                                        <h3 className="font-bold text-black">{prog.title}</h3>
                                                        <p className="text-xs text-neutral-500 mt-1">
                                                            {prog.category} • {prog.mode}
                                                        </p>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${prog.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-700' :
                                                            prog.status === 'Planned' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-black'
                                                        }`}>
                                                        {prog.status}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'assignments' && (
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                <h2 className="text-xl font-black text-black mb-6">Employee Assignments</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-neutral-600">
                                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-3 rounded-tl-xl">Employee</th>
                                                <th className="px-4 py-3">Program</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3">Score</th>
                                                <th className="px-4 py-3 rounded-tr-xl">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {assignments.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="px-4 py-6 text-center text-neutral-500">No assignments found.</td>
                                                </tr>
                                            ) : (
                                                assignments.map(assignment => (
                                                    <tr key={assignment._id} className="border-b border-neutral-100 hover:bg-neutral-50/50">
                                                        <td className="px-4 py-3 font-medium text-black">{assignment.employee?.name || 'Unknown'}</td>
                                                        <td className="px-4 py-3">{assignment.trainingProgram?.title || '-'}</td>
                                                        <td className="px-4 py-3">
                                                            {editingId === assignment._id ? (
                                                                <select
                                                                    value={editForm.status}
                                                                    onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                                                                    className="border rounded px-2 py-1 text-sm bg-white"
                                                                >
                                                                    <option value="Assigned">Assigned</option>
                                                                    <option value="In Progress">In Progress</option>
                                                                    <option value="Completed">Completed</option>
                                                                    <option value="Failed">Failed</option>
                                                                    <option value="Dropped">Dropped</option>
                                                                </select>
                                                            ) : (
                                                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                                                    assignment.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                                                                    assignment.status === 'Failed' ? 'bg-rose-100 text-rose-700' :
                                                                    assignment.status === 'Dropped' ? 'bg-neutral-50 text-neutral-600' : 'bg-rose-100 text-rose-700'
                                                                }`}>
                                                                    {assignment.status}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 font-bold">
                                                            {editingId === assignment._id ? (
                                                                <select
                                                                    value={editForm.effectivenessScore}
                                                                    onChange={e => setEditForm({ ...editForm, effectivenessScore: e.target.value })}
                                                                    className="border rounded px-2 py-1 text-sm bg-white font-bold"
                                                                >
                                                                    <option value="">N/A</option>
                                                                    <option value="1">1/5</option>
                                                                    <option value="2">2/5</option>
                                                                    <option value="3">3/5</option>
                                                                    <option value="4">4/5</option>
                                                                    <option value="5">5/5</option>
                                                                </select>
                                                            ) : (
                                                                assignment.effectivenessScore ? `${assignment.effectivenessScore}/5` : 'N/A'
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {editingId === assignment._id ? (
                                                                <div className="flex gap-2">
                                                                    <button onClick={() => saveEdit(assignment._id)} className="bg-emerald-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-emerald-700">Save</button>
                                                                    <button onClick={() => setEditingId(null)} className="bg-slate-200 text-black px-3 py-1 rounded text-xs font-bold hover:bg-slate-300">Cancel</button>
                                                                </div>
                                                            ) : (
                                                                <button onClick={() => startEdit(assignment)} className="bg-rose-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-rose-800 transition">Update</button>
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

                        {activeTab === 'skills' && (
                            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-black text-black">Skill Gap Analysis</h2>
                                    <button 
                                        onClick={() => setShowSkillSetModal(true)} 
                                        className="text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg font-bold border border-emerald-100 transition hover:bg-emerald-100"
                                    >
                                        ⚙ Manage Skill Sets
                                    </button>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {skills.length === 0 ? (
                                        <p className="text-sm text-neutral-500 col-span-full">No skill data available.</p>
                                    ) : (
                                        skills.map(skill => (
                                            <div key={skill._id} className="rounded-2xl border border-neutral-200 p-4 shadow-sm">
                                                <div className="flex justify-between items-start">
                                                    <h3 className="font-bold text-black">{skill.employee?.name}</h3>
                                                    {skill.gapIdentified && (
                                                        <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded">Gap Identified</span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-neutral-600 mt-2">Skill: {skill.skillName}</p>
                                                <p className="text-sm text-neutral-600">Proficiency: <span className="font-semibold">{skill.proficiencyLevel}</span></p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'analytics' && (
                            <div className="grid gap-6 md:grid-cols-2">
                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg text-center flex flex-col justify-center items-center h-full">
                                    <h2 className="text-xl font-black text-black mb-2">Overall Training Effectiveness</h2>
                                    <p className="text-sm text-neutral-500 mb-6">Aggregated from post-training feedback scores</p>
                                    
                                    {(() => {
                                        const scoredAssignments = assignments.filter(a => a.effectivenessScore);
                                        if (scoredAssignments.length === 0) {
                                            return <p className="text-lg font-bold text-neutral-400 p-8 border-2 border-dashed border-neutral-200 rounded-full w-48 h-48 flex items-center justify-center">N/A</p>;
                                        }
                                        const avgScore = (scoredAssignments.reduce((acc, curr) => acc + curr.effectivenessScore, 0) / scoredAssignments.length).toFixed(1);
                                        const percentage = (avgScore / 5) * 100;
                                        return (
                                            <div className="relative w-48 h-48 flex items-center justify-center rounded-full border-8 border-neutral-100">
                                                <div className="absolute inset-0 border-8 border-emerald-500 rounded-full" style={{ clipPath: `polygon(0 0, 100% 0, 100% ${percentage}%, 0 ${percentage}%)` }}></div>
                                                <div className="z-10 flex flex-col items-center">
                                                    <span className="text-5xl font-black text-emerald-600">{avgScore}</span>
                                                    <span className="text-sm font-bold text-neutral-400 mt-1">out of 5</span>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>

                                <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-lg">
                                    <h2 className="text-xl font-black text-black mb-6">Program-wise Scores</h2>
                                    <div className="space-y-4">
                                        {(() => {
                                            const programScores = {};
                                            assignments.forEach(a => {
                                                if (a.effectivenessScore && a.trainingProgram?.title) {
                                                    const title = a.trainingProgram.title;
                                                    if (!programScores[title]) programScores[title] = { total: 0, count: 0 };
                                                    programScores[title].total += a.effectivenessScore;
                                                    programScores[title].count += 1;
                                                }
                                            });
                                            const entries = Object.entries(programScores);
                                            if (entries.length === 0) return <p className="text-sm text-neutral-500">No program scores available.</p>;

                                            return entries.map(([title, stats], i) => {
                                                const avg = (stats.total / stats.count).toFixed(1);
                                                return (
                                                    <div key={i} className="space-y-1">
                                                        <div className="flex justify-between text-sm font-bold text-black">
                                                            <span>{title}</span>
                                                            <span className="text-emerald-600">{avg} / 5</span>
                                                        </div>
                                                        <div className="w-full bg-neutral-50 rounded-full h-3 overflow-hidden shadow-inner">
                                                            <div className="bg-emerald-500 h-3 rounded-full" style={{ width: `${(avg / 5) * 100}%` }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Training Category Manager Modal */}
            {showTrainingCatModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            type="button"
                            onClick={() => setShowTrainingCatModal(false)}
                            className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 font-bold text-lg"
                        >✕</button>
                        <div className="flex flex-col gap-2 mb-4">
                            <h3 className="text-lg font-black text-black">⚙ Manage Training Categories</h3>
                            <div className="flex flex-wrap gap-3 text-[10px] font-bold">
                                <span className="flex items-center gap-1 text-emerald-600"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>Super Admin Default</span>
                                <span className="flex items-center gap-1 text-neutral-500"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Custom</span>
                            </div>
                        </div>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {trainingCategories.map((catObj, idx) => {
                                const isGlobal = !catObj.companyId;
                                return (
                                    <div key={catObj._id || idx} className={`flex items-center justify-between rounded-xl px-3 py-2 border ${isGlobal ? 'bg-emerald-50/50 border-emerald-100' : 'bg-amber-50/50 border-amber-100'}`}>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ${isGlobal ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-700'}`}>
                                                {isGlobal ? '🌐 Global' : '✦ Custom'}
                                            </span>
                                            <span className="text-sm font-semibold text-black">{catObj.name}</span>
                                        </div>
                                        <button
                                            type="button"
                                            title={isGlobal ? "Remove global category for your company" : "Remove custom category"}
                                            onClick={() => handleDeleteCategory(catObj._id, catObj.name, 'Training', trainingCategories, fetchTrainingCategories)}
                                            className="text-red-400 hover:text-red-600 text-xs font-black ml-2"
                                        >✕</button>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-[10px] text-neutral-400 font-medium mt-2 mb-3">
                            🌐 Global categories come from Super Admin. You can add your own custom categories or remove your custom/global ones.
                        </p>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            handleAddCategory('Training', newTrainingCatInput, setNewTrainingCatInput, fetchTrainingCategories, setShowTrainingCatModal);
                        }} className="flex gap-2">
                            <input
                                type="text"
                                value={newTrainingCatInput}
                                onChange={e => setNewTrainingCatInput(e.target.value)}
                                placeholder="Add custom category..."
                                className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 bg-neutral-50 focus:bg-white"
                            />
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50"
                            >
                                {isSaving ? 'Adding...' : '+ Add'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Skill Sets Manager Modal */}
            {showSkillSetModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            type="button"
                            onClick={() => setShowSkillSetModal(false)}
                            className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 font-bold text-lg"
                        >✕</button>
                        <div className="flex flex-col gap-2 mb-4">
                            <h3 className="text-lg font-black text-black">⚙ Manage Skill Sets</h3>
                            <div className="flex flex-wrap gap-3 text-[10px] font-bold">
                                <span className="flex items-center gap-1 text-emerald-600"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>Super Admin Default</span>
                                <span className="flex items-center gap-1 text-neutral-500"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Custom</span>
                            </div>
                        </div>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {skillSets.map((catObj, idx) => {
                                const isGlobal = !catObj.companyId;
                                return (
                                    <div key={catObj._id || idx} className={`flex items-center justify-between rounded-xl px-3 py-2 border ${isGlobal ? 'bg-emerald-50/50 border-emerald-100' : 'bg-amber-50/50 border-amber-100'}`}>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ${isGlobal ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-700'}`}>
                                                {isGlobal ? '🌐 Global' : '✦ Custom'}
                                            </span>
                                            <span className="text-sm font-semibold text-black">{catObj.name}</span>
                                        </div>
                                        <button
                                            type="button"
                                            title={isGlobal ? "Remove global skill for your company" : "Remove custom skill"}
                                            onClick={() => handleDeleteCategory(catObj._id, catObj.name, 'Skill', skillSets, fetchSkillSets)}
                                            className="text-red-400 hover:text-red-600 text-xs font-black ml-2"
                                        >✕</button>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-[10px] text-neutral-400 font-medium mt-2 mb-3">
                            🌐 Global skill sets come from Super Admin. You can add your own custom skills or remove your custom/global ones.
                        </p>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            handleAddCategory('Skill', newSkillSetInput, setNewSkillSetInput, fetchSkillSets, setShowSkillSetModal);
                        }} className="flex gap-2">
                            <input
                                type="text"
                                value={newSkillSetInput}
                                onChange={e => setNewSkillSetInput(e.target.value)}
                                placeholder="Add custom skill..."
                                className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 bg-neutral-50 focus:bg-white"
                            />
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50"
                            >
                                {isSaving ? 'Adding...' : '+ Add'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
