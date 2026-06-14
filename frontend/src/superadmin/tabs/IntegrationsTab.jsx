import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function IntegrationsTab(props) {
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
                        <div className="animate-fadeIn" style={{display:'flex',flexDirection:'column',gap:20,maxWidth:900}}>
                            {isIntegrationLoading ? <div className="sd-flat"><div className="sd-empty"><p className="animate-pulse">Loading integrations...</p></div></div> : (<>
                                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Total API Requests</div><div style={{fontSize:28,fontWeight:900,color:'var(--sd-heading)',letterSpacing:'-0.03em'}}>{integrationConfig?.usageMetrics?.totalRequests||0}</div></div>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Webhook Deliveries</div><div style={{fontSize:28,fontWeight:900,color:'var(--sd-success)',letterSpacing:'-0.03em'}}>{integrationConfig?.usageMetrics?.webhookDeliveries||0}</div></div>
                                    <div className="sd-card" style={{padding:20}}><div style={{fontSize:10,fontWeight:700,color:'var(--sd-muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:8}}>Last Transmission</div><div style={{fontSize:12,fontWeight:700,color:'var(--sd-body)',marginTop:8}}>{integrationConfig?.usageMetrics?.lastUsedAt?new Date(integrationConfig.usageMetrics.lastUsedAt).toLocaleString():'—'}</div></div>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                                        <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)'}}>System API Key</div>
                                        <a href="/api-docs" target="_blank" className="sd-btn sd-ghost" style={{padding:'4px 10px',fontSize:11,height:'auto',textDecoration:'none'}}>View API Docs ↗</a>
                                    </div>
                                    <p style={{margin:'0 0 16px',fontSize:12,color:'var(--sd-muted)'}}>Inject this token in external request headers for secure access.</p>
                                    <div style={{display:'flex',gap:10,alignItems:'center'}}>
                                        <div style={{flex:1,background:'#0f172a',padding:'12px 16px',borderRadius:10,fontFamily:'monospace',fontSize:12,color:'#818cf8',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{showApiKey?integrationConfig?.apiKey:'••••••••••••••••••••••••••••••••••••••••••••••'}</div>
                                        <button onClick={()=>setShowApiKey(!showApiKey)} className="sd-btn sd-ghost">{showApiKey?'Hide':'Reveal'}</button>
                                        <button onClick={handleRegenerateKey} className="sd-btn sd-danger-btn">Cycle Key</button>
                                    </div>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Webhook Endpoint</div>
                                    <p style={{margin:'0 0 16px',fontSize:12,color:'var(--sd-muted)'}}>Route platform events to your external servers in real-time.</p>
                                    <form onSubmit={handleSaveWebhook} style={{display:'flex',flexDirection:'column',gap:14}}>
                                        <div><label className="sd-lbl">Webhook URL</label><input type="url" placeholder="https://yourserver.com/webhooks" value={webhookInput} onChange={e=>setWebhookInput(e.target.value)} className="sd-input sd-mono" required/></div>
                                        <div style={{background:'#f9fafb',padding:'12px 16px',borderRadius:10,border:'1px solid var(--sd-border)'}}><div className="sd-lbl" style={{marginBottom:4}}>Signing Secret</div><div style={{fontSize:12,fontFamily:'monospace',color:'var(--sd-body)',fontWeight:600}}>{integrationConfig?.webhookSecret||'—'}</div></div>
                                        <button type="submit" className="sd-btn sd-primary" style={{alignSelf:'flex-start'}}>Deploy Webhook</button>
                                    </form>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Notification Channels</div>
                                    <p style={{margin:'0 0 20px',fontSize:12,color:'var(--sd-muted)'}}>Connect Slack, Teams, and WhatsApp for automated event notifications.</p>
                                    <form onSubmit={handleSaveChannels} style={{display:'flex',flexDirection:'column',gap:16}}>
                                        <div><label className="sd-lbl">Slack Incoming Webhook</label><input type="url" placeholder="https://hooks.slack.com/services/..." value={slackUrl||''} onChange={e=>setSlackUrl(e.target.value)} className="sd-input sd-mono"/></div>
                                        <div><label className="sd-lbl">MS Teams Webhook</label><input type="url" placeholder="https://yourcompany.webhook.office.com/..." value={teamsUrl||''} onChange={e=>setTeamsUrl(e.target.value)} className="sd-input sd-mono"/></div>
                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                                            <div><label className="sd-lbl">WhatsApp Access Token</label><input type="password" placeholder="EAABw..." value={waToken||''} onChange={e=>setWaToken(e.target.value)} className="sd-input sd-mono"/></div>
                                            <div><label className="sd-lbl">WhatsApp Phone ID</label><input type="text" placeholder="109283746..." value={waPhoneId||''} onChange={e=>setWaPhoneId(e.target.value)} className="sd-input sd-mono"/></div>
                                        </div>
                                        <button type="submit" className="sd-btn sd-success-btn" style={{alignSelf:'flex-start'}}>Save Channels</button>
                                    </form>
                                </div>
                                <div className="sd-section-card">
                                    <div style={{fontSize:14,fontWeight:800,color:'var(--sd-heading)',marginBottom:4}}>Third-Party Connectors (Industry Integrations)</div>
                                    <p style={{margin:'0 0 20px',fontSize:12,color:'var(--sd-muted)'}}>Manage OAuth connections and API keys for external business tools.</p>
                                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                                        {/* Zoom */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Zoom (Interviews)</div>
                                                <div style={{fontSize:11,color:integrationConfig?.zoomToken?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.zoomToken?.connected?'OAuth Connected':'Not Connected'}</div>
                                            </div>
                                            {integrationConfig?.zoomToken?.connected ? (
                                                <button className="sd-btn sd-ghost" disabled>Connected</button>
                                            ) : (
                                                <a href="/api/integrations/zoom/auth" className="sd-btn sd-primary" style={{textDecoration:'none',padding:'6px 12px',fontSize:12,height:'auto'}}>Connect OAuth</a>
                                            )}
                                        </div>
                                        {/* Google Workspace */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Google Workspace</div>
                                                <div style={{fontSize:11,color:integrationConfig?.googleWorkspaceToken?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.googleWorkspaceToken?.connected?'OAuth Connected':'Not Connected'}</div>
                                            </div>
                                            {integrationConfig?.googleWorkspaceToken?.connected ? (
                                                <button className="sd-btn sd-ghost" disabled>Connected</button>
                                            ) : (
                                                <a href="/api/integrations/google/auth" className="sd-btn sd-primary" style={{textDecoration:'none',padding:'6px 12px',fontSize:12,height:'auto'}}>Connect OAuth</a>
                                            )}
                                        </div>
                                        {/* QuickBooks */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>QuickBooks (Payroll)</div>
                                                <div style={{fontSize:11,color:integrationConfig?.quickbooksConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.quickbooksConfig?.connected?'API Connected':'Not Connected'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Connect to QuickBooks prompt would open here.')}>Configure</button>
                                        </div>
                                        {/* Tally */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Tally ERP</div>
                                                <div style={{fontSize:11,color:integrationConfig?.tallyConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.tallyConfig?.connected?'API Connected':'Not Connected'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Tally URL config prompt would open here.')}>Configure</button>
                                        </div>
                                        {/* Biometrics */}
                                        <div style={{padding:16,border:'1px solid var(--sd-border)',borderRadius:12,background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                                            <div>
                                                <div style={{fontSize:14,fontWeight:700,color:'var(--sd-heading)'}}>Biometric Devices</div>
                                                <div style={{fontSize:11,color:integrationConfig?.biometricConfig?.connected?'#16a34a':'var(--sd-muted)',marginTop:4,fontWeight:600}}>{integrationConfig?.biometricConfig?.connected?'IP Configured':'Not Configured'}</div>
                                            </div>
                                            <button className="sd-btn sd-ghost" onClick={()=>toast('Biometric Device IP config prompt would open here.')}>Configure</button>
                                        </div>
                                    </div>
                                </div>
                            </>)}
                        </div>
                    )
}
