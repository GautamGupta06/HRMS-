const fs = require('fs');

const srcFile = 'g:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx';
const lines = fs.readFileSync(srcFile, 'utf8').split('\n');

const allProps = [
    'selectedCity', 'tooltip', 'isInitialLoading', 'viewMode', 'billingSubTab', 'companies', 'billingStats', 'users', 'tickets', 'settings', 'teamMembers', 'loadingTeam', 'teamForm', 'isTeamLogsModalOpen', 'teamLogs', 'loadingTeamLogs', 'isTeamModalOpen', 'loadingCompanies', 'loadingBilling', 'loadingUsers', 'loadingTickets', 'loadingSettings', 'savingSettings', 'isEditTeamMode', 'selectedTeamMemberId', 'isDeleteTeamModalOpen', 'ssoAnalytics', 'ssoLogs', 'loadingSso', 'teamMemberToDelete', 'reportData', 'selectedReportType', 'scheduledReports', 'newSchedule', 'isReportLoading', 'analyticsData', 'loadingAnalytics', 'analyticsSubTab', 'slackUrl', 'teamsUrl', 'waToken', 'waPhoneId', 'isModalOpen', 'isEditMode', 'selectedCompanyId', 'logoFile', 'selectedCompanyDetails', 'selectedStatusFilter', 'confirmModal', 'userSearchQuery', 'userRoleFilter', 'userStatusFilter', 'userCompanyFilter', 'userDateFilter', 'selectedIpCompanyId', 'ipWhitelistText', 'savingIpWhitelist', 'selectedUserIds', 'isLogsModalOpen', 'selectedUserLogs', 'isMergeModalOpen', 'mergePrimaryId', 'mergeDuplicateId', 'isResetPasswordModalOpen', 'resetPasswordUserId', 'resetPasswordValue', 'isSecurityModalOpen', 'storageMetrics', 'sourcePlatform', 'selectedFile', 'isImporting', 'importStatus', 'retentionDays', 'policyMessage', 'purgeLoading', 'exportFormat', 'dbHealth', 'backups', 'isBackupLoading', 'hrOversightData', 'hrSummary', 'isHrLoading', 'chartTrendsData', 'formData', 'plans', 'broadcasts', 'loadingBroadcasts', 'sendingBroadcast', 'broadcastForm', 'loadingPlans', 'isPlanModalOpen', 'isEditPlanMode', 'selectedPlanId', 'planForm', 'integrationConfig', 'isIntegrationLoading', 'webhookInput', 'showApiKey',
    'setActiveTab', 'setIsInitialLoading', 'setViewMode', 'setBillingSubTab', 'setCompanies', 'setBillingStats', 'setUsers', 'setTickets', 'setSettings', 'setTeamMembers', 'setLoadingTeam', 'setTeamForm', 'setIsTeamLogsModalOpen', 'setTeamLogs', 'setLoadingTeamLogs', 'setIsTeamModalOpen', 'setLoadingCompanies', 'setLoadingBilling', 'setLoadingUsers', 'setLoadingTickets', 'setLoadingSettings', 'setSavingSettings', 'setIsEditTeamMode', 'setSelectedTeamMemberId', 'setIsDeleteTeamModalOpen', 'setSsoAnalytics', 'setSsoLogs', 'setLoadingSso', 'setTeamMemberToDelete', 'setReportData', 'setSelectedReportType', 'setScheduledReports', 'setNewSchedule', 'setIsReportLoading', 'setAnalyticsData', 'setLoadingAnalytics', 'setAnalyticsSubTab', 'setSlackUrl', 'setTeamsUrl', 'setWaToken', 'setWaPhoneId', 'setIsModalOpen', 'setIsEditMode', 'setSelectedCompanyId', 'setLogoFile', 'setSelectedCompanyDetails', 'setSelectedStatusFilter', 'setConfirmModal', 'setUserSearchQuery', 'setUserRoleFilter', 'setUserStatusFilter', 'setUserCompanyFilter', 'setUserDateFilter', 'setSelectedIpCompanyId', 'setIpWhitelistText', 'setSavingIpWhitelist', 'setSelectedUserIds', 'setIsLogsModalOpen', 'setSelectedUserLogs', 'setIsMergeModalOpen', 'setMergePrimaryId', 'setMergeDuplicateId', 'setIsResetPasswordModalOpen', 'setResetPasswordUserId', 'setResetPasswordValue', 'setIsSecurityModalOpen', 'setStorageMetrics', 'setSourcePlatform', 'setSelectedFile', 'setIsImporting', 'setImportStatus', 'setRetentionDays', 'setPolicyMessage', 'setPurgeLoading', 'setExportFormat', 'setDbHealth', 'setBackups', 'setIsBackupLoading', 'setHrOversightData', 'setHrSummary', 'setIsHrLoading', 'setChartTrendsData', 'setFormData', 'setPlans', 'setBroadcasts', 'setLoadingBroadcasts', 'setSendingBroadcast', 'setBroadcastForm', 'setLoadingPlans', 'setIsPlanModalOpen', 'setIsEditPlanMode', 'setSelectedPlanId', 'setPlanForm', 'setIntegrationConfig', 'setIsIntegrationLoading', 'setWebhookInput', 'setShowApiKey',
    'CustomDonutChart', 'CustomBarChart', 'navigate', 'location', 'fetchCompanies', 'fetchBillingStats', 'fetchUsers', 'fetchTickets', 'fetchSettings', 'fetchTeamMembers', 'fetchSsoData', 'fetchBroadcasts', 'fetchIntegrationSettings', 'toast', 'handleEditCompany', 'handleSuspendCompany', 'handleBlacklistCompany', 'handleTestPayment', 'handleSaveSettings', 'handleSaveIpWhitelist', 'handleIpCompanyChange', 'handleUserResetPassword', 'handleUserMerge', 'handleUserImpersonate', 'fetchUserLogs', 'handleUserBulkDeactivate', 'handleCreateBackup', 'handleRestoreBackup', 'handleImmediatePurge', 'handleApplyRetention', 'handleImportSubmit', 'handleScheduleReport', 'downloadCSVReport', 'fetchReportMetrics', 'handleCompanySubmit', 'handlePlanSubmit', 'handlePlanDelete', 'openEditPlanModal', 'handleSendBroadcast', 'handleSaveIntegration', 'handleTeamSubmit', 'handleTeamDelete', 'openEditTeamModal', 'fetchTeamLogs', 'getStatusBadge', 'pieColors'
];

