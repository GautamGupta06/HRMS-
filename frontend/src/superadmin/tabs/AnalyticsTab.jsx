import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function AnalyticsTab(props) {
    const {
        selectedCity,
        tooltip,
        isInitialLoading,
        viewMode,
        billingSubTab,
        companies,
        billingStats,
        users,
        tickets,
        settings,
        teamMembers,
        loadingTeam,
        teamForm,
        isTeamLogsModalOpen,
        teamLogs,
        loadingTeamLogs,
        isTeamModalOpen,
        loadingCompanies,
        loadingBilling,
        loadingUsers,
        loadingTickets,
        loadingSettings,
        savingSettings,
        isEditTeamMode,
        selectedTeamMemberId,
        isDeleteTeamModalOpen,
        ssoAnalytics,
        ssoLogs,
        loadingSso,
        teamMemberToDelete,
        reportData,
        selectedReportType,
        scheduledReports,
        newSchedule,
        isReportLoading,
        analyticsData,
        loadingAnalytics,
        analyticsSubTab,
        slackUrl,
        teamsUrl,
        waToken,
        waPhoneId,
        isModalOpen,
        isEditMode,
        selectedCompanyId,
        logoFile,
        selectedCompanyDetails,
        selectedStatusFilter,
        confirmModal,
        userSearchQuery,
        userRoleFilter,
        userStatusFilter,
        userCompanyFilter,
        userDateFilter,
        selectedIpCompanyId,
        ipWhitelistText,
        savingIpWhitelist,
        selectedUserIds,
        isLogsModalOpen,
        selectedUserLogs,
        isMergeModalOpen,
        mergePrimaryId,
        mergeDuplicateId,
        isResetPasswordModalOpen,
        resetPasswordUserId,
        resetPasswordValue,
        isSecurityModalOpen,
        storageMetrics,
        sourcePlatform,
        selectedFile,
        isImporting,
        importStatus,
        retentionDays,
        policyMessage,
        purgeLoading,
        exportFormat,
        dbHealth,
        backups,
        isBackupLoading,
        hrOversightData,
        hrSummary,
        isHrLoading,
        chartTrendsData,
        formData,
        plans,
        broadcasts,
        loadingBroadcasts,
        sendingBroadcast,
        broadcastForm,
        loadingPlans,
        isPlanModalOpen,
        isEditPlanMode,
        selectedPlanId,
        planForm,
        integrationConfig,
        isIntegrationLoading,
        webhookInput,
        showApiKey,
        setActiveTab,
        setIsInitialLoading,
        setViewMode,
        setBillingSubTab,
        setCompanies,
        setBillingStats,
        setUsers,
        setTickets,
        setSettings,
        setTeamMembers,
        setLoadingTeam,
        setTeamForm,
        setIsTeamLogsModalOpen,
        setTeamLogs,
        setLoadingTeamLogs,
        setIsTeamModalOpen,
        setLoadingCompanies,
        setLoadingBilling,
        setLoadingUsers,
        setLoadingTickets,
        setLoadingSettings,
        setSavingSettings,
        setIsEditTeamMode,
        setSelectedTeamMemberId,
        setIsDeleteTeamModalOpen,
        setSsoAnalytics,
        setSsoLogs,
        setLoadingSso,
        setTeamMemberToDelete,
        setReportData,
        setSelectedReportType,
        setScheduledReports,
        setNewSchedule,
        setIsReportLoading,
        setAnalyticsData,
        setLoadingAnalytics,
        setAnalyticsSubTab,
        setSlackUrl,
        setTeamsUrl,
        setWaToken,
        setWaPhoneId,
        setIsModalOpen,
        setIsEditMode,
        setSelectedCompanyId,
        setLogoFile,
        setSelectedCompanyDetails,
        setSelectedStatusFilter,
        setConfirmModal,
        setUserSearchQuery,
        setUserRoleFilter,
        setUserStatusFilter,
        setUserCompanyFilter,
        setUserDateFilter,
        setSelectedIpCompanyId,
        setIpWhitelistText,
        setSavingIpWhitelist,
        setSelectedUserIds,
        setIsLogsModalOpen,
        setSelectedUserLogs,
        setIsMergeModalOpen,
        setMergePrimaryId,
        setMergeDuplicateId,
        setIsResetPasswordModalOpen,
        setResetPasswordUserId,
        setResetPasswordValue,
        setIsSecurityModalOpen,
        setStorageMetrics,
        setSourcePlatform,
        setSelectedFile,
        setIsImporting,
        setImportStatus,
        setRetentionDays,
        setPolicyMessage,
        setPurgeLoading,
        setExportFormat,
        setDbHealth,
        setBackups,
        setIsBackupLoading,
        setHrOversightData,
        setHrSummary,
        setIsHrLoading,
        setChartTrendsData,
        setFormData,
        setPlans,
        setBroadcasts,
        setLoadingBroadcasts,
        setSendingBroadcast,
        setBroadcastForm,
        setLoadingPlans,
        setIsPlanModalOpen,
        setIsEditPlanMode,
        setSelectedPlanId,
        setPlanForm,
        setIntegrationConfig,
        setIsIntegrationLoading,
        setWebhookInput,
        setShowApiKey,
        CustomDonutChart,
        CustomBarChart,
        navigate,
        location,
        fetchCompanies,
        fetchBillingStats,
        fetchUsers,
        fetchTickets,
        fetchSettings,
        fetchTeamMembers,
        fetchSsoData,
        fetchBroadcasts,
        fetchIntegrationSettings,
        toast,
        handleEditCompany,
        handleSuspendCompany,
        handleBlacklistCompany,
        handleTestPayment,
        handleSaveSettings,
        handleSaveIpWhitelist,
        handleIpCompanyChange,
        handleUserResetPassword,
        handleUserMerge,
        handleUserImpersonate,
        fetchUserLogs,
        handleUserBulkDeactivate,
        handleCreateBackup,
        handleRestoreBackup,
        handleImmediatePurge,
        handleApplyRetention,
        handleImportSubmit,
        handleScheduleReport,
        downloadCSVReport,
        fetchReportMetrics,
        handleCompanySubmit,
        handlePlanSubmit,
        handlePlanDelete,
        openEditPlanModal,
        handleSendBroadcast,
        handleSaveIntegration,
        handleTeamSubmit,
        handleTeamDelete,
        openEditTeamModal,
        fetchTeamLogs,
        getStatusBadge,
        pieColors
    } = props;

    const ad = analyticsData;
    const cs = ad?.companyStats || {};
                        const us = ad?.userStats || {};
                        const rs = ad?.revenueStats || {};
                        const hs = ad?.hrStats || {};
                        const apps = ad?.appUsageStats || {};

                        // Fallback local calcs for cards that don't need backend data
                        const totalCompaniesCount = cs.totalCompanies ?? safeCompanies.length;
                        const activeCompaniesCount = cs.active ?? safeCompanies.filter(c => c?.status === 'Active').length;
                        const suspendedCount = cs.suspended ?? 0;
                        const blacklistedCount = cs.blacklisted ?? 0;
                        const trialCount = cs.trial ?? 0;
                        const churnRate = cs.churnRate ?? 0;

                        const totalEmployees = us.totalUsers ? Object.values(us.totalUsers).reduce((a,b) => a+b, 0) : users.length;
                        const adminCount = us.totalUsers?.Admin ?? 0;
                        const hrCountB = us.totalUsers?.HR ?? 0;
                        const empCount = us.totalUsers?.Employee ?? 0;
                        const activeUsersB = us.activeUsers ?? 0;

                        const mrr = rs.totalMRR ?? safeTotalRevenue;
                        const arr = rs.totalARR ?? (mrr * 12);
                        const paidRevenue = rs.totalPaidRevenue ?? 0;
                        const pendingAmt = rs.pendingPaymentsAmount ?? 0;
                        const pendingCount = rs.pendingPaymentsCount ?? 0;
                        const upcomingRenewals = rs.upcomingRenewalsCount ?? 0;
                        const refunds = rs.refundsIssuedAmount ?? 0;
                        const revenueByPlan = rs.revenueByPlanType ?? {};

                        const avgEmpPerComp = hs.averageEmployeesPerCompany ?? 0;
                        const attendanceCount = hs.attendanceCount ?? 0;
                        const leaveCount = hs.leaveCount ?? 0;
                        const pendingLeaves = hs.pendingLeaves ?? 0;
                        const payrollVol = hs.payrollVolume ?? 0;
                        const deptDist = hs.departmentDistribution ?? {};
                        const attTrend = hs.attendanceTrend ?? [];
                        const leaveTrend = hs.leaveTrend ?? [];

                        const dau = apps.dau ?? 0;
                        const mau = apps.mau ?? 0;
                        const peakHour = apps.peakUsageHour ?? 0;
                        const moduleUsage = apps.mostUsedModules ?? {};
                        const companyUsageStats = apps.companyUsageStats ?? [];
                        const geographic = cs.geographic ?? {};

                        const moduleData = Object.entries(moduleUsage).map(([name, count]) => ({name, count})).sort((a,b) => b.count-a.count);
                        const revPlanData = Object.entries(revenueByPlan).map(([name, revenue]) => ({name, revenue})).filter(r => r.revenue > 0);
                        const growthTrend = us.growthTrend ?? [];
                        const industryData = Object.entries(cs.byIndustry ?? {}).map(([name, count]) => ({name, count}));
                        const sizeData = Object.entries(cs.bySize ?? {}).map(([name, count]) => ({name, count}));

                        const subTabs = [
                            { id: 'companies', label: '🏢 Companies & Churn', color: '#4f46e5' },
                            { id: 'workforce', label: '👥 Workforce & Users', color: '#16a34a' },
                            { id: 'financials', label: '💳 Financials & Revenue', color: '#7c3aed' },
                            { id: 'hr', label: '📊 HR Volume', color: '#d97706' },
                            { id: 'app', label: '📈 App Activity', color: '#db2777' },
                        ];

                        const engagementRate = mau > 0 ? ((dau / mau) * 100).toFixed(1) : '—';

                        return (
                            <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                {/* Sub-tab nav */}
                                <div style={{display:'flex',gap:6,flexWrap:'wrap',background:'#f8fafc',borderRadius:12,padding:6,border:'1px solid #e2e8f0'}}>
                                    {subTabs.map(st => (
                                        <button key={st.id} onClick={() => setAnalyticsSubTab(st.id)}
                                            style={{
                                                flex:'1 1 auto',padding:'10px 16px',borderRadius:8,border:'none',cursor:'pointer',fontWeight:700,fontSize:12,
                                                transition:'all .2s',
                                                background: analyticsSubTab === st.id ? st.color : 'transparent',
                                                color: analyticsSubTab === st.id ? '#fff' : '#64748b',
                                                boxShadow: analyticsSubTab === st.id ? `0 2px 8px ${st.color}44` : 'none'
                                            }}>{st.label}</button>
                                    ))}
                                </div>

                                {/* ── Sub-tab 1: Companies & Churn ── */}
                                {analyticsSubTab === 'companies' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        {/* KPI Cards */}
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Companies', value:totalCompaniesCount, icon:'🏢', color:'#4f46e5', sub:`${activeCompaniesCount} active`},
                                                {label:'Active', value:activeCompaniesCount, icon:'✅', color:'#16a34a', sub:'Live subscriptions'},
                                                {label:'Suspended', value:suspendedCount, icon:'⏸️', color:'#d97706', sub:'Temporarily paused'},
                                                {label:'Blacklisted', value:blacklistedCount, icon:'🚫', color:'#dc2626', sub:'Banned accounts'},
                                                {label:'Free Trial', value:trialCount, icon:'🎁', color:'#7c3aed', sub:'Unpaid users'},
                                                {label:'Churn Rate', value:`${churnRate}%`, icon:'📉', color:'#db2777', sub:'Suspended + blacklisted / total'},
                                                {label:'New (Today)', value:cs.newCompaniesDaily ?? 0, icon:'🆕', color:'#2563eb', sub:'Registered today'},
                                                {label:'New (This Month)', value:cs.newCompaniesMonthly ?? 0, icon:'📅', color:'#0891b2', sub:'Last 30 days'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        {/* Charts Row */}
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📊 By Industry</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {industryData.length > 0
                                                        ? <CustomBarChart data={industryData} dataKey="count" fill="#4f46e5"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No industry data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📐 By Company Size</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {sizeData.length > 0
                                                        ? <CustomBarChart data={sizeData} dataKey="count" fill="#10b981"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No size data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🗺️ Geographic Distribution (HQ Locations)</div>
                                                <GeographicMapView geographic={geographic} companies={safeCompanies} />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 2: Workforce & Users ── */}
                                {analyticsSubTab === 'workforce' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Employees', value:totalEmployees, icon:'👤', color:'#16a34a', sub:'Across all companies'},
                                                {label:'Active Users', value:activeUsersB, icon:'✅', color:'#0891b2', sub:'Currently active status'},
                                                {label:'Admins', value:adminCount, icon:'🛡️', color:'#4f46e5', sub:'Company admin seats'},
                                                {label:'HR Staff', value:hrCountB, icon:'🧑‍💼', color:'#7c3aed', sub:'HR role users'},
                                                {label:'Employees', value:empCount, icon:'👥', color:'#16a34a', sub:'Employee role users'},
                                                {label:'Avg / Company', value:avgEmpPerComp, icon:'📊', color:'#d97706', sub:'Average workforce size'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📈 New Employee Registrations (6 months)</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {growthTrend.length > 0
                                                        ? <CustomBarChart data={growthTrend} dataKey="count" xDataKey="month" fill="#16a34a"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No growth data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏆 Most Active Companies (by Employee Count)</div>
                                                <div style={{display:'flex',flexDirection:'column',gap:12,marginTop:8}}>
                                                    {(us.mostActiveCompanies ?? []).length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No data available</div>
                                                        : (us.mostActiveCompanies ?? []).map((comp, i) => (
                                                            <div key={i} style={{display:'flex',alignItems:'center',gap:12}}>
                                                                <div style={{width:28,height:28,borderRadius:'50%',background:['#4f46e5','#16a34a','#d97706','#db2777','#0891b2'][i%5],color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,flexShrink:0}}>{i+1}</div>
                                                                <div style={{flex:1,minWidth:0}}>
                                                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{comp.name}</div>
                                                                    <div style={{fontSize:10,color:'var(--sd-muted)'}}>{comp.employeeCount} employees</div>
                                                                </div>
                                                                <div style={{fontSize:12,fontWeight:900,color:'var(--sd-primary)'}}>{comp.employeeCount}</div>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🎭 Platform Role Distribution</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    <CustomDonutChart
                                                        data={[
                                                            {name:'Admins', value:adminCount},
                                                            {name:'HR Staff', value:hrCountB},
                                                            {name:'Employees', value:empCount}
                                                        ].filter(d => d.value > 0)}
                                                        colors={['#4f46e5','#7c3aed','#16a34a']}/>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 3: Financials & Revenue ── */}
                                {analyticsSubTab === 'financials' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:14}}>
                                            {[
                                                {label:'Monthly Recurring Revenue', value:`₹${mrr.toLocaleString('en-IN')}`, icon:'💰', color:'#7c3aed', sub:'MRR from active subscriptions'},
                                                {label:'Annual Recurring Revenue', value:`₹${arr.toLocaleString('en-IN')}`, icon:'📅', color:'#4f46e5', sub:'ARR = MRR × 12'},
                                                {label:'Total Paid Revenue', value:`₹${paidRevenue.toLocaleString('en-IN')}`, icon:'✅', color:'#16a34a', sub:'From paid invoices'},
                                                {label:'Pending Payments', value:`₹${pendingAmt.toLocaleString('en-IN')}`, icon:'⏳', color:'#d97706', sub:`${pendingCount} unpaid/overdue invoices`},
                                                {label:'Upcoming Renewals', value:upcomingRenewals, icon:'🔄', color:'#0891b2', sub:'Expiring within 30 days'},
                                                {label:'Refunds Issued', value:`₹${refunds.toLocaleString('en-IN')}`, icon:'↩️', color:'#dc2626', sub:'Total refunded amount'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:22,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>💹 Revenue by Plan (₹)</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {revPlanData.length > 0
                                                        ? <CustomBarChart data={revPlanData} dataKey="revenue" fill="#7c3aed" formatVal={v => `₹${v.toLocaleString('en-IN')}`}/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No revenue data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>📋 Revenue Breakdown Table</div>
                                                <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                                                    <thead>
                                                        <tr style={{borderBottom:'2px solid #f1f5f9'}}>
                                                            {['Plan','Companies','Monthly Revenue','Annual Revenue'].map(h => (
                                                                <th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:700,color:'var(--sd-muted)',fontSize:10,textTransform:'uppercase'}}>{h}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.entries(revenueByPlan).length === 0
                                                            ? <tr><td colSpan={4} style={{padding:20,textAlign:'center',color:'#94a3b8'}}>No plan data</td></tr>
                                                            : Object.entries(revenueByPlan).map(([plan, revenue], i) => (
                                                                <tr key={plan} style={{background:i%2===0?'transparent':'#f8fafc',borderBottom:'1px solid #f1f5f9'}}>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'var(--sd-heading)'}}>{plan}</td>
                                                                    <td style={{padding:'10px 12px',color:'var(--sd-muted)'}}>{Object.values(planData).find(p=>p.name===plan)?.value ?? (safePlanCounts[plan] ?? '—')}</td>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'#7c3aed'}}>₹{revenue.toLocaleString('en-IN')}</td>
                                                                    <td style={{padding:'10px 12px',fontWeight:700,color:'#4f46e5'}}>₹{(revenue*12).toLocaleString('en-IN')}</td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 4: HR Volume & Workforce Engagement ── */}
                                {analyticsSubTab === 'hr' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Total Employees', value:hs.totalEmployees ?? 0, icon:'👥', color:'#4f46e5', sub:'All active employee seats'},
                                                {label:'Avg/Company', value:avgEmpPerComp, icon:'📊', color:'#16a34a', sub:'Average workforce per org'},
                                                {label:'Attendance Records', value:attendanceCount.toLocaleString(), icon:'🕐', color:'#0891b2', sub:'Total attendance logs'},
                                                {label:'Leave Records', value:leaveCount.toLocaleString(), icon:'🏖️', color:'#d97706', sub:'Total leave applications'},
                                                {label:'Pending Leaves', value:pendingLeaves, icon:'⏳', color:'#dc2626', sub:'Awaiting approval'},
                                                {label:'Payroll Volume', value:`₹${payrollVol.toLocaleString('en-IN')}`, icon:'💵', color:'#7c3aed', sub:'Total net pay disbursed'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:22,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🕐 Attendance Entries – 6 Month Trend</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {attTrend.length > 0
                                                        ? <CustomBarChart data={attTrend} dataKey="count" xDataKey="month" fill="#0891b2"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No attendance trend data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏖️ Leave Applications – 6 Month Trend</div>
                                                <div style={{height:240,display:'flex',alignItems:'center',justifyContent:'center'}}>
                                                    {leaveTrend.length > 0
                                                        ? <CustomBarChart data={leaveTrend} dataKey="count" xDataKey="month" fill="#d97706"/>
                                                        : <span style={{color:'#94a3b8',fontSize:12}}>No leave trend data</span>}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏬 Department Distribution</div>
                                                <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                                                    {Object.entries(deptDist).length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No department data</div>
                                                        : Object.entries(deptDist).map(([dept, count]) => (
                                                            <div key={dept} style={{background:'#f0fdf4',border:'1px solid #86efac',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,color:'#16a34a',display:'flex',gap:6,alignItems:'center'}}>
                                                                <span>{dept}</span><span style={{background:'#16a34a',color:'#fff',borderRadius:'50%',width:18,height:18,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:900}}>{count}</span>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ── Sub-tab 5: App Activity & Module Adoption ── */}
                                {analyticsSubTab === 'app' && (
                                    <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:14}}>
                                            {[
                                                {label:'Daily Active Users', value:dau, icon:'🌞', color:'#db2777', sub:'Unique logins today'},
                                                {label:'Monthly Active Users', value:mau, icon:'📅', color:'#7c3aed', sub:'Unique logins this month'},
                                                {label:'DAU/MAU Ratio', value:`${engagementRate}%`, icon:'📊', color:'#16a34a', sub:'Platform engagement rate'},
                                                {label:'Peak Usage Hour', value:`${peakHour}:00`, icon:'⏰', color:'#d97706', sub:'Busiest hour on platform'},
                                            ].map(({label,value,icon,color,sub}) => (
                                                <div key={label} className="sd-card" style={{padding:'18px 16px',position:'relative',overflow:'hidden'}}>
                                                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:color,borderRadius:'14px 14px 0 0'}}/>
                                                    <div style={{fontSize:22,marginBottom:6}}>{icon}</div>
                                                    <div style={{fontSize:26,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.04em'}}>{value}</div>
                                                    <div style={{fontSize:11,fontWeight:700,color:'var(--sd-heading)',marginTop:4}}>{label}</div>
                                                    <div style={{fontSize:10,color:'var(--sd-muted)',marginTop:2}}>{sub}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:20}}>
                                            <div className="sd-flat" style={{padding:24}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🧩 Module Adoption</div>
                                                <div style={{display:'flex',flexDirection:'column',gap:10}}>
                                                    {moduleData.length === 0
                                                        ? <div style={{color:'#94a3b8',fontSize:12}}>No module data</div>
                                                        : (() => {
                                                            const maxVal = Math.max(...moduleData.map(m => m.count), 1);
                                                            return moduleData.map(({name, count}) => (
                                                                <div key={name}>
                                                                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                                                                        <span style={{fontSize:12,fontWeight:600,color:'var(--sd-heading)'}}>{name}</span>
                                                                        <span style={{fontSize:11,fontWeight:700,color:'var(--sd-primary)'}}>{count} users</span>
                                                                    </div>
                                                                    <div style={{height:6,background:'#f1f5f9',borderRadius:4,overflow:'hidden'}}>
                                                                        <div style={{height:'100%',background:'linear-gradient(90deg,#db2777,#7c3aed)',borderRadius:4,width:`${(count/maxVal)*100}%`,transition:'width .5s ease'}}/>
                                                                    </div>
                                                                </div>
                                                            ));
                                                        })()}
                                                </div>
                                            </div>
                                            <div className="sd-flat" style={{padding:24,overflow:'auto'}}>
                                                <div style={{fontSize:13,fontWeight:800,color:'var(--sd-heading)',marginBottom:16}}>🏢 Per-Company Feature Utilization</div>
                                                {companyUsageStats.length === 0
                                                    ? <div style={{color:'#94a3b8',fontSize:12}}>No data available</div>
                                                    : (
                                                        <table style={{width:'100%',borderCollapse:'collapse',fontSize:11}}>
                                                            <thead>
                                                                <tr style={{borderBottom:'2px solid #f1f5f9'}}>
                                                                    {['Company','Employees','Attendance','Leaves','Payslips','Status'].map(h => (
                                                                        <th key={h} style={{padding:'8px 10px',textAlign:'left',fontWeight:700,color:'var(--sd-muted)',fontSize:10,textTransform:'uppercase',whiteSpace:'nowrap'}}>{h}</th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {companyUsageStats.map((row, i) => (
                                                                    <tr key={i} style={{borderBottom:'1px solid #f8fafc',background:i%2===0?'transparent':'#f8fafc'}}>
                                                                        <td style={{padding:'8px 10px',fontWeight:700,color:'var(--sd-heading)',maxWidth:160,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{row.companyName}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center'}}>{row.employeeCount}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.attendanceCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.attendanceCount > 0 ? row.attendanceCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.leaveCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.leaveCount > 0 ? row.leaveCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px',textAlign:'center',color:row.payslipCount>0?'#16a34a':'#dc2626',fontWeight:700}}>{row.payslipCount > 0 ? row.payslipCount : '—'}</td>
                                                                        <td style={{padding:'8px 10px'}}>
                                                                            {row.unusedFeatures?.length === 0
                                                                                ? <span style={{background:'#f0fdf4',color:'#16a34a',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>✅ All active</span>
                                                                                : <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                                                                                    {row.unusedFeatures?.map(f => (
                                                                                        <span key={f} style={{background:'#fef2f2',color:'#dc2626',padding:'2px 6px',borderRadius:20,fontSize:9,fontWeight:700}}>⚠️ {f}</span>
                                                                                    ))}
                                                                                </div>}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
}
