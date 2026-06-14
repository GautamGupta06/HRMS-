import React, { useState, useEffect, useRef } from 'react';
import AdminSidebar from '../components/AdminSidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function CompanySettings() {
    const [settings, setSettings] = useState({
        companyName: '',
        companyType: 'SME',
        industryType: 'IT',
        registrationNumber: '',
        gstin: '',
        pan: '',
        tan: '',
        headquartersAddress: '',
        officialEmail: '',
        officialPhone: '',
        financialYear: 'Apr-Mar',
        workingDays: 'Mon-Fri',
        workingHours: '9:00 AM - 6:00 PM',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        hrSuperAdminHelpdeskPermission: false,
        jobBoards: [
            { name: 'LinkedIn', apiKey: '', isConnected: false, isCustom: false },
            { name: 'Naukri', apiKey: '', isConnected: false, isCustom: false },
            { name: 'Indeed', apiKey: '', isConnected: false, isCustom: false }
        ],
        accountingApi: { provider: 'None', apiKey: '', isConnected: false },
        ssoSettings: { enabled: false, provider: 'None', clientId: '', clientSecret: '', idpUrl: '', isConnected: false },
        thirdPartyIntegrations: {
            zoom: { clientId: '', clientSecret: '', isConnected: false },
            googleWorkspace: { clientId: '', clientSecret: '', isConnected: false },
            tally: { apiKey: '', endpointUrl: '', isConnected: false }
        }
    });
    const [loading, setLoading] = useState(true);
    const [adminProfile, setAdminProfile] = useState(null);
    const [showZoomSecret, setShowZoomSecret] = useState(false);
    const [showGoogleSecret, setShowGoogleSecret] = useState(false);
    const [showTallyKey, setShowTallyKey] = useState(false);
    const [showSsoSecret, setShowSsoSecret] = useState(false);
    const token = localStorage.getItem('authToken');

    // Location State Layer
    const [addressLat, setAddressLat] = useState(null);
    const [addressLng, setAddressLng] = useState(null);
    const [isAddressVerified, setIsAddressVerified] = useState(false);
    const [addressSuggestions, setAddressSuggestions] = useState([]);
    const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
    const [showAddressDropdown, setShowAddressDropdown] = useState(false);
    const addressWrapperRef = useRef(null);

    // Close dropdown if clicked outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (addressWrapperRef.current && !addressWrapperRef.current.contains(event.target)) {
                setShowAddressDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Hoisted fetchAdminProfile so effects can safely call it
    async function fetchAdminProfile() {
        try {
            const res = await fetch('/api/auth/admin-profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAdminProfile(data);
            }
        } catch (err) {
            console.error("Error fetching admin profile:", err);
        }
    }

    useEffect(() => {
        fetchSettings();
        fetchAdminProfile();
    }, []);

    async function fetchSettings() {
        try {
            const res = await fetch('/api/company-settings', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                
                // Merge default job boards with fetched ones
                const defaultBoards = [
                    { name: 'LinkedIn', apiKey: '', isConnected: false, isCustom: false },
                    { name: 'Naukri', apiKey: '', isConnected: false, isCustom: false },
                    { name: 'Indeed', apiKey: '', isConnected: false, isCustom: false }
                ];
                
                let mergedJobBoards = defaultBoards;
                if (data.jobBoards && data.jobBoards.length > 0) {
                    // Update defaults with fetched data
                    const fetchedMap = new Map(data.jobBoards.map(jb => [jb.name, jb]));
                    mergedJobBoards = [
                        ...defaultBoards.map(db => fetchedMap.has(db.name) ? fetchedMap.get(db.name) : db),
                        ...data.jobBoards.filter(jb => jb.isCustom)
                    ];
                }

                setSettings(prev => ({ 
                    ...prev, 
                    ...data, 
                    jobBoards: mergedJobBoards,
                    ssoSettings: data.ssoSettings || prev.ssoSettings,
                    thirdPartyIntegrations: data.thirdPartyIntegrations || prev.thirdPartyIntegrations
                }));
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load company settings");
        } finally {
            setLoading(false);
        }
    };

    const handleJobBoardChange = (index, field, value) => {
        const newJobBoards = [...settings.jobBoards];
        newJobBoards[index][field] = value;
        setSettings({ ...settings, jobBoards: newJobBoards });
    };

    const toggleJobBoardConnection = (index) => {
        const board = settings.jobBoards[index];
        if (!board.isConnected && !board.apiKey) {
            toast.error(`Please enter an API Key for ${board.name} to connect.`);
            return;
        }
        const newJobBoards = [...settings.jobBoards];
        newJobBoards[index].isConnected = !newJobBoards[index].isConnected;
        setSettings({ ...settings, jobBoards: newJobBoards });
        toast.info(`${board.name} ${newJobBoards[index].isConnected ? 'Connected' : 'Disconnected'}!`);
    };

    const addCustomJobBoard = () => {
        setSettings({
            ...settings,
            jobBoards: [
                ...settings.jobBoards,
                { name: '', apiKey: '', isConnected: false, isCustom: true }
            ]
        });
    };

    const removeCustomJobBoard = (index) => {
        const newJobBoards = settings.jobBoards.filter((_, i) => i !== index);
        setSettings({ ...settings, jobBoards: newJobBoards });
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const val = type === 'checkbox' ? checked : value;
        
        if (name.startsWith('accountingApi.')) {
            const field = name.split('.')[1];
            setSettings(prev => ({
                ...prev,
                accountingApi: { ...prev.accountingApi, [field]: val }
            }));
            return;
        }
        if (name.startsWith('ssoSettings.')) {
            const field = name.split('.')[1];
            setSettings(prev => ({
                ...prev,
                ssoSettings: { ...prev.ssoSettings, [field]: val }
            }));
            return;
        }
        if (name.startsWith('thirdPartyIntegrations.')) {
            const parts = name.split('.');
            const service = parts[1];
            const field = parts[2];
            setSettings(prev => ({
                ...prev,
                thirdPartyIntegrations: {
                    ...prev.thirdPartyIntegrations,
                    [service]: { ...prev.thirdPartyIntegrations[service], [field]: val }
                }
            }));
            return;
        }
        setSettings(prev => ({ ...prev, [name]: val }));
    };

    let fetchTimeout;
    const handleLocationChange = (e) => {
        const val = e.target.value;
        setSettings(prev => ({ ...prev, headquartersAddress: val }));
        setIsAddressVerified(false);
        setAddressLat(null);
        setAddressLng(null);
        if (!val.trim()) {
            setAddressSuggestions([]);
            setShowAddressDropdown(false);
            return;
        }
        setShowAddressDropdown(true);
        setIsFetchingSuggestions(true);
        clearTimeout(fetchTimeout);
        fetchTimeout = setTimeout(async () => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`);
                const data = await res.json();
                setAddressSuggestions(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsFetchingSuggestions(false);
            }
        }, 500);
    };

    const handleSelectAddress = (suggestion) => {
        setSettings(prev => ({ ...prev, headquartersAddress: suggestion.display_name }));
        setAddressLat(suggestion.lat);
        setAddressLng(suggestion.lon);
        setIsAddressVerified(true);
        setShowAddressDropdown(false);
        setAddressSuggestions([]);
    };

    const handleDropCurrentLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }
        navigator.geolocation.getCurrentPosition(async (pos) => {
            const { latitude, longitude } = pos.coords;
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                const data = await res.json();
                if (data && data.display_name) {
                    setSettings(prev => ({ ...prev, headquartersAddress: data.display_name }));
                    setAddressLat(latitude);
                    setAddressLng(longitude);
                    setIsAddressVerified(true);
                    setShowAddressDropdown(false);
                    setAddressSuggestions([]);
                }
            } catch (err) {
                console.error(err);
                alert('Could not resolve current location address');
            }
        }, () => {
            alert('Unable to retrieve your location');
        });
    };

    async function testIntegrationConnection(integrationName) {
        try {
            const res = await fetch(`/api/integrations/test/${integrationName}`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await res.json();
            if (res.ok) {
                toast.success(data.message || "Connection successful!");
                setSettings(prev => ({
                    ...prev,
                    thirdPartyIntegrations: {
                        ...prev.thirdPartyIntegrations,
                        [integrationName]: { ...prev.thirdPartyIntegrations[integrationName], isConnected: true }
                    }
                }));
            } else {
                toast.error(data.message || "Connection failed.");
            }
        } catch (err) {
            toast.error("Error testing connection.");
        }
    };

    async function testSsoLogin() {
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/company-settings/sso/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(settings.ssoSettings)
            });
            const data = await res.json();
            if (res.ok && data.success) {
                toast.success(data.message || "SSO Connection verified successfully!");
                setSettings(prev => ({
                    ...prev,
                    ssoSettings: { ...prev.ssoSettings, isConnected: true }
                }));
            } else {
                toast.error(data.message || "SSO Connection failed.");
            }
        } catch (err) {
            toast.error("Error verifying SSO connection.");
        }
    };

    const toggleAccountingApi = async () => {
        const api = settings.accountingApi;
        if (!api.isConnected && !api.apiKey && api.provider !== 'None') {
            toast.error("Please enter an API Key to connect.");
            return;
        }
        const newStatus = !api.isConnected;
        const updatedSettings = {
            ...settings,
            accountingApi: { ...settings.accountingApi, isConnected: newStatus }
        };
        try {
            const res = await fetch('/api/company-settings', {
                method: 'PUT',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updatedSettings)
            });
            if (res.ok) {
                setSettings(updatedSettings);
                toast.success(`Financial API ${newStatus ? 'Connected' : 'Disconnected'} successfully!`);
            } else {
                toast.error("Failed to save connection status.");
            }
        } catch (err) {
            toast.error("Error updating connection status.");
        }
    };

    async function handleSubmit(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/company-settings', {
                method: 'PUT',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(settings)
            });
            if (res.ok) {
                toast.success("Company settings updated successfully!");
            } else {
                toast.error("Failed to update settings");
            }
        } catch (err) {
            console.error(err);
            toast.error("Error updating settings");
        }
    };

    if (loading) return <div className="p-10">Loading settings...</div>;

    const isEnterprise = adminProfile?.selectedPlanName === 'Enterprise';

    return (
        <div className="flex h-screen bg-neutral-50 font-sans">
            <ToastContainer position="top-right" autoClose={3000} />
            <AdminSidebar />

            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-4xl mx-auto">
                    <div className="mb-8">
                        <h1 className="text-3xl font-black text-black tracking-tight">Company Settings</h1>
                        <p className="text-neutral-500 mt-2 font-medium">Manage your organization's core details, compliance info, and operational preferences.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* Section 1: Basic Info */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
                            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400 mb-4">Core Identity</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Company Name</label>
                                    <input type="text" name="companyName" value={settings.companyName || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Company Type</label>
                                    <select name="companyType" value={settings.companyType || 'SME'} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none">
                                        <option value="Startup">Startup</option>
                                        <option value="SME">SME</option>
                                        <option value="Enterprise">Enterprise</option>
                                        <option value="MNC">MNC</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Industry</label>
                                    <select name="industryType" value={settings.industryType || 'IT'} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none">
                                        <option value="IT">IT</option>
                                        <option value="Software">Software</option>
                                        <option value="SaaS">SaaS</option>
                                        <option value="Product">Product</option>
                                        <option value="Service">Service</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Official Email</label>
                                    <input type="email" name="officialEmail" value={settings.officialEmail || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                                <div className="md:col-span-2" ref={addressWrapperRef}>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="block text-sm font-bold text-black mb-1">Headquarters Address</label>
                                        <button 
                                            type="button" 
                                            onClick={handleDropCurrentLocation}
                                            className="text-[9px] font-bold text-rose-600 hover:text-rose-700 uppercase tracking-widest flex items-center gap-1 bg-rose-50 px-2 py-1 rounded"
                                        >
                                            📍 Drop Current Location
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={settings.headquartersAddress || ''} 
                                            onChange={handleLocationChange} 
                                            className={`w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none ${isAddressVerified ? 'pr-10 bg-emerald-50 text-emerald-800' : ''}`}
                                            placeholder="123 Tech Avenue, Silicon Valley, CA"
                                        />
                                        {isAddressVerified && (
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
                                                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-black">
                                                    ✓
                                                </div>
                                            </div>
                                        )}
                                        {isAddressVerified ? (
                                            <div className="mt-2 flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-emerald-600">✓ Verified by Map</span>
                                            </div>
                                        ) : (settings.headquartersAddress || '').trim() && !showAddressDropdown ? (
                                            <div className="mt-2 flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-neutral-400">Custom Address</span>
                                            </div>
                                        ) : null}

                                        {showAddressDropdown && (settings.headquartersAddress || '').trim() && (
                                            <div className="absolute z-[100] w-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                                {isFetchingSuggestions ? (
                                                    <div className="p-4 text-xs text-neutral-500 text-center">Searching...</div>
                                                ) : addressSuggestions.length > 0 ? (
                                                    <ul className="py-2">
                                                        {addressSuggestions.map((suggestion, idx) => (
                                                            <li 
                                                                key={idx} 
                                                                onClick={() => handleSelectAddress(suggestion)}
                                                                className="px-4 py-3 hover:bg-orange-50 cursor-pointer border-b border-neutral-50 last:border-0 transition-colors flex items-start gap-3 group"
                                                            >
                                                                <span className="text-xl opacity-50 group-hover:opacity-100 group-hover:text-orange-500 transition-all mt-0.5">📍</span>
                                                                <div>
                                                                    <p className="text-sm font-bold text-black leading-tight group-hover:text-orange-700">{suggestion.display_name.split(',')[0]}</p>
                                                                    <p className="text-[10px] font-semibold text-neutral-400 mt-1 line-clamp-1 group-hover:text-orange-500">{suggestion.display_name}</p>
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <div className="p-4 text-xs text-neutral-500 text-center">No exact matches found</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="mt-4">
                                        <label className="flex items-center gap-2 text-xs font-bold text-black mb-2 uppercase tracking-wide">
                                            <span>🗺️ Live Map Preview</span>
                                        </label>
                                        <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50 shadow-sm">
                                            <iframe
                                                title="Google Maps Preview"
                                                width="100%"
                                                height="200"
                                                style={{border:0, display:'block'}}
                                                loading="lazy"
                                                allowFullScreen
                                                src={`https://maps.google.com/maps?q=${encodeURIComponent(settings.headquartersAddress || 'India')}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                            ></iframe>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Compliance Info */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
                            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400 mb-4">Registration & Tax</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Registration Number (CIN)</label>
                                    <input type="text" name="registrationNumber" value={settings.registrationNumber || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">GSTIN</label>
                                    <input type="text" name="gstin" value={settings.gstin || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">PAN Number</label>
                                    <input type="text" name="pan" value={settings.pan || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">TAN Number</label>
                                    <input type="text" name="tan" value={settings.tan || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                            </div>
                        </div>

                        {/* Section 3: Operations Info */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
                            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400 mb-4">Operational Config</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Financial Year</label>
                                    <select name="financialYear" value={settings.financialYear || 'Apr-Mar'} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none">
                                        <option value="Apr-Mar">Apr - Mar</option>
                                        <option value="Jan-Dec">Jan - Dec</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Working Days</label>
                                    <select name="workingDays" value={settings.workingDays || 'Mon-Fri'} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none">
                                        <option value="Mon-Fri">Mon - Fri</option>
                                        <option value="Mon-Sat">Mon - Sat</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Working Hours</label>
                                    <input type="text" name="workingHours" value={settings.workingHours || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" placeholder="e.g. 9:00 AM - 6:00 PM" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Default Currency</label>
                                    <input type="text" name="currency" value={settings.currency || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" placeholder="INR, USD, etc." />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-black mb-1">Timezone</label>
                                    <input type="text" name="timezone" value={settings.timezone || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none" />
                                </div>
                                <div className="md:col-span-3 pt-4 border-t border-neutral-100">
                                    <h4 className="text-sm font-bold text-black mb-2">Helpdesk Permissions</h4>
                                    <label className="flex items-center gap-2 font-bold text-sm cursor-pointer">
                                        <input type="checkbox" name="hrSuperAdminHelpdeskPermission" checked={settings.hrSuperAdminHelpdeskPermission || false} onChange={handleChange} className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500 w-4 h-4" />
                                        Allow HR to directly contact Super Admin for support
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Section 4: Job Board Integrations */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400">Job Board Integrations</h3>
                                <button type="button" onClick={addCustomJobBoard} className="text-xs font-bold text-orange-500 hover:text-rose-800 bg-orange-50 px-3 py-1.5 rounded-lg transition-colors">
                                    + Add Custom Board
                                </button>
                            </div>
                            <div className="space-y-4">
                                {settings.jobBoards && settings.jobBoards.map((board, index) => (
                                    <div key={index} className="flex flex-col md:flex-row gap-4 items-end bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                                        <div className="flex-1 w-full">
                                            <label className="block text-sm font-bold text-black mb-1">Platform Name</label>
                                            <input 
                                                type="text" 
                                                value={board.name} 
                                                onChange={(e) => handleJobBoardChange(index, 'name', e.target.value)} 
                                                disabled={!board.isCustom}
                                                className={`w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none ${!board.isCustom ? 'bg-slate-200 text-neutral-500' : 'bg-white'}`}
                                                placeholder="e.g. Monster"
                                                required
                                            />
                                        </div>
                                        <div className="flex-2 w-full">
                                            <label className="block text-sm font-bold text-black mb-1">API Key</label>
                                            <input 
                                                type="text" 
                                                value={board.apiKey} 
                                                onChange={(e) => handleJobBoardChange(index, 'apiKey', e.target.value)} 
                                                className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                                                placeholder={`Enter ${board.name || 'Platform'} API Key`}
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <button 
                                                type="button" 
                                                onClick={() => toggleJobBoardConnection(index)}
                                                className={`px-4 py-2 rounded-xl font-bold text-sm transition-colors ${board.isConnected ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-200 text-neutral-600 hover:bg-slate-300'}`}
                                            >
                                                {board.isConnected ? 'Connected' : 'Connect'}
                                            </button>
                                            {board.isCustom && (
                                                <button type="button" onClick={() => removeCustomJobBoard(index)} aria-label="Remove job board" className="px-3 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                                                    <span role="img" aria-hidden="true">✖️</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Section 5: Financial Integrations */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
                            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400 mb-4">Financial & Accounting API</h3>
                            <div className="flex flex-col md:flex-row gap-4 items-end bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                                <div className="flex-1 w-full">
                                    <label className="block text-sm font-bold text-black mb-1">Provider</label>
                                    <select 
                                        name="accountingApi.provider" 
                                        value={settings.accountingApi?.provider || 'None'} 
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                                    >
                                        <option value="None">None</option>
                                        <option value="QuickBooks">QuickBooks</option>
                                        <option value="Xero">Xero</option>
                                        <option value="Stripe">Stripe</option>
                                    </select>
                                </div>
                                <div className="flex-2 w-full">
                                    <label className="block text-sm font-bold text-black mb-1">API Key</label>
                                    <input 
                                        type="text" 
                                        name="accountingApi.apiKey"
                                        value={settings.accountingApi?.apiKey || ''} 
                                        onChange={handleChange} 
                                        className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                                        placeholder="Enter Financial API Key"
                                        disabled={settings.accountingApi?.provider === 'None'}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        type="button" 
                                        onClick={toggleAccountingApi}
                                        disabled={settings.accountingApi?.provider === 'None'}
                                        className={`px-4 py-2 rounded-xl font-bold text-sm transition-colors ${settings.accountingApi?.isConnected ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-200 text-neutral-600 hover:bg-slate-300'} disabled:opacity-50`}
                                    >
                                        {settings.accountingApi?.isConnected ? 'Connected' : 'Connect'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Section 6: Third-Party Integrations */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200 space-y-6">
                            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400">Third-Party Integrations (Zoom, Workspace, Tally)</h3>
                            
                            {/* Zoom */}
                            <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-100 space-y-4">
                                <h4 className="text-sm font-black text-black">Zoom (Video Meetings)</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Zoom Client ID</label>
                                        <input type="text" name="thirdPartyIntegrations.zoom.clientId" value={settings.thirdPartyIntegrations?.zoom?.clientId || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="Client ID" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Zoom Client Secret</label>
                                        <div className="relative">
                                            <input 
                                                type={showZoomSecret ? "text" : "password"} 
                                                name="thirdPartyIntegrations.zoom.clientSecret" 
                                                value={settings.thirdPartyIntegrations?.zoom?.clientSecret || ''} 
                                                onChange={handleChange} 
                                                className="w-full px-4 py-2 pr-10 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" 
                                                placeholder="Client Secret" 
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowZoomSecret(!showZoomSecret)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                            >
                                                {showZoomSecret ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <label className="flex items-center gap-2 font-bold text-xs cursor-pointer">
                                        <input type="checkbox" name="thirdPartyIntegrations.zoom.isConnected" checked={settings.thirdPartyIntegrations?.zoom?.isConnected || false} onChange={handleChange} className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500" />
                                        Enable Zoom Integration
                                    </label>
                                    <button type="button" onClick={() => testIntegrationConnection('zoom')} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-black font-bold text-xs rounded-xl transition-colors">
                                        Test Connection
                                    </button>
                                </div>
                            </div>

                            {/* Google Workspace */}
                            <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-100 space-y-4">
                                <h4 className="text-sm font-black text-black">Google Workspace (GSuite OAuth)</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">OAuth Client ID</label>
                                        <input type="text" name="thirdPartyIntegrations.googleWorkspace.clientId" value={settings.thirdPartyIntegrations?.googleWorkspace?.clientId || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="Client ID" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">OAuth Client Secret</label>
                                        <div className="relative">
                                            <input 
                                                type={showGoogleSecret ? "text" : "password"} 
                                                name="thirdPartyIntegrations.googleWorkspace.clientSecret" 
                                                value={settings.thirdPartyIntegrations?.googleWorkspace?.clientSecret || ''} 
                                                onChange={handleChange} 
                                                className="w-full px-4 py-2 pr-10 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" 
                                                placeholder="Client Secret" 
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowGoogleSecret(!showGoogleSecret)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                            >
                                                {showGoogleSecret ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <label className="flex items-center gap-2 font-bold text-xs cursor-pointer">
                                        <input type="checkbox" name="thirdPartyIntegrations.googleWorkspace.isConnected" checked={settings.thirdPartyIntegrations?.googleWorkspace?.isConnected || false} onChange={handleChange} className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500" />
                                        Enable Google Workspace
                                    </label>
                                    <button type="button" onClick={() => testIntegrationConnection('googleWorkspace')} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-black font-bold text-xs rounded-xl transition-colors">
                                        Test Connection
                                    </button>
                                </div>
                            </div>

                            {/* Tally */}
                            <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-100 space-y-4">
                                <h4 className="text-sm font-black text-black">Tally ERP</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Tally Endpoint URL</label>
                                        <input type="text" name="thirdPartyIntegrations.tally.endpointUrl" value={settings.thirdPartyIntegrations?.tally?.endpointUrl || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="http://127.0.0.1:9000" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-black mb-1">Tally API Key</label>
                                        <div className="relative">
                                            <input 
                                                type={showTallyKey ? "text" : "password"} 
                                                name="thirdPartyIntegrations.tally.apiKey" 
                                                value={settings.thirdPartyIntegrations?.tally?.apiKey || ''} 
                                                onChange={handleChange} 
                                                className="w-full px-4 py-2 pr-10 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" 
                                                placeholder="API Key / Token" 
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowTallyKey(!showTallyKey)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                            >
                                                {showTallyKey ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <label className="flex items-center gap-2 font-bold text-xs cursor-pointer">
                                        <input type="checkbox" name="thirdPartyIntegrations.tally.isConnected" checked={settings.thirdPartyIntegrations?.tally?.isConnected || false} onChange={handleChange} className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500" />
                                        Enable Tally Integration
                                    </label>
                                    <button type="button" onClick={() => testIntegrationConnection('tally')} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-black font-bold text-xs rounded-xl transition-colors">
                                        Test Connection
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Section 7: SSO Config */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200 space-y-6 relative overflow-hidden">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xs font-black uppercase tracking-widest text-neutral-400">Single Sign-On (SSO) Setup</h3>
                                <span className="text-[10px] font-bold text-orange-500 bg-orange-50 border border-rose-100 px-2 py-0.5 rounded-md">Enterprise Plan Feature</span>
                            </div>

                            <div className="relative">
                                {/* Premium Lock Overlay */}
                                {!isEnterprise && (
                                    <div className="absolute inset-0 bg-neutral-50/80 backdrop-blur-xs z-10 flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-rose-200">
                                        <span className="text-2xl mb-2" role="img" aria-label="Locked">🔒</span>
                                        <h4 className="text-sm font-bold text-black">SSO is an Enterprise Feature</h4>
                                        <p className="text-xs text-neutral-500 max-w-70 mt-1 mb-3">Upgrade your subscription plan to Enterprise to configure Single Sign-On for your corporate domain.</p>
                                        <a href="/admin/upgrade" className="px-4 py-2 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow-md transition-all active:scale-[0.98]">
                                            Upgrade Subscription <span role="img" aria-hidden="true">⚡</span>
                                        </a>
                                    </div>
                                )}

                                <div className={`bg-neutral-50 p-4 rounded-xl border border-neutral-100 space-y-4 ${!isEnterprise ? 'opacity-30 select-none pointer-events-none' : ''}`}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-black mb-1">Identity Provider</label>
                                            <select name="ssoSettings.provider" value={settings.ssoSettings?.provider || 'None'} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white">
                                                <option value="None">None</option>
                                                <option value="Google">Google Workspace SAML</option>
                                                <option value="Okta">Okta SSO</option>
                                                <option value="AzureAD">Microsoft Azure AD</option>
                                                <option value="Auth0">Auth0</option>
                                                <option value="SAML">Custom SAML 2.0</option>
                                                <option value="OIDC">Custom OpenID Connect (OIDC)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-black mb-1">Identity Provider Metadata URL / Endpoint</label>
                                            <input type="text" name="ssoSettings.idpUrl" value={settings.ssoSettings?.idpUrl || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="https://idp.example.com/metadata" disabled={settings.ssoSettings?.provider === 'None'} />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-black mb-1">SSO Client ID / Entity ID</label>
                                            <input type="text" name="ssoSettings.clientId" value={settings.ssoSettings?.clientId || ''} onChange={handleChange} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="Entity ID" disabled={settings.ssoSettings?.provider === 'None'} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-black mb-1">SSO Client Secret / Certificate</label>
                                            <div className="relative">
                                                <input 
                                                    type={showSsoSecret ? "text" : "password"} 
                                                    name="ssoSettings.clientSecret" 
                                                    value={settings.ssoSettings?.clientSecret || ''} 
                                                    onChange={handleChange} 
                                                    className="w-full px-4 py-2 pr-10 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" 
                                                    placeholder="X.509 Certificate or Secret" 
                                                    disabled={settings.ssoSettings?.provider === 'None'} 
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowSsoSecret(!showSsoSecret)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                                    disabled={settings.ssoSettings?.provider === 'None'}
                                                >
                                                    {showSsoSecret ? (
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {settings.ssoSettings?.provider === 'AzureAD' && (
                                        <div>
                                            <label className="block text-xs font-bold text-black mb-1">Microsoft Tenant ID</label>
                                            <input type="text" name="ssoSettings.tenantId" value={settings.ssoSettings?.tenantId || ''} onChange={(e) => {
                                                setSettings(prev => ({
                                                    ...prev,
                                                    ssoSettings: { ...prev.ssoSettings, tenantId: e.target.value }
                                                }));
                                            }} className="w-full px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white" placeholder="Directory (tenant) ID" />
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center pt-2">
                                        <label className="flex items-center gap-2 font-bold text-xs cursor-pointer">
                                            <input type="checkbox" name="ssoSettings.enabled" checked={settings.ssoSettings?.enabled || false} onChange={handleChange} disabled={settings.ssoSettings?.provider === 'None'} className="rounded border-neutral-300 text-orange-500 focus:ring-orange-500" />
                                            Enable SSO Sign-In
                                        </label>
                                        <div className="flex gap-2">
                                            {settings.ssoSettings?.isConnected && (
                                                <span className="px-3 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl flex items-center border border-emerald-100">
                                                    Connected <span role="img" aria-label="Success" className="ml-1">✅</span>
                                                </span>
                                            )}
                                            <button type="button" onClick={testSsoLogin} disabled={settings.ssoSettings?.provider === 'None'} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-black font-bold text-xs rounded-xl transition-colors disabled:opacity-50">
                                                Test Connection <span role="img" aria-hidden="true">⚡</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end mt-8">
                            <button type="submit" className="bg-black text-white font-black text-sm uppercase tracking-widest px-8 py-4 rounded-xl shadow-lg hover:bg-neutral-800 hover:-translate-y-1 transition-all">
                                Save Settings
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}