const tabs = [
    { id: 'analytics', name: 'AnalyticsTab' },
    { id: 'companies', name: 'CompaniesTab' },
    { id: 'billing-revenue', name: 'BillingRevenueTab' },
    { id: 'users', name: 'UsersTab' },
    { id: 'support', name: 'SupportTab' },
    { id: 'team', name: 'TeamTab' },
    { id: 'broadcast', name: 'BroadcastTab' },
    { id: 'settings', name: 'SettingsTab' },
    { id: 'integrations', name: 'IntegrationsTab' },
    { id: 'sso', name: 'SSOTab' },
    { id: 'hr-oversight', name: 'HROversightTab' },
    { id: 'reports', name: 'ReportsTab' },
    { id: 'data-management', name: 'DataManagementTab' }
];

// FIXED: Removed the escapes on the backticks (\`) and dollar signs (\$)
let importsToAdd = tabs.map(tab => `import ${tab.name} from './tabs/${tab.name}';`).join('\n') + '\n';

let newLines = [];
let i = 0;

// Add imports after the first import
let addedImports = false;
while (i < lines.length) {
    if (lines[i].startsWith('import') && !addedImports) {
        newLines.push(lines[i]);
        newLines.push(importsToAdd);
        addedImports = true;
        i++;
        continue;
    }

    if (lines[i].includes('return (') && i > 1600 && i < 1700) {
        // FIXED: Removed the escapes on the backticks and dollar signs
        const propsObject = `
    const props = {
        ${allProps.join(',\n        ')}
    };`;
        newLines.push(propsObject);
        newLines.push(lines[i]);
        i++;
        continue;
    }

    if (lines[i].includes('═══════════════════════ ANALYTICS ═══════════════════════')) {
        // We reached the start of the tabs
        newLines.push(lines[i]);
        tabs.forEach(tab => {
            // FIXED: Removed the escapes on the backticks and dollar signs
            newLines.push(`                    {activeTab === '${tab.id}' && <${tab.name} {...props} />}`);
        });

        // Fast forward to the end of the tabs.
        // The last tab is data-management. We know it ends around line 3498 with )} and then </main> is at 3499.
        while (i < lines.length) {
            if (lines[i].includes('</main>')) {
                // Keep </main> and everything after it!
                newLines.push(lines[i]);
                i++;
                break;
            }
            i++;
        }
        continue;
    }

    newLines.push(lines[i]);
    i++;
}

// FIXED: Cleaned up the newline join
fs.writeFileSync(srcFile, newLines.join('\n'));
console.log('Done!');