import { useState, useEffect } from 'react';
import EmployeeSidebar from '@/components/EmployeeSidebar';
// ✅ IMPORT TOASTIFY HOOKS FOR MODERN NOTIFICATIONS
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function LeaveApplicationPage() {
  // 🔧 CHANGED: Strictly tracking used days from approved history dynamically
  const [balances, setBalances] = useState({
    casual: { used: 0 },
    medical: { used: 0 },
    earned: { used: 0 },
    paid: { used: 0 }
  });
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [userRole, setUserRole] = useState('employee');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState([]);

  // Form inputs staging loops (Original Exact Strings Restoration)
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const fetchCalendarData = async () => {
    const token = localStorage.getItem('authToken');
    try {
      const res = await fetch('/api/leaves/calendar', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCalendarEvents(data);
      }
    } catch (err) {
      console.error("Calendar fetch error:", err);
    }
  };

  const handleCancelLeave = async (leaveId) => {
    if (!window.confirm("Are you sure you want to cancel this leave request?")) return;
    const token = localStorage.getItem('authToken');
    try {
      const res = await fetch(`/api/leaves/${leaveId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to cancel leave request.");
      toast.success("🗑️ Leave request cancelled successfully!");
      fetchLeaveManagementData();
    } catch (err) {
      toast.error(`❌ Cancellation failed: ${err.message}`);
    }
  };

  // 📝 GET: SYNC BALANCES AND HISTORY CONTEXT FROM CLUSTER ON MOUNT
  async function fetchLeaveManagementData() {
    const token = localStorage.getItem('authToken');
    try {
      // 🕵️‍♂️ Dynamic Role Extraction Strategy from JWT Payload
      if (token) {
        try {
          const base64Url = token.split('.')[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          }).join(''));

          const decoded = JSON.parse(jsonPayload);
          if (decoded && decoded.role) {
            setUserRole(decoded.role.toLowerCase());
          }
        } catch (e) {
          console.error("Token parsing error:", e);
        }
      }

      const res = await fetch('/api/leaves/my-requests', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Failed to load database collections.");

      const historyList = data.history || [];
      
      // Calculate dynamic values independently without altering submission names
      const dynamicBalances = {
        casual: { used: 0 },
        medical: { used: 0 },
        earned: { used: 0 },
        paid: { used: 0 }
      };

      // Loop through history and aggregate only "Approved" leaves
      historyList.forEach(leave => {
        if (leave.status === 'Approved') {
          const type = leave.type.toLowerCase();
          const days = Number(leave.days) || 0;
          
          if (type.includes('casual')) dynamicBalances.casual.used += days;
          else if (type.includes('medical')) dynamicBalances.medical.used += days;
          else if (type.includes('earned')) dynamicBalances.earned.used += days;
          else if (type.includes('paid')) dynamicBalances.paid.used += days;
        }
      });

      setBalances({
        casual: { used: data.balances?.casual?.used || dynamicBalances.casual.used },
        medical: { used: data.balances?.medical?.used || dynamicBalances.medical.used },
        earned: { used: data.balances?.earned?.used || dynamicBalances.earned.used },
        paid: { used: data.balances?.paid?.used || dynamicBalances.paid.used }
      });
      
      setLeaveHistory(historyList);
    } catch (err) {
      toast.error(`❌ Sync Failure: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveManagementData();
    fetchCalendarData();
  }, []);

  // Calculate total days between chosen date strings dynamically
  const calculateDays = (start, end) => {
    if (!start || !end) return 0;
    const sDate = new Date(start);
    const eDate = new Date(end);

    if (eDate < sDate) return 0;

    const diffTime = Math.abs(eDate.getTime() - sDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays || 0;
  };

  const totalDaysRequested = calculateDays(startDate, endDate);

  // 🚀 POST: DISPATCH COMPLIANT PAYLOAD DOWN TO PIPELINE ENDPOINT
  async function handleSubmitLeave(e) {
    e.preventDefault();
    if (totalDaysRequested <= 0) {
      toast.error("⚠️ Invalid Range selection: End Date cannot occur before Start Date.");
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('authToken');

    // Restoration of the absolute exact payload structure you had before the error began
    const payload = {
      type: leaveType, // RESTORED: Sends "Casual Leave", "Medical Leave" etc exactly
      startDate,
      endDate,
      days: totalDaysRequested,
      reason: reason.trim(),
      employeeRole: userRole
    };

    try {
      const res = await fetch('/api/leaves/apply', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Could not complete authorization registration.");

      toast.success("🎉 Leave application submitted successfully for review!");

      setStartDate('');
      setEndDate('');
      setReason('');

      fetchLeaveManagementData();
    } catch (err) {
      toast.error(`❌ Application Rejected: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white font-sans text-xs font-black uppercase tracking-widest text-neutral-400 animate-pulse">
        Parsing database infrastructure context values...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      <ToastContainer position="top-right" autoClose={4000} theme="dark" />

      {/* LOCKED VIEWPORT SIDEBAR */}
      <EmployeeSidebar activeModule="leave" />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 bg-white scrollbar-thin scrollbar-thumb-black md:ml-64">

        {/* Module Header */}
        <div className="border-b border-neutral-100 pb-6">
          <h1 className="text-3xl font-black text-black tracking-tight uppercase">Leave Management</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Request time off and track your balances</p>
        </div>

        {/* UPGRADED: Leave Balances Grid Counter Cards with Premium Accent Colors */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Casual Leave', value: balances.casual?.used || 0, bg: 'bg-orange-50 text-orange-950 border-orange-200/60', labelColor: 'text-orange-600/80', countColor: 'text-orange-950', badge: 'bg-white text-orange-950 border-orange-200' },
            { label: 'Medical Leave', value: balances.medical?.used || 0, bg: 'bg-orange-50 text-orange-950 border-orange-200/60', labelColor: 'text-orange-600/80', countColor: 'text-orange-950', badge: 'bg-white text-orange-950 border-orange-200' },
            { label: 'Earned Leave', value: balances.earned?.used || 0, bg: 'bg-orange-50 text-orange-950 border-orange-200/60', labelColor: 'text-orange-600/80', countColor: 'text-orange-950', badge: 'bg-white text-orange-950 border-orange-200' },
            { label: 'Paid Leave', value: balances.paid?.used || 0, bg: 'bg-orange-50 text-orange-950 border-orange-200/60', labelColor: 'text-orange-600/80', countColor: 'text-orange-950', badge: 'bg-white text-orange-950 border-orange-200' },
            { label: 'Loss of Pay (LOP)', value: leaveHistory.filter(log => log.status === 'Approved' && (log.isLOP || log.isLossOfPay)).reduce((sum, log) => sum + (log.days || 0), 0), bg: 'bg-neutral-950 text-white border-neutral-900', labelColor: 'text-neutral-400', countColor: 'text-orange-500', badge: 'bg-neutral-900 text-orange-500 border-neutral-800' }
          ].map((item, idx) => (
            <div key={idx} className={`p-5 rounded-3xl border shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-md flex flex-col justify-between ${item.bg}`}>
              <span className={`block text-[9px] font-black uppercase tracking-widest mb-3 ${item.labelColor}`}>
                {item.label}
              </span>
              <div className="flex items-baseline justify-between w-full">
                <span className={`text-3xl font-mono font-black ${item.countColor}`}>
                  {item.value}
                </span>
                <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border shadow-2xs ${item.badge}`}>
                  Used
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Leave Application Form Container (Premium Dark Tech Theme) */}
          <div className="lg:col-span-1 bg-neutral-950 p-6 rounded-3xl border border-neutral-900 shadow-xl text-white space-y-5 h-fit transition-all duration-300 hover:border-neutral-800">
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-widest">
                New Leave Request
              </h3>
              <p className="text-[8px] font-bold text-orange-500 uppercase tracking-wider mt-0.5">Submit Pipeline Form</p>
            </div>

            <form onSubmit={handleSubmitLeave} className="space-y-4">
              <div>
                <label className="block text-[9px] font-black text-neutral-400 uppercase tracking-widest mb-2">Leave Category</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full px-3 py-3 text-xs rounded-xl border border-neutral-800 bg-neutral-900 font-black text-neutral-200 focus:bg-neutral-900 focus:border-orange-500 outline-none transition-all duration-300 cursor-pointer"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Medical Leave">Medical Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Paid Leave">Paid Leave</option>
                  <option value="Comp-off Leave">Comp-off Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black text-neutral-400 uppercase tracking-widest mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-neutral-800 font-black bg-neutral-900 focus:border-orange-500 text-neutral-200 outline-none transition-all duration-300 scheme-dark"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-neutral-400 uppercase tracking-widest mb-2">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-neutral-800 font-black bg-neutral-900 focus:border-orange-500 text-neutral-200 outline-none transition-all duration-300 scheme-dark"
                  />
                </div>
              </div>

              {totalDaysRequested > 0 && (
                <div className="p-3 bg-orange-500/10 text-orange-500 rounded-xl font-black text-[10px] uppercase text-center border border-orange-500/20 tracking-wider font-mono">
                  Duration: {totalDaysRequested} {totalDaysRequested === 1 ? 'Day' : 'Days'}
                </div>
              )}

              <div>
                <label className="block text-[9px] font-black text-neutral-400 uppercase tracking-widest mb-2">Reason for Leave</label>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide context..."
                  required
                  disabled={isSubmitting}
                  className="w-full px-3 py-3 text-xs rounded-xl border border-neutral-800 bg-neutral-900 focus:bg-neutral-900 focus:border-orange-500 font-black text-neutral-200 placeholder-neutral-600 outline-none transition-all duration-300 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:opacity-95 text-white text-[10px] font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 shadow-md shadow-orange-950/20 disabled:opacity-50"
              >
                {isSubmitting ? "Processing Request..." : "Submit Application"}
              </button>
            </form>
          </div>

          {/* Leave History Table */}
          <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-sm flex flex-col justify-between transition-all duration-300 hover:border-neutral-300">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-black text-black uppercase tracking-widest">
                  My Leave History
                </h3>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Account Activity Ledger</p>
              </div>

              <div className="overflow-hidden border border-neutral-100 rounded-2xl">
                {leaveHistory.length === 0 ? (
                  <div className="text-center py-12 text-[10px] font-black uppercase text-neutral-400 tracking-widest bg-neutral-50/50">
                    No historic leave records found on this account ledger.
                  </div>
                ) : (
                  <table className="w-full text-left text-[10px] uppercase tracking-widest border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-100 text-neutral-400 font-black tracking-widest bg-neutral-50">
                        <th className="p-4">Leave Type</th>
                        <th className="p-4">Timeline</th>
                        <th className="p-4">Days</th>
                        <th className="p-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-50 font-black text-neutral-800">
                      {leaveHistory.map((log) => (
                        <tr key={log._id} className="hover:bg-neutral-50/50 transition-colors duration-200">
                          <td className="p-4 flex items-center gap-2 text-black">
                            <span className={`w-2 h-2 rounded-full ${
                              log.type === 'Casual Leave' ? 'bg-neutral-900' :
                              log.type === 'Medical Leave' ? 'bg-orange-500' : 'bg-neutral-400'
                            }`} />
                            {log.type}
                          </td>
                          <td className="p-4 text-neutral-400 font-mono font-bold">
                            {new Date(log.startDate).toLocaleDateString()} - {new Date(log.endDate).toLocaleDateString()}
                          </td>
                          <td className="p-4 font-mono text-black">{log.days}D</td>
                          <td className="p-4 text-right flex items-center justify-end gap-2">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-[8px] font-black border uppercase tracking-widest shadow-sm ${
                              log.status === 'Approved'
                                ? 'bg-neutral-950 text-white border-neutral-950'
                                : log.status === 'Rejected'
                                ? 'bg-neutral-100 text-neutral-400 border-neutral-200'
                                : 'bg-orange-500 text-white border-orange-500'
                            }`}>
                              {log.status}
                            </span>
                            {log.status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() => handleCancelLeave(log._id)}
                                className="text-neutral-400 hover:text-orange-600 font-bold text-xs p-1 transition-colors active:scale-90"
                                title="Cancel Request"
                              >
                                🗑️
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest text-center pt-5 border-t border-neutral-100 mt-6">
              ⚙️ Requests are routed for verified administrative review
            </div>
          </div>

        </div>

        {/* Team Leave Calendar & Holiday Roster Section */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-sm transition-all duration-300 hover:border-neutral-300">
          <div className="mb-6 pb-3 border-b border-neutral-100">
            <h3 className="text-xs font-black text-black uppercase tracking-widest">Team Leave Calendar & Holidays</h3>
            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Approved coworker absences & upcoming corporate holidays</p>
          </div>

          {calendarEvents.length === 0 ? (
            <div className="text-center py-8 text-[10px] font-black uppercase text-neutral-400 tracking-widest bg-neutral-50/50 rounded-2xl border border-dashed border-neutral-200">
              No calendar events scheduled.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {calendarEvents.map((event) => (
                <div 
                  key={event.id} 
                  className={`p-4 rounded-2xl border transition-all duration-300 ${
                    event.type === 'holiday' 
                      ? 'bg-orange-50/50 border-orange-500/20 text-orange-950' 
                      : 'bg-neutral-50 border-neutral-200/80 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${
                      event.type === 'holiday' ? 'bg-orange-500 text-white border-orange-600' : 'bg-black text-white border-black'
                    }`}>
                      {event.type}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-neutral-400">
                      {new Date(event.start).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-black tracking-tight">{event.title}</h4>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}