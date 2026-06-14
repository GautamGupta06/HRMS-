import React from 'react';

// --- REUSABLE MICRO-COMPONENTS ---
const Card = ({ children, className = '' }) => (
    <div className={`rounded-2xl border border-slate-200/60 bg-white p-6 shadow-sm hover:shadow-md transition-shadow duration-300 ${className}`}>
        {children}
    </div>
);

const SectionHeader = ({ title, subtitle }) => (
    <div className="mb-5">
        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">{title}</h3>
        {subtitle && <p className="text-sm font-semibold text-slate-600 mt-1">{subtitle}</p>}
    </div>
);

const MiniBarChart = ({ data }) => {
    const maxHeadcount = Math.max(...data.map((item) => item.headcount || 0), 1);
    const maxAttrition = Math.max(...data.map((item) => item.attritionRate || 0), 1);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 sm:grid-cols-4">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Headcount</div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Attrition</div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Scale</div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Live</div>
            </div>
            <div className="space-y-4">
                {data.map((item) => {
                    const headcountWidth = Math.max(10, Math.round(((item.headcount || 0) / maxHeadcount) * 100));
                    const attritionWidth = Math.max(6, Math.round(((item.attritionRate || 0) / maxAttrition) * 100));

                    return (
                        <div key={item.departmentName} className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-black text-slate-900">{item.departmentName}</p>
                                    <p className="text-[11px] font-semibold text-slate-500">{item.headcount} employees • {item.attritionRate}% attrition</p>
                                </div>
                                <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 border border-slate-200">
                                    {item.avgSalary ? `₹${Number(item.avgSalary).toLocaleString()}` : '—'}
                                </span>
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <span className="w-20 shrink-0 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Headcount</span>
                                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
                                        <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${headcountWidth}%` }} />
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="w-20 shrink-0 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Attrition</span>
                                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
                                        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${attritionWidth}%` }} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// --- TAB COMPONENTS ---

// Helper: format relative time
const formatRelativeTime = (dateStr) => {
    if (!dateStr) return '';
    const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
};

// Activity type config
const ACTIVITY_CONFIG = {
    hire: { color: 'border-emerald-500', icon: '🎯', label: 'New Hire' },
    leave: { color: 'border-amber-400', icon: '🗓️', label: 'Leave' },
    attendance: { color: 'border-sky-500', icon: '✅', label: 'Attendance' },
    payroll: { color: 'border-rose-500', icon: '💰', label: 'Payroll' },
};

const OrgChart = ({ designations, onNodeClick }) => {
    if (!designations || designations.length === 0) {
        return <div className="text-sm text-slate-500 flex h-full items-center justify-center">No designations available</div>;
    }

    const sorted = [...designations].sort((a, b) => (a.level || Infinity) - (b.level || Infinity));

    return (
        <div className="flex flex-col items-center space-y-6 w-full max-w-full">
            {sorted.map((d, i) => (
                <div key={d._id || i} className="flex flex-col items-center relative group">
                    <div 
                        onClick={() => onNodeClick(d)}
                        className="bg-white border-2 border-slate-200 rounded-xl p-4 w-64 shadow-sm hover:border-rose-400 hover:shadow-md transition-all cursor-pointer z-10 relative text-center"
                    >
                        <h4 className="font-black text-slate-800">{d.title}</h4>
                        <div className="flex items-center justify-center gap-2 mt-2">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-md">Lvl {d.level}</span>
                            {d.salaryGrade && <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest bg-rose-50 px-2 py-0.5 rounded-md">{d.salaryGrade}</span>}
                        </div>
                    </div>
                    {i < sorted.length - 1 && (
                        <div className="w-0.5 h-6 bg-slate-200 group-hover:bg-rose-200 transition-colors"></div>
                    )}
                </div>
            ))}
        </div>
    );
};

export { Card, SectionHeader, MiniBarChart, formatRelativeTime, ACTIVITY_CONFIG, OrgChart };
