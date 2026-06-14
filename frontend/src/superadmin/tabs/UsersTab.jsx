import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export default function UsersTab(props) {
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

    return 
                        const uniqueUserCompanies = Array.from(new Set((users || []).map(u => u.company).filter(Boolean)));
                        const filteredUsers = (users || []).filter(user => {
                            const query = userSearchQuery.trim().toLowerCase();
                            const matchesSearch = !query || 
                                user.name?.toLowerCase().includes(query) ||
                                user.email?.toLowerCase().includes(query) ||
                                user.phone?.toLowerCase().includes(query) ||
                                user.id?.toLowerCase().includes(query);
                                
                            const matchesRole = userRoleFilter === 'All' || 
                                (userRoleFilter === 'Admin' && user.role === 'Admin') ||
                                (userRoleFilter === 'HR' && user.role?.toUpperCase() === 'HR') ||
                                (userRoleFilter === 'Employee' && user.role?.toUpperCase() !== 'ADMIN' && user.role?.toUpperCase() !== 'HR');
                                
                            const matchesStatus = userStatusFilter === 'All' || user.status?.toLowerCase() === userStatusFilter.toLowerCase();
                            const matchesCompany = userCompanyFilter === 'All' || user.company === userCompanyFilter;
                            
                            let matchesDate = true;
                            if (user.date) {
                                const dateObj = new Date(user.date);
                                const now = new Date();
                                const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                                const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);
                                const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                                const yearStart = new Date(now.getFullYear(), 0, 1);

                                if (userDateFilter === 'Today') {
                                    matchesDate = dateObj >= todayStart;
                                } else if (userDateFilter === 'Week') {
                                    matchesDate = dateObj >= weekStart;
                                } else if (userDateFilter === 'Month') {
                                    matchesDate = dateObj >= monthStart;
                                } else if (userDateFilter === 'Year') {
                                    matchesDate = dateObj >= yearStart;
                                }
                            } else if (userDateFilter !== 'All') {
                                matchesDate = false;
                            }

                            return matchesSearch && matchesRole && matchesStatus && matchesCompany && matchesDate;
                        });

                        const handleSelectAll = (e) => {
                            if (e.target.checked) {
                                setSelectedUserIds(filteredUsers.map(u => u.id));
                            } else {
                                setSelectedUserIds([]);
                            }
                        };

                        const handleSelectUser = (id) => {
                            if (selectedUserIds.includes(id)) {
                                setSelectedUserIds(selectedUserIds.filter(uId => uId !== id));
                            } else {
                                setSelectedUserIds([...selectedUserIds, id]);
                            }
                        };

                        const handleExportSelected = () => {
                            const selectedUserData = users.filter(u => selectedUserIds.includes(u.id));
                            const headers = ["Name", "Email", "Phone", "Company", "Role", "Status", "Date Joined"];
                            const rows = selectedUserData.map(u => [u.name, u.email, u.phone, u.company, u.role, u.status, u.date ? new Date(u.date).toLocaleDateString() : 'N/A']);
                            const csvContent = "data:text/csv;charset=utf-8," 
                                + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
                            const encodedUri = encodeURI(csvContent);
                            const link = document.createElement("a");
                            link.setAttribute("href", encodedUri);
                            link.setAttribute("download", `HRMS_Users_Export_${Date.now()}.csv`);
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        };

                        return (
                            <div className="animate-fadeIn sd-flat" style={{overflow:'hidden', display:'flex', flexDirection:'column', gap:20, padding:24}}>
                                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16, borderBottom:'1px solid var(--sd-border)', paddingBottom:16}}>
                                    <div>
                                        <div style={{fontSize:16,fontWeight:800,color:'var(--sd-heading)'}}>Global User Directory</div>
                                        <div style={{fontSize:12,color:'var(--sd-muted)',fontWeight:500,marginTop:2}}>View, moderate, reset credentials, merge, and inspect actions for all database users.</div>
                                    </div>
                                    <div style={{display:'flex', gap:10}}>
                                        <button onClick={() => setIsMergeModalOpen(true)} className="sd-btn sd-ghost sd-sm">🔗 Merge Accounts</button>
                                    </div>
                                </div>

                                {/* Filters and Search Bar */}
                                <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap:12, background:'#f9fafb', padding:16, borderRadius:12, border:'1px solid var(--sd-border)'}}>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Search Users</label>
                                        <input 
                                            type="text" 
                                            value={userSearchQuery} 
                                            onChange={e => setUserSearchQuery(e.target.value)} 
                                            placeholder="Search name, email, phone..." 
                                            className="sd-input"
                                            style={{padding:'8px 12px', fontSize:12}}
                                        />
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Company</label>
                                        <select value={userCompanyFilter} onChange={e => setUserCompanyFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Companies</option>
                                            {uniqueUserCompanies.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Role</label>
                                        <select value={userRoleFilter} onChange={e => setUserRoleFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Roles</option>
                                            <option value="Admin">Admin / CEO</option>
                                            <option value="HR">HR Specialist</option>
                                            <option value="Employee">Standard Employee</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Filter by Status</label>
                                        <select value={userStatusFilter} onChange={e => setUserStatusFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Statuses</option>
                                            <option value="Active">Active</option>
                                            <option value="Suspended">Suspended</option>
                                            <option value="Inactive">Inactive</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="sd-lbl" style={{marginBottom:6}}>Date Joined</label>
                                        <select value={userDateFilter} onChange={e => setUserDateFilter(e.target.value)} className="sd-input sd-select" style={{padding:'8px 12px', fontSize:12, height:'auto'}}>
                                            <option value="All">All Time</option>
                                            <option value="Today">Registered Today</option>
                                            <option value="Week">This Week</option>
                                            <option value="Month">This Month</option>
                                            <option value="Year">This Year</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Bulk Action Bar */}
                                {selectedUserIds.length > 0 && (
                                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', background:'#eef2ff', padding:'12px 20px', borderRadius:10, border:'1px solid #c7d2fe', animation:'fadeIn 0.2s'}}>
                                        <span style={{fontSize:12, fontWeight:700, color:'#4338ca'}}>{selectedUserIds.length} users selected</span>
                                        <div style={{display:'flex', gap:10}}>
                                            <button onClick={handleUserBulkDeactivate} className="sd-btn sd-danger-btn sd-sm" style={{padding:'6px 14px'}}>Bulk Deactivate</button>
                                            <button onClick={handleExportSelected} className="sd-btn sd-primary sd-sm" style={{padding:'6px 14px'}}>Bulk Export (CSV)</button>
                                        </div>
                                    </div>
                                )}

                                {/* User table */}
                                <div style={{overflowX:'auto', border:'1px solid var(--sd-border)', borderRadius:12}}>
                                    <table className="sd-tbl" style={{margin:0}}>
                                        <thead>
                                            <tr>
                                                <th style={{width:40}}><input type="checkbox" onChange={handleSelectAll} checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}/></th>
                                                <th>User Identity</th>
                                                <th>Email Address</th>
                                                <th>Company Link</th>
                                                <th>Platform Role</th>
                                                <th>Status</th>
                                                <th>Joined Date</th>
                                                <th style={{textAlign:'right'}}>Directory Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {loadingUsers ? (
                                                <tr><td colSpan="8"><div className="sd-empty"><p className="animate-pulse">Loading directory entries...</p></div></td></tr>
                                            ) : filteredUsers.length === 0 ? (
                                                <tr><td colSpan="8"><div className="sd-empty"><p>No user profiles match the selected criteria.</p></div></td></tr>
                                            ) : filteredUsers.map((user) => {
                                                const ui = user.name?.charCodeAt(0) % 4;
                                                const isUserChecked = selectedUserIds.includes(user.id);
                                                return (
                                                    <tr key={user.id} style={isUserChecked ? {background:'#f8fafc'} : {}}>
                                                        <td><input type="checkbox" checked={isUserChecked} onChange={() => handleSelectUser(user.id)}/></td>
                                                        <td>
                                                            <div style={{display:'flex',alignItems:'center',gap:10}}>
                                                                <div className="sd-avatar" style={{
                                                                    width:34,
                                                                    height:34,
                                                                    background:['#eef2ff','#f0fdf4','#fffbeb','#fdf2f8'][ui],
                                                                    color:['#4338ca','#15803d','#b45309','#9d174d'][ui],
                                                                    fontSize:11
                                                                }}>
                                                                    {user.name?.substring(0,2).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div style={{fontWeight:700,color:'var(--sd-heading)',fontSize:13}}>{user.name}</div>
                                                                    <div style={{fontSize:11,color:'var(--sd-muted)',marginTop:1}}>{user.phone}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td style={{color:'var(--sd-muted)',fontSize:12,fontFamily:'monospace'}}>{user.email}</td>
                                                        <td style={{fontWeight:600,fontSize:12}}>{user.company}</td>
                                                        <td>
                                                            <span className={`sd-badge ${
                                                                user.role === 'Admin' ? 'bd-indigo' : 
                                                                user.role === 'HR' ? 'bd-blue' : 'bd-gray'
                                                            }`}>{user.role}</span>
                                                        </td>
                                                        <td>
                                                            <span className={`sd-badge ${
                                                                user.status === 'Active' ? 'bd-green' : 
                                                                user.status === 'Suspended' ? 'bd-orange' : 'bd-red'
                                                            }`}>{user.status}</span>
                                                        </td>
                                                        <td style={{fontSize:12, color:'var(--sd-muted)'}}>
                                                            {user.date ? new Date(user.date).toLocaleDateString() : 'N/A'}
                                                        </td>
                                                        <td>
                                                            <div style={{display:'flex',gap:6,justifyContent:'flex-end'}}>
                                                                <button onClick={() => handleUserImpersonate(user.id)} className="sd-btn sd-sm" style={{background:'#f5f3ff',color:'#6d28d9',border:'none'}} title="Impersonate / Login As">Login As</button>
                                                                <button 
                                                                    onClick={() => {
                                                                        setResetPasswordUserId(user.id);
                                                                        setResetPasswordValue('');
                                                                        setIsResetPasswordModalOpen(true);
                                                                    }} 
                                                                    className="sd-btn sd-ghost sd-sm" 
                                                                    title="Force Reset Password"
                                                                >Reset Pass</button>
                                                                <button onClick={() => fetchUserLogs(user.id)} className="sd-btn sd-sm" style={{background:'#eff6ff',color:'#1d4ed8',border:'none'}} title="View Audit Logs">Logs</button>
                                                                {user.status === 'Active' ? (
                                                                    <button onClick={() => handleUserStatusChange(user.id, 'Suspended')} className="sd-btn sd-sm" style={{background:'#fff7ed',color:'#c2410c',border:'none'}} title="Deactivate account">Suspend</button>
                                                                ) : (
                                                                    <button onClick={() => handleUserStatusChange(user.id, 'Active')} className="sd-btn sd-success-btn sd-sm" title="Restore account">Activate</button>
                                                                )}
                                                                <button onClick={() => handleUserDelete(user.id)} className="sd-btn sd-danger-btn sd-sm" title="Permanently delete account">Delete</button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        );
}
