import { useState, useEffect } from 'react';
import EmployeeSidebar from '@/components/EmployeeSidebar';

export default function AttendancePage() {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [punchLogs, setPunchLogs] = useState([]);
  const [calendarDays, setCalendarDays] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Shift & Overtime States
  const [shiftName, setShiftName] = useState('General');
  const [shiftStart, setShiftStart] = useState('09:00 AM');
  const [shiftEnd, setShiftEnd] = useState('06:00 PM');
  const [overtimeHours, setOvertimeHours] = useState(0);

  // Reusable sub-tabs state
  const [activeSubTab, setActiveSubTab] = useState('punch'); // 'punch' or 'regularization'

  // Webcam Capture States
  const [isWebcamModalOpen, setIsWebcamModalOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraError, setCameraError] = useState(null);

  // QR Modal State
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Regularization States
  const [myRegularizations, setMyRegularizations] = useState([]);
  const [regDate, setRegDate] = useState('');
  const [regStatus, setRegStatus] = useState('Present');
  const [regReason, setRegReason] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Employee profile context (for QR Code creation)
  const [employeeProfile, setEmployeeProfile] = useState(null);

  const token = localStorage.getItem('authToken');

  // 1. Fetch initial attendance record and status when page loads
  const fetchAttendanceData = async () => {
    if (!token) {
      window.location.href = '/';
      return;
    }

    try {
      const [statusRes, metricsRes, profileRes] = await Promise.all([
        fetch('/api/attendance/status', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dashboard/employee-metrics', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/employees/profile', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      const data = await statusRes.json();
      if (statusRes.ok) {
        setIsCheckedIn(data.isCheckedIn);
        setPunchLogs(data.todaysLogs || []);
        setCalendarDays(data.monthlyLedger || []);
        if (data.shiftName) setShiftName(data.shiftName);
        if (data.shiftStartTime) setShiftStart(data.shiftStartTime);
        if (data.shiftEndTime) setShiftEnd(data.shiftEndTime);
      }

      if (metricsRes.ok) {
        const metricsData = await metricsRes.json();
        if (metricsData.overtimeHistory) {
          const approvedOt = metricsData.overtimeHistory
            .filter(h => h.status === 'Approved')
            .reduce((sum, h) => sum + (h.hours || 0), 0);
          setOvertimeHours(approvedOt);
        }
      }

      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setEmployeeProfile(profileData.employee || profileData);
      }
    } catch (err) {
      console.error("Error connecting to database:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRegularizations = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/attendance/my-regularizations', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMyRegularizations(data);
      }
    } catch (err) {
      console.error("Error fetching regularizations:", err);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
    fetchMyRegularizations();
  }, []);

  // Helper to get GPS location
  const getCoordinates = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve("GPS Not Supported");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`),
        () => resolve("Location Denied"),
        { timeout: 5000 }
      );
    });
  };

  // Webcam controls
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      setCameraStream(stream);
      const videoEl = document.getElementById('webcam-video');
      if (videoEl) {
        videoEl.srcObject = stream;
      }
    } catch (err) {
      console.error("Webcam access error:", err);
      setCameraError("Camera access denied or unavailable. Geolocation and image tracking are required.");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  useEffect(() => {
    if (isWebcamModalOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isWebcamModalOpen]);

  // 2. Interactive Server Check-In / Check-Out Logic 
  async function handlePunchToggle(sourceMethod = 'Web Check-In', base64Image = '', preFetchedCoords = null) {
    const endpoint = isCheckedIn ? 'clock-out' : 'clock-in';
    const coords = preFetchedCoords || await getCoordinates();

    try {
      const res = await fetch(`/api/attendance/${endpoint}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          source: sourceMethod, 
          locationCoordinates: coords,
          checkInImage: base64Image
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Action failed');

      setIsCheckedIn(!isCheckedIn);
      setPunchLogs(data.updatedLogs);
      setCalendarDays(data.updatedLedger);
      alert(`🎉 Attendance successfully recorded via ${sourceMethod}! (${coords})`);
      fetchAttendanceData();
    } catch (err) {
      alert(err.message);
    }
  }

  const capturePhotoAndPunch = async () => {
    const videoEl = document.getElementById('webcam-video');
    if (!videoEl) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth || 320;
    canvas.height = videoEl.videoHeight || 240;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const base64Image = canvas.toDataURL('image/jpeg');
    
    stopCamera();
    setIsWebcamModalOpen(false);
    
    const coords = await getCoordinates();
    await handlePunchToggle(isCheckedIn ? 'Web Check-Out' : 'Web Check-In', base64Image, coords);
  };

  // Handle Regularization request submit
  const handleRegularizeSubmit = async (e) => {
    e.preventDefault();
    if (!regDate || !regReason.trim()) {
      alert("Please fill in all regularization form fields.");
      return;
    }
    setIsSubmittingReg(true);

    try {
      const res = await fetch('/api/attendance/regularize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          date: regDate,
          requestedStatus: regStatus,
          reason: regReason.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to submit regularization.");
      alert("✅ Regularization request successfully submitted to HR!");
      setRegDate('');
      setRegReason('');
      fetchMyRegularizations();
      fetchAttendanceData();
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // 3. Filter runtime database fields
  const filteredDays = calendarDays.filter(day => 
    historyFilter === 'all' ? true : day.status === historyFilter
  );

  // Robust Time Parser
  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const clean = timeStr.trim().toUpperCase();
    const match = clean.match(/^(\d+):(\d+)(?:\s*(AM|PM))?$/);
    if (!match) {
      const parts = clean.split(':');
      const h = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      return h * 60 + m;
    }
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const ampm = match[3];
    if (ampm) {
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
    }
    return hours * 60 + minutes;
  };

  const getLateHours = (checkInTimeStr) => {
    if (!checkInTimeStr) return 0;
    const checkInMins = parseTimeToMinutes(checkInTimeStr);
    const shiftStartMins = parseTimeToMinutes(shiftStart);
    if (checkInMins > shiftStartMins) {
      return Number(((checkInMins - shiftStartMins) / 60).toFixed(2));
    }
    return 0;
  };

  const getOvertimeHours = (checkOutTimeStr) => {
    if (!checkOutTimeStr) return 0;
    const checkOutMins = parseTimeToMinutes(checkOutTimeStr);
    const shiftEndMins = parseTimeToMinutes(shiftEnd);
    if (checkOutMins > shiftEndMins) {
      return Number(((checkOutMins - shiftEndMins) / 60).toFixed(2));
    }
    return 0;
  };

  // Calculate dynamic analytics from live data
  const summary = calendarDays.reduce((acc, curr) => {
    if (curr.status === 'Present') { 
      acc.present += 1; 
      acc.presentHours += curr.hours; 
    }
    if (curr.status === 'Late') { 
      acc.late += 1; 
      acc.lateHours += getLateHours(curr.checkIn); 
      acc.presentHours += curr.hours;
    }
    if (curr.status === 'Leave') { 
      acc.leave += 1; 
    }
    if (curr.checkOut) {
      acc.overtimeHoursTotal += getOvertimeHours(curr.checkOut);
    }
    return acc;
  }, { present: 0, presentHours: 0, late: 0, lateHours: 0, leave: 0, overtimeHoursTotal: 0 });

  // QR Code Payload
  const qrPayload = JSON.stringify({
    name: employeeProfile?.name || 'Employee',
    empId: employeeProfile?.empId || 'EMP-XXXX',
    email: employeeProfile?.email || 'N/A',
    department: employeeProfile?.department || 'N/A'
  });
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrPayload)}`;

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-white text-neutral-400 font-sans uppercase font-black tracking-widest text-xs animate-pulse">Syncing shifts ledger...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white font-sans text-gray-900 selection:bg-orange-500 selection:text-white">
      
      <EmployeeSidebar activeModule="attendance" />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto space-y-8 bg-white scrollbar-thin scrollbar-thumb-black md:ml-64">
        
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-6">
          <div>
            <h1 className="text-3xl font-black text-black tracking-tight uppercase">Attendance Management</h1>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">Track shifts, check-in, and submit regularization requests</p>
          </div>
          
          <div className="flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-2xl border border-neutral-200 shadow-sm h-fit">
            <span className={`w-2.5 h-2.5 rounded-full ${isCheckedIn ? 'bg-orange-500 animate-pulse' : 'bg-neutral-300'}`} />
            <span className="text-[10px] font-black uppercase tracking-widest text-black">
              {isCheckedIn ? "Status: Checked In" : "Status: Off Duty"}
            </span>
          </div>
        </div>

        {/* Sub-Tabs Selector */}
        <div className="flex gap-2 bg-neutral-50 p-1 rounded-2xl border border-neutral-200 w-fit">
          <button
            onClick={() => setActiveSubTab('punch')}
            className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
              activeSubTab === 'punch'
                ? 'bg-black text-white shadow-md'
                : 'text-neutral-500 hover:text-black'
            }`}
          >
            📅 Attendance Punch & Logs
          </button>
          <button
            onClick={() => setActiveSubTab('regularization')}
            className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
              activeSubTab === 'regularization'
                ? 'bg-black text-white shadow-md'
                : 'text-neutral-500 hover:text-black'
            }`}
          >
            ✍️ Regularization Requests
          </button>
        </div>

        {/* TAB 1: PUNCH & LOGS */}
        {activeSubTab === 'punch' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Console */}
            <div className="space-y-6 lg:col-span-1">
              
              {/* Punch Console Card */}
              <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-sm text-center space-y-6">
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Punch Console</h3>
                
                <div className="py-2">
                  <span className="text-2xl font-mono font-black text-black block tracking-tight">
                    {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <span className="text-[10px] font-black text-orange-500 uppercase block mt-1 tracking-widest">
                    Shift: {shiftName} ({shiftStart} - {shiftEnd})
                  </span>
                  <span className="text-[10px] font-black text-neutral-500 uppercase block mt-1 tracking-widest">
                    Approved Overtime: <b className="text-black">{overtimeHours} hours</b>
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Web Check-In (Webcam Modal Trigger) */}
                  <button
                    onClick={() => setIsWebcamModalOpen(true)}
                    className={`w-full py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 shadow-md ${
                      isCheckedIn
                        ? 'bg-black text-white hover:bg-neutral-900 shadow-neutral-100'
                        : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:opacity-95 shadow-orange-100'
                    }`}
                  >
                    💻 Web Check-{isCheckedIn ? "Out" : "In"} (Webcam & GPS)
                  </button>

                  {/* QR Show Kiosk Card Button */}
                  <button
                    type="button"
                    onClick={() => setIsQrModalOpen(true)}
                    className="w-full py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 transform active:scale-95 border-2 border-neutral-950 bg-white text-black hover:bg-neutral-50 shadow-sm"
                  >
                    📱 Show My QR Code (Kiosk Punch)
                  </button>

                  {/* Mobile App integration (simulated error) */}
                  <button
                    type="button"
                    onClick={() => alert("Mobile app not connected. Please download and login to the mobile application to use GPS mobile punches.")}
                    className="w-full py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-neutral-400 border border-neutral-200 bg-neutral-50 cursor-not-allowed"
                  >
                    📲 Mobile App Check-In
                  </button>

                  {/* Biometric Integration (simulated error) */}
                  <button
                    type="button"
                    onClick={() => alert("Biometric device not connected. Please connect your USB biometric fingerprint scanner to mark attendance.")}
                    className="w-full py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-neutral-400 border border-neutral-200 bg-neutral-50 cursor-not-allowed"
                  >
                    ☝️ Biometric Integration Check
                  </button>
                </div>
              </div>

              {/* Activity Feed Card */}
              <div className="bg-neutral-950 p-6 rounded-3xl border border-neutral-900 shadow-xl text-white space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Activity Feed</h3>
                    <p className="text-[8px] font-bold text-orange-500 uppercase tracking-wider mt-0.5">Live Terminal Stream</p>
                  </div>
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                  </span>
                </div>
                
                {punchLogs.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-neutral-800 rounded-2xl bg-neutral-900/50">
                    <p className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">No punch logs recorded.</p>
                  </div>
                ) : (
                  <div className="relative border-l border-neutral-800 ml-2 pl-4 space-y-4 font-bold">
                    {punchLogs.map((log, index) => (
                      <div key={index} className="relative text-[11px] uppercase tracking-tight group transition-all duration-300 hover:translate-x-1">
                        <span className={`absolute -left-[21.5px] top-1 w-2 h-2 rounded-full border border-neutral-950 shadow-sm transition-transform duration-300 group-hover:scale-125 ${
                          log.type === 'Check-In' ? 'bg-orange-500 shadow-orange-500/20' : 'bg-white shadow-white/10'
                        }`} />
                        
                        <div className="flex justify-between items-center bg-neutral-900/60 border border-neutral-900 px-3 py-2 rounded-xl hover:bg-neutral-900 hover:border-neutral-800 transition-colors">
                          <span className={`font-black ${log.type === 'Check-In' ? 'text-orange-500' : 'text-neutral-200'}`}>
                            {log.type === 'Check-In' ? '📥 ' : '📤 '} {log.type}
                          </span>
                          <span className="font-mono text-[10px] text-neutral-500 font-black tracking-widest bg-neutral-950 px-2 py-0.5 rounded-md border border-neutral-900">
                            {log.time}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Calendar & Summary */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Calendar Card */}
              <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div>
                    <h3 className="text-xs font-black text-black uppercase tracking-widest">Attendance Calendar</h3>
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Current Month Ledger</p>
                  </div>
                  
                  <div className="flex flex-wrap gap-1 bg-neutral-50 p-1 rounded-xl text-[9px] font-black uppercase tracking-widest border border-neutral-200">
                    {['all', 'Present', 'Late', 'Leave'].map(filter => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setHistoryFilter(filter)}
                        className={`px-3 py-1.5 rounded-lg transition-all duration-300 ${
                          historyFilter === filter ? 'bg-black text-white shadow-sm font-black' : 'text-neutral-400 hover:text-black'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {filteredDays.map((day) => (
                    <div
                      key={day.date}
                      className={`p-3 rounded-xl border flex flex-col justify-between items-center gap-2 text-center transition-all duration-300 ${
                        day.status === 'Present' 
                          ? 'bg-neutral-50/80 border-neutral-200 text-black' 
                          : day.status === 'Late'
                          ? 'bg-neutral-50 border-orange-500/20 text-orange-500'
                          : day.status === 'Leave'
                          ? 'bg-neutral-950 border-neutral-950 text-neutral-400'
                          : 'bg-neutral-50/40 border-neutral-100 text-neutral-300'
                      }`}
                    >
                      <span className="text-[9px] uppercase font-black tracking-widest opacity-60">{day.day}</span>
                      <span className={`text-lg font-mono font-black leading-none ${day.status === 'Leave' ? 'text-white' : 'text-black'}`}>{day.date}</span>
                      <span className={`text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-md border shadow-sm ${
                        day.status === 'Leave' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-inherit text-black'
                      }`}>
                        {day.status === 'Weekend' ? 'OFF' : day.hours > 0 ? `${day.hours}h` : 'LV'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shift Breakdown Summary */}
              <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-sm space-y-6">
                <div>
                  <h3 className="text-xs font-black text-black uppercase tracking-widest">Shift Breakdown Summary</h3>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Live Database Metrics</p>
                </div>
                
                <div className="overflow-hidden border border-neutral-100 rounded-2xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 text-[9px] font-black uppercase tracking-widest text-neutral-400 border-b border-neutral-100">
                        <th className="p-4">Status Metric</th>
                        <th className="p-4">Total Days</th>
                        <th className="p-4">Late / Overtime Hours</th>
                        <th className="p-4 w-1/3">Visual Track</th>
                      </tr>
                    </thead>
                    <tbody className="text-[10px] font-black uppercase tracking-widest text-neutral-800 divide-y divide-neutral-50">
                      <tr className="hover:bg-neutral-50/50 transition-colors">
                        <td className="p-4 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-black" />
                          <span className="text-black">Present Shifts</span>
                        </td>
                        <td className="p-4 font-mono text-neutral-600">{summary.present} Days</td>
                        <td className="p-4 font-mono text-black">{(summary.presentHours).toFixed(2)}h Logged</td>
                        <td className="p-4">
                          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-black h-full rounded-full" style={{ width: `${(summary.present / 30) * 100}%` }} />
                          </div>
                        </td>
                      </tr>

                      <tr className="bg-orange-50/10 hover:bg-orange-50/30 transition-colors">
                        <td className="p-4 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                          <span className="text-orange-600">Late Arrivals</span>
                        </td>
                        <td className="p-4 font-mono text-orange-600/80">{summary.late} Days</td>
                        <td className="p-4 font-mono text-orange-600">{summary.lateHours.toFixed(2)}h Late</td>
                        <td className="p-4">
                          <div className="w-full bg-orange-100/50 h-2 rounded-full overflow-hidden">
                            <div className="bg-orange-500 h-full rounded-full" style={{ width: `${(summary.late / 30) * 100}%` }} />
                          </div>
                        </td>
                      </tr>

                      <tr className="bg-emerald-50/10 hover:bg-emerald-50/30 transition-colors">
                        <td className="p-4 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-emerald-600">Calculated Overtime</span>
                        </td>
                        <td className="p-4 font-mono text-emerald-600/80">Active</td>
                        <td className="p-4 font-mono text-emerald-600">{summary.overtimeHoursTotal.toFixed(2)}h Overtime</td>
                        <td className="p-4">
                          <div className="w-full bg-emerald-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.min(100, (summary.overtimeHoursTotal / 40) * 100)}%` }} />
                          </div>
                        </td>
                      </tr>

                      <tr className="hover:bg-neutral-50/50 transition-colors">
                        <td className="p-4 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-neutral-300" />
                          <span className="text-neutral-400">Approved Leave</span>
                        </td>
                        <td className="p-4 font-mono text-neutral-400">{summary.leave} Days</td>
                        <td className="p-4 font-mono text-neutral-400">--</td>
                        <td className="p-4">
                          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-neutral-300 h-full rounded-full" style={{ width: `${(summary.leave / 30) * 100}%` }} />
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGULARIZATION REQUESTS */}
        {activeSubTab === 'regularization' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Apply Regularization Card */}
            <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6 lg:col-span-1">
              <div className="border-b border-neutral-100 pb-3">
                <h3 className="text-xs font-black uppercase tracking-widest text-black">Apply for Regularization</h3>
                <p className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest mt-0.5">Correct incorrect punch entries</p>
              </div>

              <form onSubmit={handleRegularizeSubmit} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Select Target Date</label>
                  <input
                    type="date"
                    required
                    value={regDate}
                    onChange={(e) => setRegDate(e.target.value)}
                    className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Requested Attendance Status</label>
                  <select
                    value={regStatus}
                    onChange={(e) => setRegStatus(e.target.value)}
                    className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Detailed Reason / Statements</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide details about why the punch correction is required (e.g. system issue, out-of-office client meet)"
                    value={regReason}
                    onChange={(e) => setRegReason(e.target.value)}
                    className="w-full px-4 py-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold text-black resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReg}
                  className="w-full py-3.5 bg-black hover:bg-neutral-900 text-white text-[9px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                >
                  {isSubmittingReg ? "Submitting..." : "Submit Correction Request"}
                </button>
              </form>
            </div>

            {/* Regularization Status List Card */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm space-y-6">
                <div className="border-b border-neutral-100 pb-3">
                  <h3 className="text-xs font-black text-black uppercase tracking-widest">My Regularization Requests</h3>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Track status of submitted punch corrections</p>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[10px] font-black uppercase tracking-widest text-neutral-800">
                    <thead>
                      <tr className="bg-neutral-50 text-[9px] font-black uppercase tracking-widest text-neutral-400 border-b border-neutral-100">
                        <th className="p-4">Date</th>
                        <th className="p-4">Requested Status</th>
                        <th className="p-4">Reason</th>
                        <th className="p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-50">
                      {myRegularizations.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="p-8 text-center text-gray-400 uppercase tracking-wider">No regularization requests submitted yet.</td>
                        </tr>
                      ) : (
                        myRegularizations.map((reg) => (
                          <tr key={reg._id} className="hover:bg-neutral-50/50 transition-colors">
                            <td className="p-4 font-mono">{new Date(reg.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded border text-[8px] font-black uppercase tracking-widest ${
                                reg.requestedStatus === 'Late' ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              }`}>
                                {reg.requestedStatus}
                              </span>
                            </td>
                            <td className="p-4 max-w-xs truncate normal-case font-bold text-gray-600">{reg.reason}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                                reg.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                reg.status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {reg.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Live Webcam Overlay Modal */}
        {isWebcamModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full mx-4 border border-neutral-200 shadow-2xl text-center space-y-5">
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-black">Web Check-In / Check-Out</h3>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Real-time image verification & GPS Tracking</p>
              </div>

              {cameraError ? (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 text-[10px] font-bold">
                  ⚠️ {cameraError}
                </div>
              ) : (
                <div className="relative w-full aspect-video bg-neutral-950 rounded-2xl overflow-hidden border border-neutral-800">
                  <video
                    id="webcam-video"
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute top-3 right-3 bg-red-500 text-white text-[7px] font-black px-2 py-0.5 rounded uppercase tracking-widest flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                    Live
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsWebcamModalOpen(false)}
                  className="flex-1 py-3.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!!cameraError}
                  onClick={capturePhotoAndPunch}
                  className="flex-1 py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-[9px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  Capture & Punch
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Display Employee QR Modal */}
        {isQrModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-neutral-950 text-white rounded-3xl p-8 max-w-sm w-full mx-4 border border-neutral-800 text-center space-y-6 shadow-2xl">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-orange-500">My Kiosk Identity QR</h3>
                <p className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest mt-1">Present to kiosk scanner device to log shifts</p>
              </div>

              <div className="bg-white p-4 rounded-2xl w-fit mx-auto border border-neutral-800 shadow-lg">
                <img src={qrCodeUrl} alt="Employee Identity QR Code" className="w-44 h-44" />
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-neutral-300 capitalize">{employeeProfile?.name || 'Loading Name...'}</p>
                <p className="text-[9px] font-mono text-neutral-500 tracking-wider uppercase">{employeeProfile?.empId || 'Loading ID...'}</p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => alert("Kiosk scanner device not connected/available to mark attendance.")}
                  className="w-full py-3.5 bg-orange-600 hover:bg-orange-700 text-white text-[9px] font-black uppercase tracking-widest rounded-2xl transition-all"
                >
                  🔌 Connect Scanner Device
                </button>
                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(false)}
                  className="w-full py-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 text-[9px] font-black uppercase tracking-widest rounded-2xl transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}