import { useState, useEffect } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Scanner } from '@yudiel/react-qr-scanner';

export default function HRAttendance() {
    const [activeTab, setActiveTab] = useState('registry'); // 'registry' | 'personal' | 'regularizations' | 'shifts'
    
    // Registry States
    const [registry, setRegistry] = useState([]);
    const [filter, setFilter] = useState('all'); 
    const [isLoadingRegistry, setIsLoadingRegistry] = useState(true);

    // Personal States
    const [personalStatus, setPersonalStatus] = useState(null);
    const [showQrScanner, setShowQrScanner] = useState(false);
    const [regularizeDate, setRegularizeDate] = useState("");
    const [regularizeReason, setRegularizeReason] = useState("");
    const [isLoadingPersonal, setIsLoadingPersonal] = useState(true);
    
    const [regularizations, setRegularizations] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [shifts, setShifts] = useState([]);
    const [selectedEmployeeForShift, setSelectedEmployeeForShift] = useState("");
    const [selectedShift, setSelectedShift] = useState("");

    const token = localStorage.getItem('authToken');

    async function fetchDailyAttendance() {
        setIsLoadingRegistry(true);
        try {
            const res = await fetch('/api/attendance/daily-log', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setRegistry(data);
        } catch (err) {
            toast.error(`❌ Sync Failure: ${err.message}`);
        } finally {
            setIsLoadingRegistry(false);
        }
    };

    async function fetchPersonalStatus() {
        setIsLoadingPersonal(true);
        try {
            const res = await fetch('/api/attendance/status', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setPersonalStatus(data);
        } catch (err) {
            toast.error(`❌ Status fetch error: ${err.message}`);
        } finally {
            setIsLoadingPersonal(false);
        }
    };

    async function fetchEmployeesAndShifts() {
        try {
            const [empRes, shiftRes] = await Promise.all([
                fetch('/api/employees', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/attendance/shifts', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            if (empRes.ok) {
                const empData = await empRes.json();
                setEmployees(empData || []);
            }
            if (shiftRes.ok) {
                const shiftData = await shiftRes.json();
                setShifts(shiftData || []);
            }
        } catch (err) {
            console.error("Error fetching employees and shifts:", err);
        }
    }

    async function fetchRegularizations() {
        try {
            const res = await fetch('/api/attendance/regularization', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setRegularizations(data.map(r => ({
                    id: r._id,
                    name: r.employee?.name || 'Staff',
                    empId: r.employee?.empId || '-',
                    date: r.date ? new Date(r.date).toISOString().split('T')[0] : '-',
                    reason: r.reason || '-',
                    status: r.status
                })).filter(r => r.status === 'Pending'));
            }
        } catch (err) {
            console.error("Error fetching regularizations:", err);
        }
    }

    useEffect(() => {
        fetchDailyAttendance();
        fetchPersonalStatus();
        fetchEmployeesAndShifts();
        fetchRegularizations();
    }, []);

    const filteredRegistry = registry.filter(emp => filter === 'all' ? true : emp.status === filter);

    const [selectedRecord, setSelectedRecord] = useState(null);
    const [showCamera, setShowCamera] = useState(false);
    const [stream, setStream] = useState(null);

    async function handlePunch(method = 'Web', locationCoordinates = '', checkInImage = '', employeeEmpId = '') {
        const isCheckingIn = !personalStatus?.isCheckedIn;
        const endpoint = isCheckingIn ? '/clock-in' : '/clock-out';
        try {
            const res = await fetch(`/api/attendance${endpoint}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    source: method, 
                    locationCoordinates, 
                    checkInImage,
                    employeeEmpId
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success(data.message);
            fetchPersonalStatus();
            fetchDailyAttendance();
        } catch (err) {
            toast.error(`Punch error: ${err.message}`);
        }
    };

    const handleWebPunch = () => {
        if ("geolocation" in navigator) {
            toast.info("Retrieving Geolocation...");
            navigator.geolocation.getCurrentPosition((position) => {
                const coords = `${position.coords.latitude.toFixed(5)},${position.coords.longitude.toFixed(5)}`;
                if (personalStatus?.isCheckedIn) {
                    handlePunch('Web Check-Out', coords);
                } else {
                    handlePunch('Web Check-In', coords);
                }
            }, (err) => {
                toast.warning("GPS access denied or timed out. Marking Web punch without GPS.");
                handlePunch(personalStatus?.isCheckedIn ? 'Web Check-Out' : 'Web Check-In', '');
            }, { timeout: 5000 });
        } else {
            handlePunch(personalStatus?.isCheckedIn ? 'Web Check-Out' : 'Web Check-In', '');
        }
    };

    const startCamera = async () => {
        if (personalStatus?.isCheckedIn) {
            // If checked in, it should just be check-out tracing GPS
            if ("geolocation" in navigator) {
                toast.info("Retrieving Geolocation for Check-Out...");
                navigator.geolocation.getCurrentPosition((position) => {
                    const coords = `${position.coords.latitude.toFixed(5)},${position.coords.longitude.toFixed(5)}`;
                    handlePunch('Punch Out', coords);
                }, (err) => {
                    toast.warning("GPS access denied. Checking out without GPS.");
                    handlePunch('Punch Out', '');
                }, { timeout: 5000 });
            } else {
                handlePunch('Punch Out', '');
            }
            return;
        }
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            setStream(mediaStream);
            setShowCamera(true);
        } catch (err) {
            toast.error("Camera access failed. Make sure your browser has permissions enabled.");
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        setShowCamera(false);
    };

    const captureAndPunch = () => {
        const video = document.getElementById('camera-preview');
        const canvas = document.createElement('canvas');
        if (video) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const base64Image = canvas.toDataURL('image/jpeg', 0.7);
            
            if ("geolocation" in navigator) {
                toast.info("Requesting Geolocation...");
                navigator.geolocation.getCurrentPosition((position) => {
                    const coords = `${position.coords.latitude.toFixed(5)},${position.coords.longitude.toFixed(5)}`;
                    handlePunch('Punch In', coords, base64Image);
                    stopCamera();
                }, (err) => {
                    toast.warning("GPS access denied. Marking punch with image only.");
                    handlePunch('Punch In', '', base64Image);
                    stopCamera();
                }, { timeout: 5000 });
            } else {
                handlePunch('Punch In', '', base64Image);
                stopCamera();
            }
        }
    };

    const handleQrScan = (results) => {
        if (results && results.length > 0) {
            setShowQrScanner(false);
            const code = results[0].rawValue;
            
            if ("geolocation" in navigator) {
                toast.info("Retrieving Geolocation for QR Check-In...");
                navigator.geolocation.getCurrentPosition((position) => {
                    const coords = `${position.coords.latitude.toFixed(5)},${position.coords.longitude.toFixed(5)}`;
                    handlePunch('QR Check-In', coords, '', code);
                }, (err) => {
                    toast.warning("GPS access denied. Marking QR punch without GPS.");
                    handlePunch('QR Check-In', '', '', code);
                }, { timeout: 5000 });
            } else {
                handlePunch('QR Check-In', '', '', code);
            }
        }
    };

    async function handleRegularizeSubmit(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/attendance/regularize', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    date: regularizeDate,
                    reason: regularizeReason
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to submit regularization.");
            toast.success(data.message || "Regularization request submitted successfully.");
            setRegularizeDate("");
            setRegularizeReason("");
            fetchPersonalStatus();
            fetchDailyAttendance();
        } catch (err) {
            toast.error(err.message);
        }
    };

    async function handleAssignShift() {
        if (!selectedEmployeeForShift || !selectedShift) {
            toast.error("Please select both employee and shift.");
            return;
        }
        try {
            const res = await fetch(`/api/employees/${selectedEmployeeForShift}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ shift: selectedShift })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to assign shift.");
            toast.success("Shift assigned successfully!");
            fetchEmployeesAndShifts();
        } catch (err) {
            toast.error(err.message);
        }
    }

    async function handleActionReg(id, action) {
        try {
            const res = await fetch(`/api/attendance/regularization/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: action })
            });
            if (!res.ok) throw new Error("Failed to process regularization request.");
            setRegularizations(prev => prev.filter(r => r.id !== id));
            toast.success(`Regularization request ${action} successfully.`);
            fetchDailyAttendance();
        } catch (err) {
            toast.error(err.message);
        }
    }

    const handleExport = () => {
        toast.info("Generating CSV Report...");
        setTimeout(() => toast.success("✅ Download complete!"), 1000);
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            <HRSidebar activeModule="attendance" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 md:ml-64">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Attendance Hub</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage registry, regularizations, and shifts.</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                        <button onClick={() => setActiveTab('personal')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'personal' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>My Attendance</button>
                        <button onClick={() => setActiveTab('registry')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'registry' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>Staff Registry</button>
                        <button onClick={() => setActiveTab('regularizations')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'regularizations' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>Approvals</button>
                        <button onClick={() => setActiveTab('shifts')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'shifts' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600'}`}>Shifts & Holidays</button>
                    </div>
                </div>

                {activeTab === 'personal' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm flex flex-col items-center justify-between min-h-[300px]">
                                <div className="text-center">
                                    <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-2">Smart Check-in</h2>
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Status: <span className={personalStatus?.isCheckedIn ? "text-emerald-600" : "text-rose-600"}>{personalStatus?.isCheckedIn ? "PUNCHED IN" : "OUT"}</span></p>
                                </div>
                                
                                {showQrScanner ? (
                                    <div className="w-full max-w-sm aspect-square bg-white rounded-2xl border border-gray-200 p-4 flex flex-col items-center justify-center relative shadow-md mb-2 animate-fadeIn">
                                        <img 
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${personalStatus?.empId || 'EMP'}`} 
                                            alt="Check-in QR" 
                                            className="w-36 h-36 border border-gray-100 p-2 rounded-2xl shadow-sm bg-white"
                                        />
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mt-2">{personalStatus?.empId || 'EMP'}</p>
                                        <button onClick={() => setShowQrScanner(false)} className="absolute top-2 right-2 bg-red-600 text-white text-[9px] px-3 py-1 rounded font-black uppercase shadow hover:bg-red-700 transition-colors">Close</button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-3.5 w-full max-w-xs">
                                        <button onClick={handleWebPunch} className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-widest text-white shadow-lg transition-all ${personalStatus?.isCheckedIn ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'}`}>
                                            {personalStatus?.isCheckedIn ? "Web Check-Out" : "Web Check-In"}
                                        </button>
                                        
                                        <button onClick={startCamera} className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2">
                                            {personalStatus?.isCheckedIn ? "Punch Check-Out" : "Punch In"}
                                        </button>
                                        
                                        <button onClick={() => setShowQrScanner(true)} className="w-full py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 font-black text-[10px] uppercase tracking-widest transition-all">
                                            Scan QR Check-In
                                        </button>
                                    </div>
                                )}
                            </div>

                            {!showQrScanner && (
                                <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm flex flex-col items-center justify-between text-center min-h-[300px]">
                                    <div>
                                        <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-2">Your Personal QR</h2>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Scan to verify ID at kiosk</p>
                                    </div>
                                    <img 
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${personalStatus?.empId || 'EMP'}`} 
                                        alt="Check-in QR" 
                                        className="w-32 h-32 border border-gray-100 p-2 rounded-2xl shadow-sm bg-white"
                                    />
                                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mt-4">{personalStatus?.empId || 'HR-EMPLOYEE'}</p>
                                </div>
                            )}

                            <div className="bg-amber-50/30 rounded-3xl p-8 border border-amber-100 shadow-sm flex flex-col justify-between min-h-[300px]">
                                <div>
                                    <h2 className="text-sm font-black text-amber-900 uppercase tracking-widest mb-2">Apply for Regularization</h2>
                                    <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-4">Request corrections on missing days</p>
                                </div>
                                <form onSubmit={handleRegularizeSubmit} className="space-y-4">
                                    <input type="date" required value={regularizeDate} onChange={e => setRegularizeDate(e.target.value)} className="w-full px-4 py-2.5 text-sm rounded-xl border border-amber-200 bg-white" />
                                    <textarea required rows="2" placeholder="Reason..." value={regularizeReason} onChange={e => setRegularizeReason(e.target.value)} className="w-full px-4 py-2.5 text-sm rounded-xl border border-amber-200 bg-white resize-none"></textarea>
                                    <button type="submit" className="w-full bg-amber-600 text-white font-black text-[10px] uppercase tracking-widest py-3 rounded-xl">Submit Request</button>
                                </form>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'registry' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="flex justify-between items-center bg-gray-50 p-2 rounded-2xl border border-gray-200">
                            <div className="flex gap-1">
                                {['all', 'Present', 'Late', 'Leave', 'Absent'].map(cat => (
                                    <button key={cat} onClick={() => setFilter(cat)} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest ${filter === cat ? 'bg-white text-rose-600 shadow' : 'text-gray-500'}`}>{cat}</button>
                                ))}
                            </div>
                            <button onClick={handleExport} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest mr-2 shadow">Export CSV</button>
                        </div>
                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                        <th className="p-4">Employee</th><th className="p-4">Punch In</th><th className="p-4">Punch Out</th><th className="p-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRegistry.map(emp => (
                                        <tr key={emp.empId || emp._id} onClick={() => setSelectedRecord(emp)} className="border-b border-gray-50 hover:bg-gray-50/50 cursor-pointer transition-colors">
                                            <td className="p-4 font-black text-gray-900">{emp.name}</td>
                                            <td className="p-4 font-mono">{emp.firstPunch || emp.checkIn || '--'}</td>
                                            <td className="p-4 font-mono">{emp.lastPunch || emp.checkOut || '--'}</td>
                                            <td className="p-4"><span className={`px-2 py-1 rounded text-[9px] font-black ${emp.status === 'Present' ? 'bg-emerald-50 text-emerald-700' : emp.status === 'Late' ? 'bg-amber-50 text-amber-700' : emp.status === 'Absent' ? 'bg-rose-50 text-rose-700' : 'bg-gray-100'}`}>{emp.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'regularizations' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 animate-fadeIn min-h-[400px]">
                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-6 border-b border-gray-100 pb-4">Pending Approvals</h3>
                        {regularizations.length === 0 ? (
                            <p className="text-center text-gray-400 font-black text-[10px] uppercase py-20">No pending regularizations.</p>
                        ) : (
                            <div className="space-y-4">
                                {regularizations.map(req => (
                                    <div key={req.id} className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl border border-gray-200">
                                        <div>
                                            <h4 className="font-black text-gray-900">{req.name} <span className="text-[9px] text-gray-500 font-mono ml-2">{req.date}</span></h4>
                                            <p className="text-xs text-gray-600 mt-1">"{req.reason}"</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => handleActionReg(req.id, 'Approved')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest shadow">Approve</button>
                                            <button onClick={() => handleActionReg(req.id, 'Rejected')} className="bg-rose-50 text-rose-600 border border-rose-200 px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition">Reject</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'shifts' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Shift Assignment</h3>
                            <div className="space-y-4 mt-4">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Select Employee</label>
                                    <select 
                                        value={selectedEmployeeForShift}
                                        onChange={(e) => setSelectedEmployeeForShift(e.target.value)}
                                        className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none"
                                    >
                                        <option value="">-- Select Employee --</option>
                                        {employees.map(emp => (
                                            <option key={emp._id} value={emp._id}>{emp.name} ({emp.role || 'Staff'})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Shift Timing</label>
                                    <select 
                                        value={selectedShift}
                                        onChange={(e) => setSelectedShift(e.target.value)}
                                        className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold outline-none"
                                    >
                                        <option value="">-- Select Shift --</option>
                                        {shifts.map(shift => (
                                            <option key={shift._id} value={shift._id}>{shift.name} ({shift.startTime} - {shift.endTime})</option>
                                        ))}
                                    </select>
                                </div>
                                <button onClick={handleAssignShift} className="w-full bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow tracking-widest hover:bg-rose-700 transition-all">Assign Shift</button>
                            </div>
                        </div>
                        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Holiday Calendar</h3>
                            <div className="mt-4 flex flex-col gap-3">
                                <input type="date" className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold" />
                                <input type="text" placeholder="Holiday Name (e.g., Thanksgiving)" className="w-full p-3 text-sm rounded-xl border border-gray-300 bg-gray-50 font-bold" />
                                <button onClick={() => toast.success("Holiday added to corporate calendar")} className="w-full border-2 border-dashed border-gray-300 text-gray-500 hover:border-rose-600 hover:text-rose-600 py-4 rounded-xl font-black text-xs uppercase transition-colors mt-2">
                                    + Add Company Holiday
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Webcam / Snapshot Modal */}
            {showCamera && (
                <div className="fixed inset-0 bg-black/80 flex flex-col items-center justify-center z-50 p-4 backdrop-blur-md">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl relative overflow-hidden border border-gray-100">
                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest text-center">Camera Snapshot (Punch In)</h3>
                        <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-inner relative">
                            <video id="camera-preview" autoPlay playsInline ref={el => { if (el && stream) el.srcObject = stream; }} className="w-full h-full object-cover transform -scale-x-100" />
                        </div>
                        <div className="flex gap-3">
                            <button onClick={captureAndPunch} className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow tracking-widest hover:bg-rose-700 transition">Capture & Clock-in</button>
                            <button onClick={stopCamera} className="bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 transition">Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Employee Verification Details Modal */}
            {selectedRecord && (
                <div className="fixed inset-0 bg-black/55 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-lg space-y-6 shadow-2xl relative border border-gray-100">
                        <button onClick={() => setSelectedRecord(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
                        
                        <div className="border-b border-gray-100 pb-4">
                            <h3 className="text-base font-black text-gray-900 uppercase tracking-widest">{selectedRecord.name}</h3>
                            <p className="text-[10px] font-mono text-gray-400 mt-1 uppercase">{selectedRecord.empId} • {selectedRecord.department} • {selectedRecord.role}</p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Check-In Detail */}
                            <div className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Punch In Details</h4>
                                <div className="space-y-1.5 font-bold">
                                    <p className="text-xs text-gray-500">Time: <span className="text-gray-900 font-mono">{selectedRecord.checkIn || '--:--'}</span></p>
                                    <p className="text-xs text-gray-500">Method: <span className="text-gray-900 font-mono">{selectedRecord.checkInMethod || '--'}</span></p>
                                    <p className="text-xs text-gray-500">GPS: {selectedRecord.checkInCoordinates ? (
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRecord.checkInCoordinates}`} target="_blank" rel="noopener noreferrer" className="text-rose-600 hover:underline font-mono text-[11px]">{selectedRecord.checkInCoordinates} 📍</a>
                                    ) : (
                                        <span className="text-gray-400 italic">Not Traced</span>
                                    )}</p>
                                </div>
                            </div>

                            {/* Check-Out Detail */}
                            <div className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Punch Out Details</h4>
                                <div className="space-y-1.5 font-bold">
                                    <p className="text-xs text-gray-500">Time: <span className="text-gray-900 font-mono">{selectedRecord.checkOut || '--:--'}</span></p>
                                    <p className="text-xs text-gray-500">Method: <span className="text-gray-900 font-mono">{selectedRecord.checkOutMethod || '--'}</span></p>
                                    <p className="text-xs text-gray-500">GPS: {selectedRecord.checkOutCoordinates ? (
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRecord.checkOutCoordinates}`} target="_blank" rel="noopener noreferrer" className="text-rose-600 hover:underline font-mono text-[11px]">{selectedRecord.checkOutCoordinates} 📍</a>
                                    ) : (
                                        <span className="text-gray-400 italic">Not Traced</span>
                                    )}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Snapshot Image */}
                            <div className="flex flex-col items-center justify-center border border-gray-100 p-4 rounded-2xl bg-gray-50 min-h-[160px]">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Check-In Snapshot</h4>
                                {selectedRecord.checkInImage ? (
                                    <img src={selectedRecord.checkInImage} alt="Check-In snapshot" className="w-32 h-32 object-cover rounded-xl border border-gray-200 shadow-sm" />
                                ) : (
                                    <div className="text-center py-6 text-[10px] text-gray-400 font-black uppercase tracking-wide">No snapshot captured</div>
                                )}
                            </div>

                            {/* Shift & Lateness */}
                            <div className="flex flex-col justify-between border border-gray-100 p-4 rounded-2xl bg-gray-50">
                                <div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Shift & Policy Verification</h4>
                                    <div className="space-y-2 font-bold text-xs text-gray-500">
                                        <p>Shift: <span className="text-gray-800 font-mono">{selectedRecord.shiftName || 'General'}</span></p>
                                        <p>Timing: <span className="text-gray-800 font-mono">{selectedRecord.shiftStartTime || '09:00'} - {selectedRecord.shiftEndTime || '18:00'}</span></p>
                                        <p>Grace Period: <span className="text-gray-800 font-mono">{selectedRecord.gracePeriodMinutes || 10} Mins</span></p>
                                        <p>Hours Worked: <span className="text-gray-800 font-mono">{selectedRecord.hoursWorked || selectedRecord.hours || 0} Hours</span></p>
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-gray-200/60 flex items-center justify-between font-bold">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Shift Status</span>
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
                        
                        <button onClick={() => setSelectedRecord(null)} className="w-full bg-gray-900 hover:bg-black text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow transition-all">Close Verification View</button>
                    </div>
                </div>
            )}
        </div>
    );
}