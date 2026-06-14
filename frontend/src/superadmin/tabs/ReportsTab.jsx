import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function ReportsTab(props) {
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
                        <div className="animate-fadeIn sd-section-card" style={{display:'flex',flexDirection:'column',gap:20}}>
                            <div><div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Platform Reports Hub</div><div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>Generate, filter, and export platform-wide analytics reports</div></div>
                            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,alignItems:'end'}}>
                                <div><label className="sd-lbl">Report Type</label><select value={selectedReportType} onChange={e=>{setSelectedReportType(e.target.value);setReportData([]);}} className="sd-input sd-select"><option value="growth">Company Growth</option><option value="revenue">Revenue Stream</option><option value="user_activity">User Activity</option><option value="subscription">Subscription</option><option value="support">Helpdesk</option><option value="hr_usage">HR Module Usage</option></select></div>
                                <div><label className="sd-lbl">Start Date</label><input type="date" id="startDate" className="sd-input"/></div>
                                <div><label className="sd-lbl">End Date</label><input type="date" id="endDate" className="sd-input"/></div>
                                <button onClick={()=>{const s=document.getElementById('startDate').value,en=document.getElementById('endDate').value;setIsReportLoading(true);fetch(`/api/reports/platform-metrics?type=${selectedReportType}&startDate=${s}&endDate=${en}&t=${Date.now()}`).then(r=>r.json()).then(result=>{if(result.success)setReportData(result.data);else toast(result.message||'Failed');}).catch(()=>toast('Server error')).finally(()=>setIsReportLoading(false));}} className="sd-btn sd-primary" style={{height:42}}>Run Query</button>
                            </div>
                            {reportData&&reportData.length>0 && (
                                <div style={{display:'flex',gap:10,flexWrap:'wrap',padding:'14px 18px',background:'#f9fafb',borderRadius:12,border:'1px solid var(--sd-border)',alignItems:'center'}}>
                                    <span style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginRight:4}}>Export:</span>
                                    <button onClick={downloadCSVReport} className="sd-btn sd-ghost sd-sm">CSV</button>
                                    <button onClick={downloadExcelReport} className="sd-btn sd-success-btn sd-sm">Excel</button>
                                    <button onClick={downloadPDFReport} className="sd-btn sd-danger-btn sd-sm">PDF</button>
                                </div>
                            )}
                            {isReportLoading ? <div className="sd-empty"><p className="animate-pulse">Running query...</p></div>
                            : reportData&&reportData.length>0 ? (
                                <div style={{overflowX:'auto',borderRadius:12,border:'1px solid var(--sd-border)'}}>
                                    <table className="sd-tbl"><thead><tr>{Object.keys(reportData[0]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{reportData.map((row,i)=><tr key={i}>{Object.values(row).map((v,j)=><td key={j} style={{fontSize:12}}>{String(v)}</td>)}</tr>)}</tbody></table>
                                </div>
                            ) : <div className="sd-empty" style={{border:'2px dashed rgba(0,0,0,0.08)',borderRadius:12}}><p>Select a report type and click "Run Query" to view results.</p></div>}

                            <div style={{marginTop:20,borderTop:'1px solid var(--sd-border)',paddingTop:20}}>
                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Scheduled Auto-Reports (Cron)</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginBottom:16}}>Automate your reporting via email attachments.</div>
                                
                                <form onSubmit={handleScheduleReport} style={{display:'grid',gridTemplateColumns:'1.5fr 1fr 2fr 1fr auto',gap:12,alignItems:'end',background:'#f8fafc',padding:16,borderRadius:12,border:'1px solid var(--sd-border)'}}>
                                    <div><label className="sd-lbl">Report</label><select value={newSchedule.reportType} onChange={e=>setNewSchedule({...newSchedule,reportType:e.target.value})} className="sd-input sd-select"><option value="growth">Company Growth</option><option value="revenue">Revenue Stream</option><option value="user_activity">User Activity</option><option value="subscription">Subscription</option></select></div>
                                    <div><label className="sd-lbl">Frequency</label><select value={newSchedule.frequency} onChange={e=>setNewSchedule({...newSchedule,frequency:e.target.value})} className="sd-input sd-select"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
                                    <div><label className="sd-lbl">Recipient Emails (comma separated)</label><input type="text" placeholder="admin@domain.com, ceo@domain.com" required value={newSchedule.recipients} onChange={e=>setNewSchedule({...newSchedule,recipients:e.target.value})} className="sd-input"/></div>
                                    <div><label className="sd-lbl">Format</label><select value={newSchedule.format} onChange={e=>setNewSchedule({...newSchedule,format:e.target.value})} className="sd-input sd-select"><option value="excel">Excel</option><option value="csv">CSV</option><option value="pdf">PDF</option></select></div>
                                    <button type="submit" className="sd-btn sd-primary" style={{height:42}}>Activate Job</button>
                                </form>

                                <div style={{marginTop:20}}>
                                    <div style={{fontSize:13,fontWeight:800,marginBottom:10,color:'var(--sd-heading)'}}>Active Background Jobs</div>
                                    <table className="sd-tbl">
                                        <thead><tr><th>Report</th><th>Frequency</th><th>Recipients</th><th>Format</th><th>Next Run</th></tr></thead>
                                        <tbody>
                                            {scheduledReports.length===0 ? <tr><td colSpan="5"><div className="sd-empty">No active cron jobs.</div></td></tr>
                                            : scheduledReports.map(job => (
                                                <tr key={job._id}>
                                                    <td style={{textTransform:'capitalize',fontWeight:600}}>{job.reportType}</td>
                                                    <td style={{textTransform:'capitalize'}}>{job.frequency}</td>
                                                    <td>{job.recipients.join(', ')}</td>
                                                    <td><span className="sd-badge bd-blue">{job.format.toUpperCase()}</span></td>
                                                    <td style={{color:'var(--sd-muted)',fontSize:12}}>{job.nextRunAt ? new Date(job.nextRunAt).toLocaleString() : 'Pending'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )
}
