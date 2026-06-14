import { useEffect, useState } from 'react';
import EmployeeSidebar from '../components/EmployeeSidebar';

export default function EmployeeProjects() {
  const [loading, setLoading] = useState(true);
  const [myProjects, setMyProjects] = useState([]);
  const [projectsAsTL, setProjectsAsTL] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  
  // New Task Form State
  const [taskForm, setTaskForm] = useState({ projectId: '', taskName: '', description: '', assignedTo: '', deadline: '' });

  const fetchKanbanData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/employee/projects/kanban', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setMyProjects(data.myProjects || []);
        setProjectsAsTL(data.leadProjects || []);
        setAllTasks(data.tasks || []);
        setEmployees(data.employees || []);
      }
    } catch (err) {
      console.error("Error fetching Kanban data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKanbanData();
  }, []);

  const handleAssignTask = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/employee/tasks/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(taskForm)
      });
      const data = await res.json();
      if (data.success) {
        alert("Task successfully assigned and added to Kanban Board!");
        setTaskForm({ projectId: '', taskName: '', description: '', assignedTo: '', deadline: '' });
        fetchKanbanData(); // Refresh board
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred during task assignment.");
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`/api/employee/tasks/update-status/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        fetchKanbanData(); // Refresh positions on board
      }
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    { id: 'Pending', title: '📋 To Do / Pending', bgColor: 'bg-neutral-50/70', borderColor: 'border-t-neutral-400' },
    { id: 'In Progress', title: '⚡ In Progress', bgColor: 'bg-amber-50/40', borderColor: 'border-t-amber-500' },
    { id: 'Review', title: '👀 Review', bgColor: 'bg-rose-50/40', borderColor: 'border-t-rose-500' },
    { id: 'Completed', title: '✅ Completed', bgColor: 'bg-emerald-50/40', borderColor: 'border-t-emerald-500' }
  ];

  if (loading) return <div className="text-center p-20 text-gray-600 bg-white h-screen font-sans font-bold">Loading Kanban Workspace...</div>;

  return (
    <div className="min-h-screen flex bg-white text-gray-800 font-sans selection:bg-orange-500 selection:text-white">
      <EmployeeSidebar activeModule="projects" />
      
      <main className="flex-1 p-6 md:p-10 md:ml-64 bg-white space-y-8 overflow-y-auto scrollbar-thin scrollbar-thumb-black">
        
        {/* Header Layout */}
        <div className="border-b border-neutral-100 pb-5">
          <h1 className="text-3xl font-black tracking-tight uppercase text-black">Project Kanban Board</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Track actions, pipelines, and team sync status</p>
        </div>

        {/* 🏢 PROJECT DETAILS LIST */}
        <div className="space-y-4">
          <div className="border-b border-neutral-100 pb-2">
            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400">Assigned Team Projects</h3>
          </div>
          {myProjects.length === 0 ? (
            <div className="text-center py-10 bg-neutral-50 rounded-3xl border border-neutral-200">
              <span className="text-3xl block mb-2 opacity-50">💼</span>
              <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">No projects currently assigned to you or your team.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myProjects.map((proj) => (
                <div key={proj._id} className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4 hover:shadow-md transition-all duration-300">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-sm font-black text-black uppercase tracking-tight leading-tight">{proj.projectName || proj.title}</h3>
                      <span className="text-[9px] font-black uppercase text-orange-500 tracking-widest block mt-1">Status: {proj.status}</span>
                    </div>
                    <span className="text-[9px] font-mono font-black text-neutral-400 bg-neutral-50 border border-neutral-200 px-2 py-1 rounded">
                      Deadline: {proj.deadline ? new Date(proj.deadline).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  {proj.description && (
                    <p className="text-xs text-neutral-600 font-bold leading-relaxed">{proj.description}</p>
                  )}
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-neutral-100 text-[10px] font-bold text-neutral-500 uppercase">
                    <div>
                      <span className="block text-[8px] text-gray-400 font-black tracking-widest mb-0.5">Project Manager</span>
                      <span className="text-neutral-800 font-black">{proj.projectManager?.name || 'Admin / Higher Authority'}</span>
                    </div>
                    <div>
                      <span className="block text-[8px] text-gray-400 font-black tracking-widest mb-0.5">Team Leader</span>
                      <span className="text-neutral-800 font-black">{proj.teamLead?.name || 'Self'}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-neutral-100">
                    <span className="block text-[8px] text-gray-400 font-black uppercase tracking-widest mb-2">Team Members</span>
                    <div className="flex flex-wrap gap-2">
                      {proj.members && proj.members.length > 0 ? (
                        proj.members.map((member) => (
                          <div key={member._id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-50 border border-neutral-200/60 shadow-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                            <span className="text-[9px] font-black uppercase text-neutral-700 tracking-tight">{member.name}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-[9px] text-neutral-400 uppercase tracking-wider">No members assigned</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 🚀 INLINE CREATE TASK FORM (VISIBLE ONLY TO TEAM LEADERS) */}
        {projectsAsTL.length > 0 && (
          <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-4">
            <div className="border-b border-neutral-100 pb-3">
              <h3 className="text-xs font-black uppercase tracking-widest text-black">🚀 Create & Assign Task</h3>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Designate project milestones and tasks directly to members</p>
            </div>
            
            <form onSubmit={handleAssignTask} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-end">
              <div>
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-2">Select Project</label>
                <select 
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all text-black"
                  value={taskForm.projectId}
                  onChange={(e) => setTaskForm({...taskForm, projectId: e.target.value})}
                  required
                >
                  <option value="">-- Choose Project --</option>
                  {projectsAsTL.map(p => <option key={p._id} value={p._id}>{p.projectName || p.title}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-2">Task Title</label>
                <input 
                  type="text" 
                  placeholder="e.g., Build Auth System"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all text-black"
                  value={taskForm.taskName}
                  onChange={(e) => setTaskForm({...taskForm, taskName: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-2">Select Assignee</label>
                <select 
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all text-black"
                  value={taskForm.assignedTo}
                  onChange={(e) => setTaskForm({...taskForm, assignedTo: e.target.value})}
                  required
                >
                  <option value="">-- Choose Member --</option>
                  {employees.map(emp => (
                    <option key={emp._id} value={emp._id}>{emp.name} {emp.department ? `— ${emp.department}` : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-2">Deadline</label>
                <input 
                  type="date" 
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all text-black"
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({...taskForm, deadline: e.target.value})}
                  required
                />
              </div>

              <div>
                <button type="submit" className="w-full bg-black hover:bg-neutral-900 text-white font-black text-[9px] uppercase tracking-widest py-3 rounded-xl transition-all shadow-md active:scale-95">
                  Publish Task
                </button>
              </div>

              <div className="sm:col-span-2 md:col-span-5">
                <label className="block text-[9px] font-black uppercase text-gray-400 mb-2">Short Description</label>
                <input 
                  type="text"
                  placeholder="Provide task descriptions and scope..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all text-black"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                />
              </div>
            </form>
          </div>
        )}

        {/* 🏢 KANBAN BOARD SYSTEM */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          {columns.map((col) => {
            const columnTasks = allTasks.filter(t => t.status === col.id);
            return (
              <div key={col.id} className={`${col.bgColor} rounded-3xl border-t-4 ${col.borderColor} border border-neutral-200/80 p-5 flex flex-col max-h-[600px] shadow-sm`}>
                <div className="flex justify-between items-center mb-4 px-1">
                  <h3 className="text-xs font-black uppercase text-black tracking-widest">{col.title}</h3>
                  <span className="bg-white border border-neutral-200 text-black text-[9px] font-black px-2.5 py-0.5 rounded-full shadow-xs">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Scrollable Cards Wrapper */}
                <div className="space-y-3.5 overflow-y-auto pr-1 flex-1 min-h-[150px] scrollbar-thin scrollbar-thumb-neutral-200">
                  {columnTasks.length === 0 ? (
                    <div className="text-center py-10 text-[9px] font-black text-neutral-400 uppercase tracking-widest border-2 border-dashed border-neutral-200 rounded-2xl bg-white">
                      No Tasks
                    </div>
                  ) : (
                    columnTasks.map((task) => (
                      <div key={task._id} className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs hover:border-black transition-all space-y-4">
                        <div>
                          <span className="text-[8px] bg-neutral-50 text-neutral-500 font-mono px-2 py-0.5 rounded border border-neutral-200 uppercase font-black block w-fit tracking-wide">
                            {task.projectId?.projectName || "General"}
                          </span>
                          <h4 className="text-xs font-black text-black mt-2 leading-tight tracking-tight">{task.taskName}</h4>
                          {task.description && <p className="text-[10px] text-neutral-500 mt-1.5 font-bold leading-normal">{task.description}</p>}
                        </div>

                        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[8px] text-gray-400 font-black uppercase tracking-wider">
                          <span>To: <b className="text-neutral-800">{task.assignedTo}</b></span>
                          <span>By: <b className="text-neutral-600">TL</b></span>
                        </div>
                        
                        <div className="text-[8px] text-gray-400 font-black uppercase tracking-wider">
                          Deadline: <span className="text-rose-600 font-extrabold">{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'N/A'}</span>
                        </div>

                        {/* Status Mover Quick Actions */}
                        <div className="flex gap-1 pt-1 justify-end flex-wrap">
                          {task.status !== 'Pending' && (
                            <button onClick={() => updateTaskStatus(task._id, 'Pending')} className="text-[8px] bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded text-neutral-600 font-black uppercase tracking-widest transition-all">↩️ ToDo</button>
                          )}
                          {task.status !== 'In Progress' && (
                            <button onClick={() => updateTaskStatus(task._id, 'In Progress')} className="text-[8px] bg-amber-50 hover:bg-amber-100 text-amber-700 px-2.5 py-1 rounded font-black uppercase tracking-widest border border-amber-100 transition-all">⚡ Work</button>
                          )}
                          {task.status !== 'Review' && (
                            <button onClick={() => updateTaskStatus(task._id, 'Review')} className="text-[8px] bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 rounded font-black uppercase tracking-widest border border-rose-100 transition-all">👀 Review</button>
                          )}
                          {task.status !== 'Completed' && projectsAsTL.some(p => p._id === (task.projectId?._id || task.projectId)) && (
                            <button onClick={() => updateTaskStatus(task._id, 'Completed')} className="text-[8px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded font-black uppercase tracking-widest border border-emerald-100 transition-all">🎉 Done</button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}