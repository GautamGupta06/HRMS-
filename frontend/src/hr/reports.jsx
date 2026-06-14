import { useState } from 'react';
import HRSidebar from '../components/HRSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

function flattenRecord(module, record) {
    switch(module) {
        case 'Employee':
            return {
                'Emp ID': record.empId || '-',
                'Name': record.name || '-',
                'Email': record.email || '-',
                'Department': record.department || '-',
                'Position': record.positionLevel || '-',
                'Status': record.status || '-',
                'Join Date': record.joinDate ? new Date(record.joinDate).toLocaleDateString() : '-'
            };
        case 'Attendance':
            return {
                'Emp ID': record.employeeId?.empId || '-',
                'Employee Name': record.employeeId?.name || '-',
                'Department': record.employeeId?.department || '-',
                'Date': record.date || '-',
                'Status': record.status || '-',
                'Check In': record.checkIn || '-',
                'Check Out': record.checkOut || '-',
                'Work Hours': record.workHours || 0
            };
        case 'Payslip':
            return {
                'Emp ID': record.employeeId?.empId || '-',
                'Employee Name': record.employeeId?.name || '-',
                'Department': record.employeeId?.department || '-',
                'Month': record.month || '-',
                'Basic Pay': record.basicPay || 0,
                'HRA': record.hra || 0,
                'Net Pay': record.netPay || 0,
                'Status': record.status || '-'
            };
        case 'Candidate':
            return {
                'Name': record.name || '-',
                'Email': record.email || '-',
                'Phone': record.phone || '-',
                'Role Title': record.jobId?.title || '-',
                'Department': record.jobId?.department || '-',
                'Status': record.status || '-',
                'AI Score': record.aiScore || '-'
            };
        case 'PerformanceReview':
            return {
                'Emp ID': record.employee?.empId || '-',
                'Employee Name': record.employee?.name || '-',
                'Department': record.employee?.department || '-',
                'Reviewer': record.reviewer?.name || '-',
                'Rating': record.rating || '-',
                'Status': record.status || '-',
                'Comments': record.overallComments || '-'
            };
        case 'TrainingAssignment':
            return {
                'Emp ID': record.employee?.empId || '-',
                'Employee Name': record.employee?.name || '-',
                'Department': record.employee?.department || '-',
                'Training Program': record.trainingProgram?.title || '-',
                'Trainer': record.trainingProgram?.trainer || '-',
                'Status': record.status || '-',
                'Completion Date': record.completionDate ? new Date(record.completionDate).toLocaleDateString() : '-',
                'Attendance Score': record.attendanceScore || '-'
            };
        default:
            return record;
    }
}

const generateExcel = (flatData, title) => {
    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">`;
    html += `<head><meta charset="utf-8"/><style>table { border-collapse: collapse; } th { background-color: #4F46E5; color: white; font-weight: bold; } th, td { border: 1px solid #D1D5DB; padding: 8px; text-align: left; }</style></head>`;
    html += `<body><h2>${title}</h2><table><thead><tr>`;
    Object.keys(flatData[0]).forEach(h => html += `<th>${h}</th>`);
    html += `</tr></thead><tbody>`;
    flatData.forEach(r => {
        html += `<tr>`;
        Object.values(r).forEach(v => html += `<td>${v}</td>`);
        html += `</tr>`;
    });
    html += `</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}.xls`;
    a.click();
    URL.revokeObjectURL(url);
};

