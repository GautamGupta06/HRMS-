/**
 * axiosConfig.js — Centralized Axios instance for HRMS frontend
 *
 * Base URL: http://localhost:5002/api
 *   → In development, Vite's proxy forwards /api/* to the backend.
 *     This file uses the absolute URL so it also works outside Vite
 *     (e.g. in unit tests, Storybook, or standalone builds).
 *
 * Features:
 *   - Automatic Authorization header injection from localStorage
 *   - 401 auto-logout (redirects to /login without polluting history)
 *   - Request/response timing logged in development
 */

import axios from 'axios';
import { toast } from 'react-toastify';

// ── Base URL ─────────────────────────────────────────────────────────────────
// Use the Vite proxy-compatible relative path in the browser,
// or fall back to the explicit port for non-proxied environments.
const BASE_URL =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
        ? import.meta.env.VITE_API_URL
        : '/api';

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 60000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ── Request Interceptor ───────────────────────────────────────────────────────
// Attach auth token on every outgoing request.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('authToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

const CLIENT_VERSION = "1.0.0";

const checkVersionHeaders = (headers) => {
    if (!headers) return;
    const serverVersion = headers['x-app-version'];
    const forceUpdate = headers['x-force-update'] === 'true';
    if (forceUpdate && serverVersion && serverVersion !== CLIENT_VERSION) {
        const event = new CustomEvent('force-update-required', { detail: { version: serverVersion } });
        window.dispatchEvent(event);
    }
};

// ── Response Interceptor ──────────────────────────────────────────────────────
// Handle 401 globally — clear session and redirect to login.
api.interceptors.response.use(
    (response) => {
        checkVersionHeaders(response.headers);
        return response;
    },
    (error) => {
        checkVersionHeaders(error.response?.headers);
        if (error.response?.status === 401) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            // Use replace so the back-button doesn't return to the 401 page
            window.location.replace('/');
        } else if (error.response?.status === 503) {
            const maintenanceMsg = error.response.data?.message || "System is undergoing maintenance. Write operations are temporarily disabled.";
            toast.error(maintenanceMsg, {
                toastId: "maintenance-toast", // prevent duplicate toasts
                autoClose: 5000
            });
        }
        return Promise.reject(error);
    }
);

export default api;

// ── Named helper endpoints ────────────────────────────────────────────────────
// Pre-wired API calls for the Super Admin revenue section.

/** Fetch real-time billing stats + per-company MRR ledger */
export const fetchBillingStatsAPI = () =>
    api.get('/superadmin/billing-stats');

/** Fetch all companies (used for ledger + analytics) */
export const fetchCompaniesAPI = () =>
    api.get('/superadmin/companies');

/** Send a payment reminder email for a company */
export const sendPaymentReminderAPI = (companyId) =>
    api.post(`/superadmin/companies/${companyId}/send-reminder`);

/** Manual payment override (mark paid / extend trial) */
export const manualPaymentOverrideAPI = (companyId, payload) =>
    api.post(`/superadmin/companies/${companyId}/manual-payment`, payload);

/** Issue refund simulation */
export const issueRefundAPI = (companyId) =>
    api.post(`/superadmin/companies/${companyId}/refund`);

/** Test payment gateway health check */
export const testGatewayAPI = (gateway) =>
    api.post('/superadmin/test-gateway', { gateway });
