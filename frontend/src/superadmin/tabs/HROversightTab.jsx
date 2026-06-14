import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function HROversightTab(props) {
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

    return (
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>
                            <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:16}}>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Platform Payroll</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>₹{(hrSummary.totalPlatformPayroll/100000).toFixed(2)}L</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>/month</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Avg Attendance</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>87.5%</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>global average</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>KPI Completion</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>82%</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>performance cycles</div></div>
                                <div className="sd-card" style={{padding:16}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Active Recruitment</div><div style={{fontSize:24,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>{hrSummary.totalCompanies > 0 ? (hrSummary.totalPlatformCandidates / hrSummary.totalCompanies).toFixed(1) : 0}</div><div style={{fontSize:11,color:'var(--sd-muted)',marginTop:4}}>avg per tenant</div></div>
                                <div className="sd-card" style={{padding:16,background:'#fff9f9',border:'1px solid #fecaca'}}><div style={{fontSize:10,fontWeight:700,color:'#ef4444',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Risk Alerts</div><div style={{fontSize:24,fontWeight:900,color:'#dc2626',letterSpacing:'-0.03em'}}>{hrOversightData.filter(d=>d.flagged).length}</div><div style={{fontSize:11,color:'#ef4444',marginTop:4}}>flagged tenants</div></div>
                            </div>
                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                                <div className="sd-flat" style={{padding:24}}>
                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',marginBottom:20}}>Salary Disbursement Trends</div>
                                    <div style={{height:220}}>
                                        {chartTrendsData.length > 0 && chartTrendsData.some(d => d.totalSalaryDisbursed > 0) ? (
                                            <AreaChart width={500} height={220} data={chartTrendsData} margin={{top:10,right:10,left:-10,bottom:0}}>
                                                <defs>
                                                    <linearGradient id="cg1" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                                                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                                                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false}/>
                                                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false}/>
                                                <ChartTooltip contentStyle={{borderRadius:10,border:'none',boxShadow:'0 4px 20px rgba(0,0,0,.12)',fontFamily:'Inter,sans-serif'}}/>
                                                <Area type="monotone" dataKey="totalSalaryDisbursed" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#cg1)"/>
                                            </AreaChart>
                                        ) : (
                                            <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',color:'var(--sd-muted)',fontSize:13}}>No data available</div>
                                        )}
                                    </div>
                                </div>
                                <div className="sd-flat" style={{padding:24}}>
                                    <div style={{fontSize:12,fontWeight:700,color:'var(--sd-heading)',marginBottom:20}}>Monthly Hiring Velocity</div>
                                    <div style={{height:220, display:'flex', alignItems:'center', justifyContent:'center'}}>
                                        {chartTrendsData.length > 0 && chartTrendsData.some(d => d.activeHires > 0) ? (
                                            <CustomBarChart data={chartTrendsData} dataKey="activeHires" xDataKey="month" fill="#10b981" />
                                        ) : (
                                            <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',color:'var(--sd-muted)',fontSize:13}}>No data available</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="sd-flat" style={{overflow:'hidden'}}>
                                <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)'}}><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Global Tenant Audit Console</div><div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Real-time HR oversight tracking across all tenant companies</div></div>
                                {isHrLoading ? <div className="sd-empty"><p className="animate-pulse">Aggregating data...</p></div> : (
                                    <div style={{overflowX:'auto'}}>
                                        <table className="sd-tbl">
                                            <thead><tr><th>Company</th><th>Employees</th><th>Attendance</th><th>Active Leave</th><th>Payroll Status</th><th>KPI %</th><th>Training %</th><th>Flags</th></tr></thead>
                                            <tbody>
                                                {hrOversightData.length===0 ? <tr><td colSpan="8"><div className="sd-empty"><p>No HR oversight data available.</p></div></td></tr>
                                                : hrOversightData.map((row,i)=>(
                                                    <tr key={i} style={{background: row.flagged ? '#fff0f0' : 'transparent'}}>
                                                        <td style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{row.companyName}</td>
                                                        <td>{row.totalEmployees}</td>
                                                        <td style={{color:row.lowAttendanceFlag?'#dc2626':'inherit'}}>{row.attendanceRate}%</td>
                                                        <td>{row.activeLeaveCount} <span style={{fontSize:10,color:'#94a3b8'}}>({row.topLeaveType})</span></td>
                                                        <td style={{color:row.pendingPayroll?'#d97706':'#16a34a'}}>{row.pendingPayroll?'Pending':'Disbursed'}</td>
                                                        <td>{row.kpiCompletionRate}%</td>
                                                        <td>{row.trainingCompletionRate}%</td>
                                                        <td>
                                                            <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                                                                {row.lowAttendanceFlag && <span style={{fontSize:9,background:'#fee2e2',color:'#b91c1c',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LOW_ATTENDANCE</span>}
                                                                {row.leaveAbuseFlag && <span style={{fontSize:9,background:'#fee2e2',color:'#b91c1c',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LEAVE_ABUSE</span>}
                                                                {row.pendingPayroll && <span style={{fontSize:9,background:'#fef3c7',color:'#b45309',padding:'2px 6px',borderRadius:4,fontWeight:700}}>PENDING_PAYROLL</span>}
                                                                {row.kpiCompletionRate < 65 && <span style={{fontSize:9,background:'#f1f5f9',color:'#64748b',padding:'2px 6px',borderRadius:4,fontWeight:700}}>LOW_KPI</span>}
                                                                {!row.flagged && <span style={{fontSize:9,background:'#dcfce7',color:'#15803d',padding:'2px 6px',borderRadius:4,fontWeight:700}}>HEALTHY</span>}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )
}
