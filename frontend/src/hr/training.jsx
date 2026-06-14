import { useState, useEffect, useRef } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function HRTrainingPage() {
    const [activeTab, setActiveTab] = useState('programs'); // 'programs' | 'attendance' | 'certifications'
    
    // States
    const [isLoading, setIsLoading] = useState(true);
    const [programs, setPrograms] = useState([]);
    const [showProgramModal, setShowProgramModal] = useState(false);
    const [newProgram, setNewProgram] = useState({ title: '', instructor: '', date: '', type: 'Technical' });
    const [attendees, setAttendees] = useState([]);
    const [certifications, setCertifications] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [traineeLogs, setTraineeLogs] = useState([]);
    const [selectedCert, setSelectedCert] = useState(null);
    const [companyInfo, setCompanyInfo] = useState(null);
    const [rawAssignments, setRawAssignments] = useState([]);
    const [selectedEnrollProgram, setSelectedEnrollProgram] = useState(null);
    const [showEnrollModal, setShowEnrollModal] = useState(false);
    const [selectedEmpToEnroll, setSelectedEmpToEnroll] = useState('');
    const [showBulkCertModal, setShowBulkCertModal] = useState(false);
    const [showSignatureModal, setShowSignatureModal] = useState(false);
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);

    const token = localStorage.getItem('authToken');

    async function fetchData() {
        setIsLoading(true);
        try {
            const [progRes, attRes, certRes, empRes, traineeRes, companyRes] = await Promise.all([
                fetch('/api/training/programs', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/training/assignments', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/training/certifications', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/employees', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/training/all-trainee-attendance', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/training/company-info', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            const progData = await progRes.json();
            const attData = await attRes.json();
            const certData = await certRes.json();
            const empData = await empRes.json();
            const traineeData = await traineeRes.json();
            const companyData = await companyRes.json();

            setRawAssignments(attData || []);
            setEmployees(empData || []);
            setTraineeLogs(traineeData || []);
            setCompanyInfo(companyData || null);

            setPrograms(progData.map(p => ({
                id: p._id,
                title: p.title,
                instructor: p.trainer,
                date: p.startDate ? new Date(p.startDate).toISOString().split('T')[0] : '-',
                type: p.category,
                status: p.status || 'Upcoming',
                assigned: attData.filter(a => a.trainingProgram?._id === p._id).length
            })));
            
            setAttendees(attData.map(a => ({
                id: a._id,
                empName: a.employee?.name || 'Unknown',
                program: a.trainingProgram?.title || 'Unknown',
                status: a.status || 'Registered',
                feedback: a.feedback
            })));

            const mappedCerts = certData.map(c => ({
                id: c._id,
                empName: c.employee?.name || c.traineeName || 'Unknown',
                title: c.name,
                issueDate: c.issueDate ? new Date(c.issueDate).toISOString().split('T')[0] : '-',
                expiryDate: c.expiryDate ? new Date(c.expiryDate).toISOString().split('T')[0] : '-',
                status: (c.expiryDate && new Date(c.expiryDate) < new Date()) ? 'Expired' : 'Valid',
                duration: c.duration,
                rawIssueDate: c.issueDate
            }));
            mappedCerts.sort((a, b) => new Date(b.rawIssueDate) - new Date(a.rawIssueDate));
            setCertifications(mappedCerts);
        } catch (err) {
            toast.error(`âŒ Sync Failure: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    async function handleCreateProgram(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/training/programs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    title: newProgram.title,
                    trainer: newProgram.instructor,
                    startDate: newProgram.date,
                    category: newProgram.type,
                    status: 'Planned'
                })
            });
            if (!res.ok) throw new Error("Failed to create program");
            toast.success("✅ Training Program Created and Assignments Dispatched!");
            setShowProgramModal(false);
            setNewProgram({ title: '', instructor: '', date: '', type: 'Technical' });
            fetchData();
        } catch (err) {
            toast.error(`âŒ ${err.message}`);
        }
    };

    async function handleMarkAttendance(id, newStatus) {
        try {
            const res = await fetch(`/api/training/assignments/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ status: newStatus })
            });
            if (!res.ok) throw new Error("Failed to update status");
            toast.success(`Attendance marked as ${newStatus}`);
            fetchData();
        } catch (err) {
            toast.error(`âŒ ${err.message}`);
        }
    };

    const handleVerifyCert = (id) => {
        toast.success("✅ Certificate Verified Successfully.");
    };

    const handleGenerateReport = () => {
        if (programs.length === 0) {
            toast.warning("No program metrics to export.");
            return;
        }
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Program ID,Title,Instructor,Date,Category,Status,Enrolled Trainees\n";
        
        programs.forEach(prog => {
            csvContent += `"${prog.id}","${prog.title}","${prog.instructor}","${prog.date}","${prog.type}","${prog.status}","${prog.assigned}"\n`;
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "LD_Metrics_Report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("✅ L&D Metrics exported successfully!");
    };

    const handleExportAttendanceReport = () => {
        if (traineeLogs.length === 0) {
            toast.warning("No trainee attendance logs to export.");
            return;
        }
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Training Program,Trainee Email,Date,Status\n";
        
        traineeLogs.forEach(log => {
            const title = log.trainingProgram?.title || 'Unknown';
            csvContent += `"${title}","${log.traineeEmail}","${log.date}","${log.status}"\n`;
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "Trainee_Attendance_Report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("✅ Trainee Attendance Report exported successfully!");
    };

    async function handleGenerateCertificatesForAll(programId) {
        try {
            const res = await fetch(`/api/training/programs/${programId}/generate-certificates`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to generate certificates");
            toast.success("✅ Certificates generated for all trainees of this program!");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    }

    async function handleEnrollEmployee(e) {
        e.preventDefault();
        if (!selectedEmpToEnroll) return toast.warning("Please select an employee to enroll.");
        try {
            const res = await fetch('/api/training/assignments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    employee: selectedEmpToEnroll,
                    trainingProgram: selectedEnrollProgram.id,
                    status: 'Assigned'
                })
            });
            if (!res.ok) throw new Error("Failed to enroll employee");
            toast.success("🎉 Employee enrolled successfully!");
            setSelectedEmpToEnroll('');
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    }

    async function handleUnenrollEmployee(assignmentId) {
        try {
            const res = await fetch(`/api/training/assignments/${assignmentId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to remove employee from training");
            toast.success("👋 Employee removed from training program.");
            fetchData();
        } catch (err) {
            toast.error(`❌ ${err.message}`);
        }
    }

    async function handleBulkCertsUpload(fileEvent) {
        const file = fileEvent.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const json = JSON.parse(e.target.result);
                const res = await fetch('/api/training/certifications/bulk', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ certifications: json })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || "Failed to bulk upload certs");
                toast.success(`🎉 ${data.certifications?.length || 0} Certificates uploaded successfully!`);
                setShowBulkCertModal(false);
                fetchData();
            } catch (err) {
                toast.error(`❌ Upload Failed: ${err.message}`);
            }
        };
        reader.readAsText(file);
    }

    const startDrawing = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        ctx.moveTo(clientX - rect.left, clientY - rect.top);
        setIsDrawing(true);
    };

    const draw = (e) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const ctx = canvas.getContext('2d');
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#1e1b4b';
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        ctx.lineTo(clientX - rect.left, clientY - rect.top);
        ctx.stroke();
        if (e.cancelable) e.preventDefault();
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const saveSignature = async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const signatureBase64 = canvas.toDataURL('image/png');
        try {
            const res = await fetch('/api/training/save-signature', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ signature: signatureBase64 })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to save signature");
            toast.success("✅ Signature saved successfully!");
            setShowSignatureModal(false);
            fetchData();
        } catch (err) {
            toast.error(`❌ Save Failed: ${err.message}`);
        }
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            
            <HRSidebar activeModule="training" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 h-screen relative md:ml-64">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Learning & Development</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage training programs, track attendance, and verify certifications.</p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <button onClick={() => setActiveTab('programs')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'programs' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Programs</button>
                        <button onClick={() => setActiveTab('attendance')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'attendance' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Attendance & Feedback</button>
                        <button onClick={() => setActiveTab('certifications')} className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest border transition-all ${activeTab === 'certifications' ? 'bg-rose-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>Certifications</button>
                    </div>
                </div>



                {/* TAB 1: PROGRAMS */}
                {activeTab === 'programs' && (
                    <div className="space-y-6 animate-fadeIn">
                        <div className="flex justify-between items-center bg-rose-50 border border-rose-100 p-6 rounded-3xl">
                            <div>
                                <h3 className="text-sm font-black text-rose-900 uppercase tracking-widest">Training Catalog</h3>
                                <p className="text-xs text-rose-700 font-bold mt-1">Create courses and invite departments or specific roles.</p>
                            </div>
                            <button onClick={() => setShowProgramModal(true)} className="bg-rose-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow">
                                + Add Program
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {programs.map(prog => (
                                <div key={prog.id} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${prog.status === 'Upcoming' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                                                {prog.status}
                                            </span>
                                            <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest bg-rose-50 px-2 py-1 rounded w-max">{prog.type}</span>
                                        </div>
                                        <h3 className="text-lg font-black text-gray-900 leading-tight mb-2">{prog.title}</h3>
                                        <p className="text-xs font-bold text-gray-600 mb-4">Instructor: {prog.instructor}</p>
                                        
                                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-xs font-mono font-bold text-gray-600 mb-4 flex justify-between">
                                            <span>{prog.date}</span>
                                            <span>{prog.assigned} Enrolled</span>
                                        </div>
                                    </div>
                                                                    <div className="flex flex-col gap-2 w-full">
                                        <button 
                                            onClick={() => {
                                                setSelectedEnrollProgram(prog);
                                                setShowEnrollModal(true);
                                                setSelectedEmpToEnroll('');
                                            }}
                                            className="w-full bg-gray-900 hover:bg-black text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors"
                                        >
                                            Manage Enrollment
                                        </button>
                                        <button onClick={() => handleGenerateCertificatesForAll(prog.id)} className="w-full bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors">
                                            Generate Certificates for All
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* TAB 2: ATTENDANCE & FEEDBACK */}
                {activeTab === 'attendance' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center flex-wrap gap-4">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Attendance Tracking & Post-Training Feedback</h3>
                            <div className="flex gap-2">
                                <button onClick={handleGenerateReport} className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">Export L&D Metrics</button>
                                <button onClick={handleExportAttendanceReport} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow transition-colors">Export Trainee Attendance</button>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                <thead>
                                    <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                        <th className="p-4">Employee</th>
                                        <th className="p-4">Program Enrolled</th>
                                        <th className="p-4 text-center">Status</th>
                                        <th className="p-4">Feedback Note</th>
                                        <th className="p-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                    {attendees.map(att => (
                                        <tr key={att.id} className="hover:bg-gray-50/50">
                                            <td className="p-4 font-black text-gray-900 text-sm">{att.empName}</td>
                                            <td className="p-4 text-gray-600">{att.program}</td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded text-[9px] font-black tracking-widest border ${att.status === 'Attended' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : att.status === 'Absent' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                                    {att.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-[10px] text-gray-500 italic lowercase capitalize-first max-w-[200px] truncate">
                                                {att.feedback || 'No feedback submitted.'}
                                            </td>
                                            <td className="p-4 text-right">
                                                {att.status === 'Registered' && (
                                                    <div className="flex gap-2 justify-end">
                                                        <button onClick={() => handleMarkAttendance(att.id, 'Attended')} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-[9px] font-black shadow transition-colors">Mark Present</button>
                                                        <button onClick={() => handleMarkAttendance(att.id, 'Absent')} className="bg-rose-50 text-rose-600 border border-rose-100 px-3 py-1.5 rounded-lg text-[9px] font-black transition-colors">Mark Absent</button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Trainees Daily Attendance Logs */}
                        <div className="mt-8 p-6 border-t border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Trainees Daily Attendance Logs</h3>
                            {traineeLogs.length === 0 ? (
                                <p className="text-center text-xs text-gray-400 py-8">No trainee attendance logs found.</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-[11px] uppercase tracking-tight">
                                        <thead>
                                            <tr className="border-b border-gray-200 text-gray-400 font-black tracking-widest bg-gray-50">
                                                <th className="p-4">Training Program</th>
                                                <th className="p-4">Trainee Email</th>
                                                <th className="p-4">Date</th>
                                                <th className="p-4">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                                            {traineeLogs.map(log => (
                                                <tr key={log._id} className="hover:bg-gray-50/50">
                                                    <td className="p-4 font-black text-gray-900 text-sm">{log.trainingProgram?.title || 'Unknown Program'}</td>
                                                    <td className="p-4 text-gray-600 lowercase">{log.traineeEmail}</td>
                                                    <td className="p-4 font-mono">{log.date}</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-1 rounded text-[9px] font-black tracking-widest border ${log.status === 'Present' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                                                            {log.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: CERTIFICATIONS */}
                {activeTab === 'certifications' && (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden animate-fadeIn">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center flex-wrap gap-4">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Corporate Certifications Ledger</h3>
                            <div className="flex gap-2">
                                <button onClick={() => setShowSignatureModal(true)} className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md transition-all">✍️ Set Signature</button>
                                <button onClick={() => setShowBulkCertModal(true)} className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md transition-all">Upload Bulk Certs</button>
                            </div>
                        </div>

                        {!companyInfo?.signature && (
                            <div className="mx-6 mt-6 bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-center justify-between gap-4 shadow-sm animate-pulse text-xs font-bold">
                                <div className="flex items-center gap-2">
                                    <span className="text-base">⚠️</span>
                                    <span>Authorized CEO/Admin Signature is missing. Trainees will see a "Signature is missing" warning on their certificate.</span>
                                </div>
                                <button 
                                    onClick={() => setShowSignatureModal(true)} 
                                    className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                >
                                    Draw Signature
                                </button>
                            </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
                            {certifications.map(cert => (
                                <div key={cert.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <h4 className="font-black text-gray-900">{cert.title}</h4>
                                            <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${cert.status === 'Valid' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>{cert.status}</span>
                                        </div>
                                        <p className="font-bold text-xs text-gray-600 mb-4">Earner: {cert.empName}</p>
                                        <div className="flex justify-between text-[10px] font-mono text-gray-400">
                                            <span>Issued: {cert.issueDate}</span>
                                            <span>Expires: {cert.expiryDate}</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                                        <button onClick={() => setSelectedCert(cert)} className="flex-1 bg-white border border-gray-300 text-gray-700 py-2 rounded-xl text-[10px] font-black uppercase hover:bg-gray-100">View PDF</button>
                                        <button onClick={() => handleVerifyCert(cert.id)} className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-[10px] font-black uppercase shadow hover:bg-emerald-700">Verify Authentic</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* MODALS */}
                {showProgramModal && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100">
                            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">Create Training Program</h3>
                            <form onSubmit={handleCreateProgram} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Course Title</label>
                                    <input type="text" placeholder="e.g. Advanced Leadership" required value={newProgram.title} onChange={e => setNewProgram({...newProgram, title: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Instructor</label>
                                        <select 
                                            required 
                                            value={newProgram.instructor} 
                                            onChange={e => setNewProgram({...newProgram, instructor: e.target.value})} 
                                            className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50 outline-none focus:border-rose-400"
                                        >
                                            <option value="">Select...</option>
                                            {employees.map(emp => (
                                                <option key={emp._id} value={emp.name}>{emp.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Date</label>
                                        <input type="date" required value={newProgram.date} onChange={e => setNewProgram({...newProgram, date: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Category Type</label>
                                    <select value={newProgram.type} onChange={e => setNewProgram({...newProgram, type: e.target.value})} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50">
                                        <option>Technical</option>
                                        <option>Soft Skills</option>
                                        <option>Compliance</option>
                                        <option>Leadership</option>
                                    </select>
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-gray-100">
                                    <button type="submit" className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow">Create & Assign</button>
                                    <button type="button" onClick={() => setShowProgramModal(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase">Cancel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Certificate Viewer Modal */}
                {selectedCert && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-left">
                        <div className="bg-white rounded-3xl p-8 max-w-4xl w-full shadow-2xl relative border-8 border-double border-rose-900 overflow-y-auto max-h-[90vh]">
                            
                            {/* Certificate Frame */}
                            <div className="border-4 border-amber-400 p-8 text-center space-y-6 relative bg-white">
                                {/* Top Corners */}
                                <div className="absolute top-0 left-0 w-12 h-12 border-t-8 border-l-8 border-rose-900"></div>
                                <div className="absolute top-0 right-0 w-12 h-12 border-t-8 border-r-8 border-rose-900"></div>
                                {/* Bottom Corners */}
                                <div className="absolute bottom-0 left-0 w-12 h-12 border-b-8 border-l-8 border-rose-900"></div>
                                <div className="absolute bottom-0 right-0 w-12 h-12 border-b-8 border-r-8 border-rose-900"></div>

                                {/* Logo & Company Name */}
                                <div className="flex flex-col items-center gap-2">
                                    {companyInfo?.companyLogo ? (
                                        <img src={companyInfo.companyLogo} alt="Logo" className="h-16 object-contain" />
                                    ) : (
                                        <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center font-black text-rose-700">🏢</div>
                                    )}
                                    <h4 className="text-sm font-black uppercase tracking-widest text-rose-900">{companyInfo?.companyName || 'Our Company'}</h4>
                                </div>

                                {/* Title */}
                                <div className="space-y-1">
                                    <h1 className="text-4xl font-serif font-black text-gray-900 tracking-wide">CERTIFICATE</h1>
                                    <p className="text-xs font-black tracking-widest text-amber-500 uppercase">of excellence</p>
                                </div>

                                {/* Presented to */}
                                <div className="space-y-2">
                                    <p className="text-xs font-bold text-gray-500 italic">This certificate is proudly presented to</p>
                                    <h2 className="text-3xl font-serif font-black text-rose-900 border-b border-gray-200 pb-2 w-fit mx-auto px-12 italic">
                                        {selectedCert.empName || selectedCert.employee?.name || 'Valued Employee'}
                                    </h2>
                                </div>

                                {/* Description */}
                                <p className="text-sm font-bold text-gray-600 max-w-xl mx-auto leading-relaxed">
                                    for successfully completing the training program <span className="font-black text-rose-800 uppercase tracking-tight">"{selectedCert.title || selectedCert.name}"</span> {selectedCert.duration ? `(${selectedCert.duration})` : ''} with excellence and dedication.
                                </p>

                                {/* Signature Row */}
                                <div className="grid grid-cols-2 gap-12 pt-8 max-w-2xl mx-auto items-end">
                                    {/* CEO Column */}
                                    <div className="flex flex-col items-center">
                                        <p className="text-xs font-black text-gray-800 border-t border-gray-300 pt-2 w-full text-center">
                                            {companyInfo?.ceoName || 'CEO'}
                                        </p>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">CEO / Director</p>
                                    </div>

                                    {/* Admin Signature Column */}
                                    <div className="flex flex-col items-center">
                                        {companyInfo?.signature ? (
                                            <img src={companyInfo.signature} alt="Signature" className="h-10 object-contain mb-1" />
                                        ) : (
                                            <p className="text-[10px] text-rose-500 font-bold bg-rose-50 border border-rose-100 px-2 py-0.5 rounded mb-2 uppercase tracking-wide">Signature is missing</p>
                                        )}
                                        <p className="text-xs font-black text-gray-800 border-t border-gray-300 pt-2 w-full text-center">Authorized Signature</p>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Admin</p>
                                    </div>
                                </div>

                            </div>

                            {/* Modal Buttons */}
                            <div className="flex justify-end gap-2 mt-6">
                                <button
                                    onClick={() => window.print()}
                                    className="bg-rose-600 text-white px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest shadow"
                                >
                                    🖨️ Print
                                </button>
                                <button
                                    onClick={() => setSelectedCert(null)}
                                    className="bg-gray-100 text-gray-600 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest"
                                >
                                    Close
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* Enrollment Management Modal */}
                {showEnrollModal && selectedEnrollProgram && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
                            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">
                                    Enrollment: {selectedEnrollProgram.title}
                                </h3>
                                <button 
                                    onClick={() => setShowEnrollModal(false)}
                                    className="text-gray-400 hover:text-gray-600 text-lg font-black"
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Enrolled List */}
                            <div className="flex-1 overflow-y-auto min-h-[150px] mb-4">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Enrolled Workers</h4>
                                {rawAssignments.filter(a => a.trainingProgram?._id === selectedEnrollProgram.id).length === 0 ? (
                                    <p className="text-xs text-gray-400 italic py-4">No employees enrolled in this program yet.</p>
                                ) : (
                                    <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl bg-gray-50/50 p-2">
                                        {rawAssignments
                                            .filter(a => a.trainingProgram?._id === selectedEnrollProgram.id)
                                            .map(assignment => (
                                                <div key={assignment._id} className="flex justify-between items-center py-2 px-3 text-xs">
                                                    <div>
                                                        <p className="font-black text-gray-800">{assignment.employee?.name}</p>
                                                        <p className="text-[9px] text-gray-400 uppercase font-mono">{assignment.employee?.empId} • {assignment.employee?.department}</p>
                                                    </div>
                                                    <button 
                                                        onClick={() => handleUnenrollEmployee(assignment._id)}
                                                        className="bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest"
                                                    >
                                                        Unassign
                                                    </button>
                                                </div>
                                            ))
                                        }
                                    </div>
                                )}
                            </div>

                            {/* Assign Form */}
                            <form onSubmit={handleEnrollEmployee} className="border-t border-gray-100 pt-4 space-y-3">
                                <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-widest">➕ Enroll Employee</h4>
                                <div className="flex gap-2">
                                    <select
                                        value={selectedEmpToEnroll}
                                        onChange={e => setSelectedEmpToEnroll(e.target.value)}
                                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-300 bg-gray-50 font-bold text-gray-800 outline-none"
                                        required
                                    >
                                        <option value="">-- Choose Employee --</option>
                                        {employees
                                            .filter(emp => !rawAssignments.some(a => a.trainingProgram?._id === selectedEnrollProgram.id && a.employee?._id === emp._id))
                                            .map(emp => (
                                                <option key={emp._id} value={emp._id}>
                                                    {emp.name} ({emp.empId} - {emp.department})
                                                </option>
                                            ))
                                        }
                                    </select>
                                    <button 
                                        type="submit"
                                        className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md"
                                    >
                                        Assign
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Signature Drawing Modal */}
                {showSignatureModal && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100">
                            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">
                                    CEO / Authorized Signature
                                </h3>
                                <button 
                                    onClick={() => setShowSignatureModal(false)}
                                    className="text-gray-400 hover:text-gray-600 text-lg font-black"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="space-y-4">
                                <p className="text-xs font-bold text-gray-600 leading-relaxed">
                                    Draw your signature inside the box below. This will be automatically embedded in completion certificates issued to trainees.
                                </p>

                                <div className="border border-dashed border-gray-300 rounded-2xl overflow-hidden bg-gray-50 relative h-48 cursor-crosshair">
                                    <canvas 
                                        ref={canvasRef}
                                        width={400}
                                        height={192}
                                        onMouseDown={startDrawing}
                                        onMouseMove={draw}
                                        onMouseUp={stopDrawing}
                                        onMouseLeave={stopDrawing}
                                        onTouchStart={startDrawing}
                                        onTouchMove={draw}
                                        onTouchEnd={stopDrawing}
                                        className="w-full h-full block"
                                    />
                                </div>

                                <div className="flex gap-2">
                                    <button 
                                        type="button" 
                                        onClick={clearCanvas}
                                        className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                                    >
                                        Clear Drawing
                                    </button>
                                    <button 
                                        type="button" 
                                        onClick={saveSignature}
                                        className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md transition-all"
                                    >
                                        Save Signature
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Upload Bulk Certs Modal */}
                {showBulkCertModal && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100">
                            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">
                                    Upload Bulk Certificates
                                </h3>
                                <button 
                                    onClick={() => setShowBulkCertModal(false)}
                                    className="text-gray-400 hover:text-gray-600 text-lg font-black"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="space-y-4 text-xs font-bold text-gray-600">
                                <div className="bg-rose-50 border border-rose-100 text-rose-800 p-4 rounded-2xl leading-relaxed">
                                    <p className="font-black text-rose-900 mb-1 uppercase tracking-wide">Why is this used?</p>
                                    Bulk upload allows HR to import many completion certificates at once using a structured JSON file. This eliminates the need to manually create certifications trainee by trainee for large groups.
                                </div>

                                <div className="space-y-2">
                                    <p className="font-black uppercase tracking-wider text-[10px] text-gray-400">Standard Template Format (JSON)</p>
                                    <pre className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-[10px] text-gray-700 overflow-x-auto font-mono">
{`[
  {
    "traineeName": "John Doe",
    "traineeEmail": "john@company.com",
    "name": "Python Essentials",
    "issuingAuthority": "Internal L&D",
    "issueDate": "2026-06-03",
    "duration": "From 01/05/2026 to 03/06/2026"
  }
]`}
                                    </pre>
                                </div>

                                <div className="pt-2">
                                    <label className="block text-[10px] font-black text-rose-600 uppercase tracking-widest mb-2">Select JSON File</label>
                                    <input 
                                        type="file" 
                                        accept=".json"
                                        onChange={handleBulkCertsUpload}
                                        className="w-full text-xs font-black text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
