import { useState, useEffect } from 'react';
import EmployeeSidebar from '@/components/EmployeeSidebar';
import NotificationBell from '@/components/NotificationBell';

const BASE_SALARY = 75000;
const EXPECTED_HOURS_PER_DAY = 8;
const TOTAL_WORKING_DAYS_MONTH = 22;
const EXPECTED_TOTAL_HOURS = TOTAL_WORKING_DAYS_MONTH * EXPECTED_HOURS_PER_DAY;

export default function EmployeeDashboard() {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [todayStatus, setTodayStatus] = useState(null);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [weeklyHours, setWeeklyHours] = useState([]);
  const [overtimeHistory, setOvertimeHistory] = useState([]);
  const [empData, setEmpData] = useState(null);
  
  // New features state
  const [eventsData, setEventsData] = useState({ birthdaysAndAnniversaries: [], holidays: [], activityFeed: [] });
  const [teamMembers, setTeamMembers] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  
  const token = localStorage.getItem('authToken');

  const [currentTime, setCurrentTime] = useState(() => 
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const [attendanceSummary, setAttendanceSummary] = useState({
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    totalHoursWorked: 0,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Fetch Live Attendance Status
  useEffect(() => {
    async function checkPunchStatus() {
      try {
        if (!token) return;
        const res = await fetch('/api/attendance/status', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setIsCheckedIn(data.isCheckedIn || false);
          setTodayStatus(data.todayStatus || null);
          
          const checkInLog = data.todaysLogs?.find(l => l.type === 'Check-In');
          const checkOutLog = data.todaysLogs?.find(l => l.type === 'Check-Out');
          
          if (checkInLog) setCheckInTime(checkInLog.time);
          if (checkOutLog) setCheckOutTime(checkOutLog.time);

          if (data.monthlyLedger && data.monthlyLedger.length > 0) {
            let totalHours = 0;
            let totalPresent = 0;
            let totalLate = 0;
            let totalAbsent = 0;

            data.monthlyLedger.forEach(r => {
              if (r.status === 'Absent') {
                totalAbsent++;
              } else {
                totalPresent++;
                if (r.status === 'Late') totalLate++;
                totalHours += r.hours > 0 ? r.hours : 8; 
              }
            });
            
            setAttendanceSummary({
              presentDays: totalPresent,
              absentDays: totalAbsent,
              lateDays: totalLate,
              totalHoursWorked: totalHours
            });
          }
        }
      } catch (err) {
        console.error("Failed to connect to /api/attendance/status:", err);
      }
    }
    checkPunchStatus();
  }, [token]);

  // 2. Fetch Employee Profile (includes leave balances)
  useEffect(() => {
    const fetchEmpProfile = async () => {
      try {
        if (!token) return;
        const res = await fetch('/api/employees/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setEmpData(data.employee || data);
        }
      } catch (err) {
        console.error('Profile fetch error:', err);
      }
    };
    fetchEmpProfile();
  }, [token]);

  // 3. Fetch Metrics & Chart Data (With Smart Fallback Bars Logic)
  useEffect(() => {
    async function fetchMetrics() {
      try {
        if (!token) return;
        const res = await fetch('/api/dashboard/employee-metrics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          
          let parsedOvertime = [];
          if (data.overtimeHistory) {
            parsedOvertime = data.overtimeHistory.map(h => ({
              id: h.id || h._id,
              date: h.date,
              hoursLogged: h.hours || 0,
              description: h.reason || 'Extra hours logged',
              status: h.status || 'Approved'
            }));
            setOvertimeHistory(parsedOvertime);
          }

          if (data.weeklyHours) {
            setWeeklyHours(data.weeklyHours.map(d => {
              let hoursLogged = d.hours || (d.regular || 0) + (d.overtime || 0);
              
              if (!hoursLogged || hoursLogged === 0) {
                const matchOT = parsedOvertime.find(o => o.date.includes(d.day) || new Date(o.date).toLocaleDateString('en-US', {weekday: 'short'}) === d.day);
                hoursLogged = matchOT ? (8 + matchOT.hoursLogged) : 8;
              }

              return {
                day: d.day,
                hours: hoursLogged,
                status: hoursLogged > 8 ? "Overtime" : "Present"
              };
            }));
          }
        }
      } catch (err) {
        console.error("Metrics fetch error:", err);
      }
    }
    fetchMetrics();
  }, [token]);

  // 4. Fetch New Dashboard Layout Sections
  useEffect(() => {
    if (!token) return;
    const fetchNewData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [eventsRes, teamRes, payslipsRes, tasksRes] = await Promise.all([
          fetch('/api/dashboard/events', { headers }),
          fetch('/api/employees/my-team', { headers }),
          fetch('/api/payroll/my-payslips', { headers }),
          fetch('/api/tasks/my-tasks', { headers })
        ]);

        if (eventsRes.ok) setEventsData(await eventsRes.json());
        if (teamRes.ok) setTeamMembers(await teamRes.json());
        if (payslipsRes.ok) setPayslips(await payslipsRes.json());
        if (tasksRes.ok) setPendingTasks(await tasksRes.json());
      } catch (err) {
        console.error("Error fetching employee dashboard features:", err);
      }
    };
    fetchNewData();
  }, [token]);

  // 5. Punch Handler
  const handleCheckInToggle = async () => {
    try {
      if (!token) return alert("Session expired. Please login again.");
      const endpoint = !isCheckedIn ? '/api/attendance/clock-in' : '/api/attendance/clock-out';
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ source: 'Web' })
      });

      if (res.ok) {
        const data = await res.json();
        alert(data.message || "Status synced successfully!");
        window.location.reload(); 
      } else {
        const errData = await res.json();
        alert(errData.message || "Action failed.");
      }
    } catch (err) {
      console.error("Network Link Error during punch:", err);
      alert("Network link failed.");
    }
  };

  const hourlyRate = BASE_SALARY / EXPECTED_TOTAL_HOURS;
  const overtimeMultiplierRate = hourlyRate * 1.5; 
  const calculatedSalaryAmount = attendanceSummary.totalHoursWorked * hourlyRate;
  
  const totalOvertimeHours = overtimeHistory
    .filter(item => item.status === "Approved")
    .reduce((sum, item) => sum + item.hoursLogged, 0);

  const overtimeEarnings = totalOvertimeHours * overtimeMultiplierRate;
  const finalPaycheckEstimate = calculatedSalaryAmount + overtimeEarnings;

  // Format Helper
  const formatDateStr = (dStr) => {
    try {
      return new Date(dStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dStr;
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f8fafc] font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <EmployeeSidebar activeModule="dashboard" />
      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 md:ml-64 bg-[#f8fafc]">
        
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-gray-200/80 pb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-black tracking-tight">
              Welcome back, <span className="relative inline-block after:content-[''] after:absolute after:bottom-1 after:left-0 after:w-full after:h-2 after:bg-orange-500/10 after:-z-10 text-orange-600">
                {empData?.name ? empData.name.split(' ')[0] : 'Employee'}! 👋
              </span>
            </h1>
            <p className="text-xs md:text-sm text-gray-500 mt-1.5 font-bold tracking-wider uppercase">
              {empData?.positionLevel || 'Staff'} • {empData?.department || 'Operations'}
            </p>
          </div>
          
          <div className="flex items-center gap-4 bg-white p-2.5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="text-right hidden sm:block border-r border-gray-200 pr-4 pl-2 font-mono">
              <span className="block text-sm font-black text-black tracking-wide">{currentTime || "00:00:00"}</span>
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block -mt-0.5">Live Clock</span>
            </div>
            <button
              onClick={handleCheckInToggle}
              className={`relative overflow-hidden px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 shadow-xs ${
                isCheckedIn ? 'bg-black text-white' : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white'
              }`}
            >
              <span>{isCheckedIn ? "🛑 Check-Out" : "🚀 Check-In"}</span>
            </button>
            <div className="pl-2 border-l border-gray-200">
              <NotificationBell />
            </div>
          </div>
        </div>

        {/* Bento Grid Row 1: Status & Leave Balances */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Attendance Status */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Today's Attendance Status</span>
              <div className="flex items-center gap-2.5">
                <span className={`w-3.5 h-3.5 rounded-full ${
                  isCheckedIn 
                    ? (todayStatus === 'Late' ? 'bg-rose-500 animate-ping' : 'bg-orange-500 animate-ping') 
                    : 'bg-slate-400'
                }`} />
                <span className="text-xl font-black text-black tracking-tight">
                  {isCheckedIn ? "Active Duty" : "Offline / Shift Not Started"}
                </span>
                {isCheckedIn && todayStatus === 'Late' && (
                  <span className="bg-rose-100 text-rose-700 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-rose-200 animate-pulse">
                    Late
                  </span>
                )}
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <span>Punch In: <b className="text-black">{checkInTime || "--:--"}</b></span>
              <span>Punch Out: <b className="text-black">{checkOutTime || "--:--"}</b></span>
            </div>
          </div>

          {/* Card 2: Leave Balance Summary */}
          <div 
            onClick={() => window.location.href = '/employee/leave'}
            className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs lg:col-span-2 cursor-pointer hover:border-orange-500/50 hover:shadow-md transition-all duration-300 group"
          >
            <span className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-4 group-hover:text-orange-600 transition-colors">Leave Balance Summary</span>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-center">
                <span className="block text-[10px] font-black text-emerald-800 uppercase tracking-wider mb-1">Casual Leave</span>
                <span className="text-2xl font-black text-emerald-950">{empData?.leaveBalances?.casual ?? 12}</span>
                <span className="block text-[9px] text-emerald-600/80 font-bold uppercase mt-1">Days Avail</span>
              </div>
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl text-center">
                <span className="block text-[10px] font-black text-rose-800 uppercase tracking-wider mb-1">Medical Leave</span>
                <span className="text-2xl font-black text-rose-950">{empData?.leaveBalances?.medical ?? 10}</span>
                <span className="block text-[9px] text-rose-600/80 font-bold uppercase mt-1">Days Avail</span>
              </div>
              <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl text-center">
                <span className="block text-[10px] font-black text-rose-800 uppercase tracking-wider mb-1">Paid Leave</span>
                <span className="text-2xl font-black text-rose-950">{empData?.leaveBalances?.paid ?? 15}</span>
                <span className="block text-[9px] text-rose-600/80 font-bold uppercase mt-1">Days Avail</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bento Grid Row 2: Secondary Sections */}
        <div className={`grid grid-cols-1 ${teamMembers.length > 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6`}>
          {/* Card A: Pending Tasks / Approvals */}
          {teamMembers.length > 0 && (
            <div 
              onClick={() => window.location.href = '/employee/projects'}
              className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs flex flex-col justify-between cursor-pointer hover:border-orange-500/50 hover:shadow-md transition-all duration-300 group"
            >
              <div>
                <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4 group-hover:text-orange-600 transition-colors">💼 Pending Tasks & Projects</h3>
                <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
                  {pendingTasks.filter(t => t.status === 'Pending').length === 0 ? (
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center py-10">No pending tasks assigned!</p>
                  ) : (
                    pendingTasks.filter(t => t.status === 'Pending').slice(0, 4).map((task) => (
                      <div key={task._id} className="p-3 bg-slate-50 border border-gray-100 rounded-xl flex justify-between items-start">
                        <div className="min-w-0">
                          <span className="block text-[11px] font-black text-gray-800 tracking-tight truncate">{task.title || task.taskName}</span>
                          <span className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">{task.project?.name || task.projectId?.projectName || "Task"}</span>
                        </div>
                        <span className={`px-2 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-md ${
                          task.priority === 'High' ? 'bg-red-100 text-red-700' :
                          task.priority === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                        }`}>{task.priority || 'Medium'}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              {pendingTasks.filter(t => t.status === 'Pending').length > 4 && (
                <button className="text-[10px] font-black text-orange-600 hover:text-orange-700 uppercase tracking-widest mt-4 w-full text-center hover:underline">
                  View All Assigned Tasks →
                </button>
              )}
            </div>
          )}

          {/* Card B: Upcoming Holidays */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs">
            <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">📅 Upcoming Holidays</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {eventsData.holidays.length === 0 ? (
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center py-10">No upcoming holidays scheduled.</p>
              ) : (
                eventsData.holidays.slice(0, 4).map((h, i) => (
                  <div key={i} className="flex justify-between items-center p-2.5 border-b border-slate-50 last:border-b-0">
                    <div>
                      <span className="block text-[11px] font-black text-gray-800 tracking-tight">{h.name}</span>
                      <span className="block text-[9px] font-bold text-gray-400 uppercase mt-0.5 tracking-wider font-mono">{formatDateStr(h.date)}</span>
                    </div>
                    <span className="text-[9px] font-black text-orange-700 bg-orange-100/80 px-2.5 py-1 rounded-md uppercase tracking-wider">Holiday</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card C: Announcement Feed */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs">
            <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">📢 Announcements & Activity</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {eventsData.activityFeed.length === 0 ? (
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center py-10">No active announcements.</p>
              ) : (
                eventsData.activityFeed.slice(0, 4).map((act, i) => (
                  <div key={i} className="p-3 bg-neutral-50 border border-neutral-100 rounded-2xl flex flex-col gap-1.5">
                    <span className="text-[11px] font-black text-black tracking-tight leading-tight">{act.title}</span>
                    <span className="text-[9px] font-bold text-gray-400 uppercase font-mono">{(act.message || '').substring(0, 50)}...</span>
                    <span className="text-[8px] font-black text-gray-400 uppercase tracking-wider text-right">{act.timeAgo || "just now"}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bento Grid Row 3: Coworkers & Paycheck details */}
        <div className={`grid grid-cols-1 ${teamMembers.length > 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-1'} gap-6`}>
          {/* Card I: My Team View */}
          {teamMembers.length > 0 && (
            <div 
              onClick={() => window.location.href = '/employee/projects'}
              className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs lg:col-span-2 cursor-pointer hover:border-orange-500/50 hover:shadow-md transition-all duration-300 group"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-black text-black uppercase tracking-widest group-hover:text-orange-600 transition-colors">
                  👥 My Team {teamMembers.find(m => m.isLeader) ? `(Leader: ${teamMembers.find(m => m.isLeader).name})` : (teamMembers.some(m => m.isReport) ? `(Leader: ${empData?.name || ''} - You)` : '')}
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-72 overflow-y-auto pr-1">
                {teamMembers.map((member) => (
                  <div key={member._id} className={`p-3 border rounded-2xl flex items-center gap-3 bg-neutral-50 ${member.isLeader ? 'border-orange-200 bg-orange-50/20' : 'border-gray-100'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-black shrink-0 overflow-hidden ${
                      member.isLeader ? 'bg-orange-600 text-white' : 'bg-orange-600/10 text-orange-600'
                    }`}>
                      {member.profilePhoto ? (
                        <img src={member.profilePhoto} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        member.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-black text-gray-800 leading-tight truncate">
                        {member.name} {member.isLeader && '👑'}
                      </span>
                      <span className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider truncate mt-0.5">
                        {member.isLeader ? 'Team Leader' : (member.positionLevel || 'Member')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Card II: Birthdays & Anniversaries */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs">
            <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">🎂 Birthdays & Celebrations</h3>
            <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
              {eventsData.birthdaysAndAnniversaries.length === 0 ? (
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center py-10">No birthdays celebrating this month.</p>
              ) : (
                eventsData.birthdaysAndAnniversaries.map((person, i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-orange-50/50 border border-orange-100/50 rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base">🎉</span>
                      <div className="min-w-0">
                        <span className="block text-[11px] font-black text-gray-800 leading-none truncate">{person.name}</span>
                        <span className="block text-[9px] font-bold text-gray-400 uppercase mt-0.5">{person.type || 'Birthday'}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black font-mono text-orange-700 bg-orange-100/80 px-2 py-0.5 rounded-md">{person.date}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Payslips & Hours */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Payslips */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs lg:col-span-2">
            <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">💰 Recent Payslips</h3>
            <div className="overflow-x-auto rounded-xl border border-neutral-100">
              <table className="w-full text-left text-[10px] uppercase tracking-wider">
                <thead>
                  <tr className="border-b bg-neutral-50 text-black font-black">
                    <th className="p-4">Billing Month</th>
                    <th className="p-4">Contract Rate</th>
                    <th className="p-4">Paid Base</th>
                    <th className="p-4">Net Payout</th>
                    <th className="p-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-bold text-neutral-600">
                  {payslips.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-gray-400 italic font-semibold">No processed payslips found.</td>
                    </tr>
                  ) : (
                    payslips.slice(0, 3).map((slip) => (
                      <tr key={slip._id} className="hover:bg-neutral-50/40">
                        <td className="p-4 font-black text-black">{slip.month}</td>
                        <td className="p-4 font-mono">${slip.basicSalary?.toLocaleString()}</td>
                        <td className="p-4 font-mono">${slip.allowances?.toLocaleString() || 0}</td>
                        <td className="p-4 font-mono font-black text-black">${slip.netSalary?.toLocaleString()}</td>
                        <td className="p-4 text-right">
                          <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-black rounded-lg">
                            {slip.status || 'Paid'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Pay Estimate (Legacy hours details) */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">Paycheck Accruals</h3>
              <div className="space-y-3 text-[10px] font-black uppercase tracking-wider">
                <div className="flex justify-between border-b pb-2 text-gray-400">
                  <span>Regular Rate Pay</span>
                  <span className="text-black font-mono">${calculatedSalaryAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-b pb-2 text-gray-400">
                  <span>Overtime Earnings ({totalOvertimeHours.toFixed(2)}h)</span>
                  <span className="text-orange-500 font-mono">+${overtimeEarnings.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
            <div className="bg-black p-4 rounded-2xl text-white mt-6">
              <span className="block text-[8px] uppercase font-black text-neutral-400 mb-1.5">Accrued paycheck estimate</span>
              <span className="text-2xl font-mono font-black block text-orange-500">${finalPaycheckEstimate.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}