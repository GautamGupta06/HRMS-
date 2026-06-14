import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, SectionHeader, MiniBarChart, formatRelativeTime, ACTIVITY_CONFIG } from './SharedComponents';

const OverviewTab = ({ dashData, activityFeed, activityLoading, deptHeadWarning, employees, setTab }) => {
    const navigate = useNavigate();
    const { recruitment, events, holidays, payrollStatus } = dashData || {
        recruitment: { total: 0, screening: 0, interviewing: 0, offered: 0 },
        events: [],
        holidays: [],
        payrollStatus: 'Processed'
    };

    // Calculate today's birthdays
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentDate = today.getDate();

    const birthdayEvents = (employees || [])
        .filter(emp => {
            if (!emp.dob) return false;
            const dob = new Date(emp.dob);
            return dob.getMonth() === currentMonth && dob.getDate() === currentDate;
        })
        .map(emp => ({
            name: `${emp.name} (${emp.role || 'Employee'})`,
            type: 'Birthday',
            details: '🎂 Happy Birthday!',
            date: 'Today'
        }));

    // Deduplicate events to prevent double-displaying today's birthdays
    const uniqueEventsMap = new Map();
    (events || []).forEach(ev => {
        const key = `${ev.name}-${ev.type}`;
        uniqueEventsMap.set(key, ev);
    });
    birthdayEvents.forEach(ev => {
        const cleanName = ev.name.split(' (')[0];
        const key = `${cleanName}-${ev.type}`;
        uniqueEventsMap.set(key, ev);
    });

    const displayEvents = Array.from(uniqueEventsMap.values());

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Department Head Alert */}
            {deptHeadWarning && deptHeadWarning.count > 0 && (
                <div className="flex items-start gap-4 rounded-2xl bg-amber-50 border border-amber-200 p-4 shadow-sm">
                    <span className="text-2xl mt-0.5" role="img" aria-label="warning">⚠️</span>
                    <div className="flex-1">
                        <p className="text-sm font-black text-amber-800">
                            {deptHeadWarning.count} department{deptHeadWarning.count > 1 ? 's have' : ' has'} no Head assigned
                        </p>
                        <p className="text-xs text-amber-600 mt-1">
                            {deptHeadWarning.names.join(', ')}
                        </p>
                    </div>
                    <a
                        href="#report"
                        onClick={(e) => { e.preventDefault(); setTab('report'); }}
                        className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-lg hover:bg-amber-200 transition whitespace-nowrap"
                    >
                        Assign Heads
                    </a>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <Card className="xl:col-span-2 flex flex-col justify-between">
                    <SectionHeader title="Quick Actions" subtitle="Execute high-priority administrative tasks" />
                    <div className="flex flex-wrap gap-3 mt-4">
                        <button
                            type="button"
                            onClick={() => navigate('/admin/CreateUser')}
                            className="flex-1 min-w-35 rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-slate-800 hover:-translate-y-0.5 transition-all"
                        >
                            Add Employee
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/admin/SalaryManagement')}
                            className="flex-1 min-w-35 rounded-xl bg-rose-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-rose-700 hover:-translate-y-0.5 transition-all"
                        >
                            Run Payroll
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/admin/RecruitmentManagement')}
                            className="flex-1 min-w-35 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-600 hover:-translate-y-0.5 transition-all"
                        >
                            Post Job
                        </button>
                    </div>
                </Card>
                <Card className="flex flex-col justify-between">
                    <SectionHeader title="Payroll Status" />
                    <div className="mt-2">
                        <div className="flex items-center gap-3">
                            <div className="relative flex h-3 w-3">
                                {payrollStatus?.toLowerCase() === 'pending' ? (
                                    <>
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                                    </>
                                ) : payrollStatus?.toLowerCase() === 'processing' ? (
                                    <>
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                                    </>
                                ) : (
                                    <>
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                                    </>
                                )}
                            </div>
                            <p className="text-3xl font-black text-slate-900">{payrollStatus || 'Unknown'}</p>
                        </div>
                        <p className="mt-2 text-sm font-medium text-slate-500">
                            {payrollStatus?.toLowerCase() === 'pending'
                                ? 'Awaiting payroll processing for the current cycle.'
                                : payrollStatus?.toLowerCase() === 'processing'
                                    ? 'Payroll is currently being processed.'
                                    : 'Current cycle has been disbursed successfully.'}
                        </p>
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue vs Salary Widget */}
                <Card>
                    <div className="flex justify-between items-start mb-4">
                        <SectionHeader title="Financial Overview" subtitle="Live Revenue vs Salary Cost" />
                        {!dashData?.revenueVsSalary?.isFinancialApiConnected && (
                            <span className="rounded-full bg-rose-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-rose-700">
                                Disconnected
                            </span>
                        )}
                        {dashData?.revenueVsSalary?.isFinancialApiConnected && (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700 flex items-center gap-1">
                                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div> Connected
                            </span>
                        )}
                    </div>
                    <div className="mt-4 flex gap-6 h-28 items-end">
                        <div className="flex-1 flex flex-col items-center gap-2 relative group">
                            <span className="text-[10px] font-black text-emerald-600 mb-1">
                                ₹{dashData?.revenueVsSalary?.revenue?.toLocaleString() || 0}
                            </span>
                            <div
                                className="w-full rounded-t-lg bg-emerald-500 transition-all duration-1000"
                                style={{ height: `${dashData?.revenueVsSalary?.isFinancialApiConnected ? '80%' : '5%'}` }}
                            ></div>
                            <p className="text-xs font-bold text-slate-500 uppercase">Revenue</p>
                        </div>
                        <div className="flex-1 flex flex-col items-center gap-2 relative group">
                            <span className="text-[10px] font-black text-rose-600 mb-1">
                                ₹{dashData?.revenueVsSalary?.salaryCost?.toLocaleString() || 0}
                            </span>
                            <div
                                className="w-full rounded-t-lg bg-rose-400 transition-all duration-1000"
                                style={{ height: `${(dashData?.revenueVsSalary?.salaryCost > 0) ? '35%' : '5%'}` }}
                            ></div>
                            <p className="text-xs font-bold text-slate-500 uppercase">Salary</p>
                        </div>
                    </div>
                    {!dashData?.revenueVsSalary?.isFinancialApiConnected && (
                        <div className="mt-4 text-center">
                            <p className="text-xs text-slate-400 mb-2">Connect QuickBooks/Stripe API in Settings</p>
                            <button onClick={() => navigate('/admin/Settings')} className="text-[10px] font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded cursor-pointer hover:bg-rose-100 transition-colors">
                                Connect API
                            </button>
                        </div>
                    )}
                </Card>

                <Card>
                    <SectionHeader title="Recruitment Pipeline" />
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 transition-colors hover:bg-slate-100">
                            <p className="text-[10px] font-bold uppercase text-slate-400">Total</p>
                            <p className="text-2xl font-black text-slate-900 mt-1">{recruitment.total}</p>
                        </div>
                        <div className="rounded-xl bg-rose-50 p-4 border border-rose-100 transition-colors hover:bg-rose-100">
                            <p className="text-[10px] font-bold uppercase text-rose-400">Screen</p>
                            <p className="text-2xl font-black text-rose-700 mt-1">{recruitment.screening}</p>
                        </div>
                        <div className="rounded-xl bg-amber-50 p-4 border border-amber-100 transition-colors hover:bg-amber-100">
                            <p className="text-[10px] font-bold uppercase text-amber-500">Interview</p>
                            <p className="text-2xl font-black text-amber-600 mt-1">{recruitment.interviewing}</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-100 transition-colors hover:bg-emerald-100">
                            <p className="text-[10px] font-bold uppercase text-emerald-500">Offered</p>
                            <p className="text-2xl font-black text-emerald-600 mt-1">{recruitment.offered}</p>
                        </div>
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* A1: Real Activity Feed */}
                <Card>
                    <SectionHeader title="Recent Activity" subtitle="Live HR system events" />
                    {activityLoading ? (
                        <div className="space-y-3 mt-2">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                            ))}
                        </div>
                    ) : activityFeed.length > 0 ? (
                        <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                            {activityFeed.map((item, idx) => {
                                const cfg = ACTIVITY_CONFIG[item.type] || ACTIVITY_CONFIG.hire;
                                return (
                                    <div key={idx} className={`border-l-2 ${cfg.color} pl-3 py-1`}>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-sm" role="img" aria-hidden="true">{cfg.icon}</span>
                                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{cfg.label}</span>
                                        </div>
                                        <p className="text-xs font-semibold text-slate-800 mt-0.5 leading-snug">{item.message}</p>
                                        <p className="text-[9px] font-bold uppercase text-slate-400 mt-1 tracking-wider">{formatRelativeTime(item.time)}</p>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 italic">No recent activity found.</p>
                    )}
                </Card>
                <Card>
                    <SectionHeader title="Events & Anniversaries" />
                    <div className="space-y-3">
                        {displayEvents && displayEvents.length > 0 ? displayEvents.map((ev, idx) => (
                            <div key={idx} className="flex justify-between items-center rounded-xl bg-slate-50 p-3 border border-slate-100">
                                <div>
                                    <p className="text-sm font-bold text-slate-900">{ev.name}</p>
                                    <p className="text-[10px] font-semibold text-slate-500 uppercase">{ev.type} {ev.details && `• ${ev.details}`}</p>
                                </div>
                                <span className={`text-[10px] font-black uppercase px-2 py-1 rounded border shadow-sm ${ev.type === 'Birthday' ? 'bg-amber-100 border-amber-200 text-amber-700' : 'bg-white border-slate-200 text-slate-600'}`}>{ev.date}</span>
                            </div>
                        )) : <p className="text-xs text-slate-400">No events this month.</p>}
                    </div>
                </Card>
                <Card>
                    <SectionHeader title="Upcoming Holidays" />
                    <div className="space-y-3">
                        {holidays && holidays.length > 0 ? holidays.map((hol, idx) => (
                            <div key={idx} className="flex justify-between items-center rounded-xl bg-sky-50 border border-sky-100 p-3">
                                <p className="text-sm font-bold text-sky-900">{hol.name}</p>
                                <span className="text-[10px] font-black uppercase text-rose-700">{new Date(hol.date).toLocaleDateString()}</span>
                            </div>
                        )) : <p className="text-xs text-slate-400">No upcoming holidays.</p>}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default OverviewTab;