export default function HRReportsPage() {
    const [selectedReport, setSelectedReport] = useState(null);
    const [exportFormat, setExportFormat] = useState('CSV');
    const [dateRange, setDateRange] = useState('This Month');
    const [isGenerating, setIsGenerating] = useState(false);

    const REPORT_CATEGORIES = [
        { id: 'emp', title: 'Employee Master Data', desc: 'Complete directory, profiles, contact information, and demographic data.', icon: '👥', color: 'bg-rose-50 text-rose-600 border-rose-100' },
        { id: 'att', title: 'Attendance & Leave', desc: 'Punch logs, regularization requests, leave balances, and LOP days.', icon: '⏱️', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
        { id: 'pay', title: 'Payroll & Settlements', desc: 'Salary ledger, bonuses, deductions, and full & final settlement records.', icon: '💸', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
        { id: 'rec', title: 'Recruitment Pipeline', desc: 'Job postings, applicant tracking, interview schedules, and hiring conversion.', icon: '🎯', color: 'bg-rose-50 text-rose-600 border-rose-100' },
        { id: 'perf', title: 'Performance Reviews', desc: 'Appraisal scores, manager feedback, PIP tracking, and promotion logs.', icon: '📈', color: 'bg-amber-50 text-amber-600 border-amber-100' },
        { id: 'trn', title: 'Training & Certifications', desc: 'L&D attendance, program feedback, and verified corporate certificates.', icon: '🎓', color: 'bg-rose-50 text-rose-600 border-rose-100' },
    ];

    async function handleGenerate(e) {
        e.preventDefault();
        setIsGenerating(true);
        toast.info(`Extracting ${selectedReport.title} data...`);
        
        try {
            const moduleMap = {
                'emp': 'Employee',
                'att': 'Attendance',
                'pay': 'Payslip',
                'rec': 'Candidate',
                'perf': 'PerformanceReview',
                'trn': 'TrainingAssignment'
            };

            const backendModule = moduleMap[selectedReport.id] || 'Employee';
            const token = localStorage.getItem('authToken');

            const res = await fetch('/api/reports/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ module: backendModule })
            });
            
            if (!res.ok) throw new Error("Failed to compile report from DB.");
            
            const data = await res.json();
            if (!data || data.length === 0) {
                toast.warn("No data available for this report.");
                return;
            }

            const flatData = data.map(r => flattenRecord(backendModule, r));
            const reportTitle = `${selectedReport.title}_${dateRange.replace(/\s+/g, '_')}`;

            if (exportFormat === 'CSV') {
                const headers = Object.keys(flatData[0]).join(',');
                const rows = flatData.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
                const blob = new Blob([headers + '\n' + rows], { type: 'text/csv;charset=utf-8;' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${reportTitle}.csv`;
                a.click();
                window.URL.revokeObjectURL(url);
            } else if (exportFormat === 'PDF') {
                const doc = new jsPDF({ orientation: 'landscape' });
                doc.setFontSize(16);
                doc.text(selectedReport.title, 14, 15);
                doc.setFontSize(10);
                doc.text(`Generated on: ${new Date().toLocaleDateString()} | Range: ${dateRange}`, 14, 22);
                
                const headers = Object.keys(flatData[0]);
                const rows = flatData.map(r => Object.values(r));
                
                doc.autoTable({
                    head: [headers],
                    body: rows,
                    startY: 28,
                    theme: 'striped',
                    styles: { fontSize: 8 },
                    headStyles: { fillColor: [79, 70, 229] }
                });
                doc.save(`${reportTitle}.pdf`);
            } else if (exportFormat === 'Excel') {
                generateExcel(flatData, reportTitle);
            }
            
            toast.success(`✅ ${exportFormat} Report generated successfully! Download started.`);
        } catch (err) {
            toast.error(`❌ Export Failed: ${err.message}`);
        } finally {
            setIsGenerating(false);
            setSelectedReport(null);
        }
    };

    return (
        <div className="min-h-screen flex bg-white font-sans">
            <ToastContainer position="top-right" autoClose={3000} theme="light" />
            
            <HRSidebar activeModule="reports" />

            <main className="flex-1 p-4 md:p-8 overflow-y-auto space-y-8 h-screen relative md:ml-64">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">Master Reports Hub</h1>
                        <p className="text-sm text-gray-500 mt-1">Generate unified data extractions across all HR modules in CSV, PDF, or Excel formats.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeIn">
                    {REPORT_CATEGORIES.map(report => (
                        <div key={report.id} onClick={() => setSelectedReport(report)} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-lg transition-all cursor-pointer group flex flex-col h-full">
                            <div className="flex items-center gap-4 mb-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${report.color} group-hover:scale-110 transition-transform`}>
                                    {report.icon}
                                </div>
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest leading-tight">{report.title}</h3>
                            </div>
                            <p className="text-xs font-bold text-gray-500 mb-6 flex-1">{report.desc}</p>
                            <button className="w-full bg-gray-50 text-gray-600 border border-gray-200 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600 transition-colors">
                                Configure & Export
                            </button>
                        </div>
                    ))}
                </div>

                {/* EXPORT CONFIGURATION MODAL */}
                {selectedReport && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100 animate-fadeIn">
                            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                                <span className="text-2xl">{selectedReport.icon}</span>
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest leading-tight">Export Setup</h3>
                                    <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">{selectedReport.title}</p>
                                </div>
                            </div>

                            <form onSubmit={handleGenerate} className="space-y-5">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Select Date Range</label>
                                    <select value={dateRange} onChange={e => setDateRange(e.target.value)} disabled={isGenerating} className="w-full p-3 text-sm rounded-xl border border-gray-300 font-bold bg-gray-50 focus:ring-2 focus:ring-rose-500 outline-none">
                                        <option>Today</option>
                                        <option>This Week</option>
                                        <option>This Month</option>
                                        <option>Last Month</option>
                                        <option>Q1 2026</option>
                                        <option>YTD (Year to Date)</option>
                                        <option>All Time</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Export Format</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {['CSV', 'PDF', 'Excel'].map(format => (
                                            <div 
                                                key={format}
                                                onClick={() => !isGenerating && setExportFormat(format)}
                                                className={`cursor-pointer border rounded-xl py-3 text-center flex flex-col items-center justify-center gap-1 transition-all ${exportFormat === format ? 'bg-rose-50 border-rose-500 shadow-sm ring-1 ring-rose-500' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                                            >
                                                <span className={`text-[10px] font-black uppercase tracking-widest ${exportFormat === format ? 'text-rose-700' : 'text-gray-600'}`}>
                                                    {format}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-4 border-t border-gray-100">
                                    <button type="submit" disabled={isGenerating} className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow hover:bg-rose-700 disabled:opacity-70 transition-colors flex justify-center items-center gap-2">
                                        {isGenerating ? <span className="animate-pulse">Generating...</span> : `Download ${exportFormat}`}
                                    </button>
                                    <button type="button" disabled={isGenerating} onClick={() => setSelectedReport(null)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-black text-[10px] uppercase hover:bg-gray-200 transition-colors">
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
