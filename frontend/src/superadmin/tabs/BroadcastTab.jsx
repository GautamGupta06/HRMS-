import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function BroadcastTab(props) {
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
                        <div className="animate-fadeIn" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,alignItems:'start'}}>
                            <div className="sd-flat" style={{padding:28}}>
                                <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Send Broadcast</div>
                                <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginBottom:20}}>Push announcements to all companies or specific segments</div>

                                {/* Notification Templates */}
                                <div style={{marginBottom:16}}>
                                    <label className="sd-lbl">Quick Templates</label>
                                    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:6}}>
                                        {[
                                            { label:'🛠️ Maintenance', title:'Scheduled Maintenance', message:'We will be performing scheduled maintenance on our platform. Expect brief downtime. We apologize for any inconvenience.', priority:'High' },
                                            { label:'🎉 New Feature', title:'New Feature Released', message:'Exciting news! A new feature has been rolled out to your HRMS. Please check the latest update in your dashboard.', priority:'Standard' },
                                            { label:'⚠️ Billing Alert', title:'Payment Reminder', message:'Your subscription renewal is due soon. Please ensure your payment details are up to date to avoid service interruption.', priority:'Critical' },
                                            { label:'🔐 Security', title:'Security Advisory', message:'We have detected unusual activity patterns. Please verify your login sessions and update your password if needed.', priority:'Critical' },
                                        ].map(tpl => (
                                            <button key={tpl.label} type="button" onClick={() => setBroadcastForm({...broadcastForm, title:tpl.title, message:tpl.message, priority:tpl.priority})}
                                                className="sd-btn sd-ghost" style={{fontSize:11,padding:'4px 10px',height:'auto'}}>
                                                {tpl.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <form onSubmit={handleSendBroadcast} style={{display:'flex',flexDirection:'column',gap:16}}>
                                    <div><label className="sd-lbl">Title *</label><input value={broadcastForm.title} onChange={e=>setBroadcastForm({...broadcastForm,title:e.target.value})} className="sd-input" required placeholder="Announcement title"/></div>
                                    <div><label className="sd-lbl">Message *</label><textarea value={broadcastForm.message} onChange={e=>setBroadcastForm({...broadcastForm,message:e.target.value})} className="sd-input" required placeholder="Broadcast content..." rows={4} style={{resize:'vertical'}}/></div>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                                        <div><label className="sd-lbl">Priority</label><select value={broadcastForm.priority} onChange={e=>setBroadcastForm({...broadcastForm,priority:e.target.value})} className="sd-input sd-select"><option>Standard</option><option>High</option><option>Critical</option></select></div>
                                        <div><label className="sd-lbl">Audience</label><select value={broadcastForm.targetAudience} onChange={e=>setBroadcastForm({...broadcastForm,targetAudience:e.target.value})} className="sd-input sd-select"><option>All</option><option>Active</option><option>Trial</option><option>Enterprise</option><option>Specific</option></select></div>
                                    </div>
                                    {broadcastForm.targetAudience === 'Specific' && (
                                        <div>
                                            <label className="sd-lbl">Target Specific Company</label>
                                            <select value={broadcastForm.targetCompanyId||''} onChange={e=>setBroadcastForm({...broadcastForm,targetCompanyId:e.target.value})} className="sd-input sd-select">
                                                <option value="">— Select a company —</option>
                                                {safeCompanies.map(c => <option key={c._id} value={c._id}>{c.companyName}</option>)}
                                            </select>
                                        </div>
                                    )}
                                    <div><label className="sd-lbl">Channels</label>
                                        <div style={{display:'flex',gap:16,marginTop:6}}>
                                            {[['email','📧 Email'],['sms','📱 SMS'],['inApp','🔔 In-App']].map(([k,l])=>(
                                                <label key={k} style={{display:'flex',alignItems:'center',gap:8,fontSize:12,fontWeight:600,cursor:'pointer'}}>
                                                    <input type="checkbox" checked={broadcastForm.channels[k]} onChange={e=>setBroadcastForm({...broadcastForm,channels:{...broadcastForm.channels,[k]:e.target.checked}})} style={{accentColor:'var(--sd-primary)'}}/>
                                                    {l}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div><label className="sd-lbl">Scheduled At (optional — leave blank to send now)</label><input type="datetime-local" value={broadcastForm.scheduledAt} onChange={e=>setBroadcastForm({...broadcastForm,scheduledAt:e.target.value})} className="sd-input"/></div>
                                    <button type="submit" disabled={sendingBroadcast} className="sd-btn sd-primary" style={{marginTop:4}}>{sendingBroadcast?'Sending...':'Send Broadcast'}</button>
                                </form>
                            </div>
                            <div className="sd-flat" style={{overflow:'hidden'}}>
                                <div style={{padding:'20px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                    <div style={{fontSize:15,fontWeight:800,color:'var(--sd-heading)'}}>Broadcast History</div>
                                    <div style={{fontSize:11,color:'var(--sd-muted)',fontWeight:600}}>{(broadcasts||[]).length} sent</div>
                                </div>
                                {loadingBroadcasts ? <div className="sd-empty"><p>Loading...</p></div>
                                : (broadcasts||[]).length===0 ? <div className="sd-empty"><p>No broadcasts sent yet.</p></div>
                                : <div style={{maxHeight:560,overflowY:'auto'}}>
                                    {broadcasts.map((b,i)=>(
                                        <div key={i} style={{padding:'16px 24px',borderBottom:'1px solid var(--sd-border)',display:'flex',flexDirection:'column',gap:6}}>
                                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                                                <span style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{b.title}</span>
                                                <span className={`sd-badge ${b.priority==='Critical'?'bd-red':b.priority==='High'?'bd-amber':'bd-gray'}`}>{b.priority}</span>
                                            </div>
                                            <p style={{margin:0,fontSize:12,color:'var(--sd-muted)',lineHeight:1.5}}>{b.message}</p>
                                            <div style={{fontSize:10,color:'var(--sd-muted)',fontWeight:600,marginTop:4}}>{b.targetAudience} · {new Date(b.createdAt).toLocaleString()}</div>
                                        </div>
                                    ))}
                                </div>}
                            </div>
                        </div>
                    )
}
