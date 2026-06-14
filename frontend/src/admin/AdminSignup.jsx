import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const inputBaseStyles = "w-full pl-4 pr-4 py-3 text-sm font-bold bg-neutral-50 border rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-rose-600 transition-all text-black border-neutral-200";
const labelStyles = "block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1.5";

export default function AdminSignup() {
    const navigate = useNavigate();

    // 1. SYSTEM & AUTHENTICATION (Required)
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');

    // 2. CORPORATE IDENTITY (Required)
    const [companyName, setCompanyName] = useState('');
    const [companyType, setCompanyType] = useState('Startup');
    const [industryType, setIndustryType] = useState('IT');
    const [website, setWebsite] = useState('');
    const [branchLocation, setBranchLocation] = useState('HQ');
    const [companyStartDate, setCompanyStartDate] = useState('');
    const [companySizeRange, setCompanySizeRange] = useState('1-10');
    const [profileImage, setProfileImage] = useState(null);

    // MAP AUTOCOMPLETE STATES
    const [branchSuggestions, setBranchSuggestions] = useState([]);
    const [isBranchVerified, setIsBranchVerified] = useState(false);
    const [branchLat, setBranchLat] = useState(null);
    const [branchLng, setBranchLng] = useState(null);
    const [showBranchDropdown, setShowBranchDropdown] = useState(false);
    const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
    const branchDebounceRef = useRef(null);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowBranchDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleBranchChange = (e) => {
        const val = e.target.value;
        setBranchLocation(val);
        setIsBranchVerified(false); 
        setBranchLat(null);
        setBranchLng(null);
        if (!val.trim()) {
            setBranchSuggestions([]);
            setShowBranchDropdown(false);
            return;
        }
        
        setShowBranchDropdown(true);
        setIsFetchingSuggestions(true);
        if (branchDebounceRef.current) clearTimeout(branchDebounceRef.current);
        branchDebounceRef.current = setTimeout(async () => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`);
                const data = await res.json();
                setBranchSuggestions(data || []);
            } catch(e) {
                console.error(e);
            } finally {
                setIsFetchingSuggestions(false);
            }
        }, 500);
    };

    const handleSelectBranch = (suggestion) => {
        setBranchLocation(suggestion.display_name);
        setBranchLat(suggestion.lat);
        setBranchLng(suggestion.lon);
        setIsBranchVerified(true);
        setShowBranchDropdown(false);
        setBranchSuggestions([]);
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
                    setBranchLocation(data.display_name);
                    setBranchLat(latitude);
                    setBranchLng(longitude);
                    setIsBranchVerified(true);
                    setShowBranchDropdown(false);
                    setBranchSuggestions([]);
                }
            } catch (err) {
                console.error(err);
                alert('Could not resolve current location address');
            }
        }, () => {
            alert('Unable to retrieve your location');
        });
    };

    // 3. LEGAL & COMPLIANCE (Required Verification)
    const [registrationNumber, setRegistrationNumber] = useState('');
    const [panId, setPanId] = useState('');
    const [gstId, setGstId] = useState('');
    const [tanId, setTanId] = useState('');

    // 4. SYSTEM LOCALIZATION (Optional)
    const [financialYear, setFinancialYear] = useState('Apr-Mar');
    const [workingDays, setWorkingDays] = useState('Mon-Fri');
    const [workingHours, setWorkingHours] = useState('9 AM - 6 PM');
    const [timeZone, setTimeZone] = useState('IST');
    const [currency, setCurrency] = useState('INR');
    const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
    const [language, setLanguage] = useState('English');

    // 5. SOCIAL LINKS & SMTP (Optional)
    const [socialLinks, setSocialLinks] = useState({ linkedin: '', facebook: '', twitter: '' });
    const [smtpSettings, setSmtpSettings] = useState({ host: '', port: 587, user: '', pass: '' });

    // 🛡️ VERIFICATION STATES
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);
    const [isRegVerified, setIsRegVerified] = useState(false);
    const [isPanVerified, setIsPanVerified] = useState(false);
    const [isGstVerified, setIsGstVerified] = useState(false);
    const [isTanVerified, setIsTanVerified] = useState(false);

    // UI & MODAL STATES
    const [otpModal, setOtpModal] = useState({ isOpen: false, targetField: '', valuePending: '', dummyOtp: '' });
    const [userOtpInput, setUserOtpInput] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showSmtpPassword, setShowSmtpPassword] = useState(false);
    const [error, setError] = useState('');

    // Logo Upload to Base64
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                setError("Image size must be less than 2MB.");
                return;
            }
            setError('');
            const reader = new FileReader();
            reader.onloadend = () => setProfileImage(reader.result);
            reader.readAsDataURL(file);
        }
    };

    // Trigger OTP Generation
    const handleTriggerOtpDispatch = (fieldType, rawValue) => {
        if (!rawValue.trim()) {
            setError(`Please specify a valid value before verifying ${fieldType.toUpperCase()}.`);
            return;
        }
        setError('');
        const simulatedToken = Math.floor(1000 + Math.random() * 9000).toString(); // Random 4-digit code
        let message = `Sending verification code to ${rawValue.trim()}`;
        if (fieldType === 'pan' || fieldType === 'gst' || fieldType === 'tan' || fieldType === 'registration') {
            message = `Connecting to Govt Portal... Sending OTP to the mobile number registered with ${rawValue.trim().toUpperCase()}`;
        } else if (fieldType === 'phone') {
            message = `Sending SMS OTP to +91-${rawValue.trim()}`;
        } else if (fieldType === 'email') {
            message = `Sending secure link and OTP to ${rawValue.trim().toLowerCase()}`;
        }

        setOtpModal({ isOpen: true, targetField: fieldType, valuePending: rawValue.trim(), message, dummyOtp: simulatedToken });
        setTimeout(() => alert(`🔔 MOCK SMS RECEIVED:\n\nYour security code is: ${simulatedToken}\n\n(Use this to verify)`), 500);
    };

    // Verify OTP Input
    const handleVerifyOtpSubmit = (e) => {
        e.preventDefault();
        if (userOtpInput !== otpModal.dummyOtp) {
            alert(`❌ Invalid OTP. Please check your SMS and try again.`);
            return;
        }

        if (otpModal.targetField === 'phone') { setIsPhoneVerified(true); setPhone(otpModal.valuePending); }
        else if (otpModal.targetField === 'email') { setIsEmailVerified(true); setEmail(otpModal.valuePending.toLowerCase()); }
        else if (otpModal.targetField === 'registration') { setIsRegVerified(true); setRegistrationNumber(otpModal.valuePending.toUpperCase()); }
        else if (otpModal.targetField === 'pan') { setIsPanVerified(true); setPanId(otpModal.valuePending.toUpperCase()); }
        else if (otpModal.targetField === 'gst') { setIsGstVerified(true); setGstId(otpModal.valuePending.toUpperCase()); }
        else if (otpModal.targetField === 'tan') { setIsTanVerified(true); setTanId(otpModal.valuePending.toUpperCase()); }

        setUserOtpInput('');
        setOtpModal({ isOpen: false, targetField: '', valuePending: '', message: '', dummyOtp: '' });
    };

    // Submit the Form
    const handleSignupSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (!profileImage) {
            setError("Please upload a Company Logo or Profile Picture.");
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        // Check if all 5 verification pipelines are complete
        if (!isEmailVerified || !isPhoneVerified || !isRegVerified || !isPanVerified || !isGstVerified || !isTanVerified) {
            setError("Compliance check incomplete. Please verify Email, Phone, Reg No, PAN, GST, and TAN.");
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        // Build Payload matching Backend Schema
        const pendingAdminPayload = {
            adminId: `ADM-${Date.now()}`,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            phone,
            companyName: companyName.trim(),
            logo: profileImage,
            website: website.trim(),
            companyType,
            industryType,
            companySizeRange,
            companyStartDate,
            branchLocation: branchLocation.trim(),
            branchLat,
            branchLng,
            registrationNumber,
            panId,
            gstId,
            tanId,
            employeeQuotaTarget: companySizeRange === '1-10' ? 10 : companySizeRange === '11-50' ? 50 : companySizeRange === '51-200' ? 200 : companySizeRange === '201-500' ? 500 : 1000,

            // Optional/New Fields mapped
            financialYear, workingDays, workingHours, timeZone, currency, dateFormat, language,
            socialLinks, smtpSettings
        };

        localStorage.setItem('pendingAdminData', JSON.stringify(pendingAdminPayload));
        navigate('/admin/signup-plan');
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-white p-4">

            {/* OTP VERIFICATION MODAL */}
            {otpModal.isOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-fadeIn">
                        <div className="text-center">
                            {/* FIXED EMOJI HERE */}
                            <span className="text-3xl" role="img" aria-label="lock">🔐</span>
                            <h3 className="text-lg font-black text-black uppercase mt-2">Verify {otpModal.targetField}</h3>
                            <p className="text-xs text-neutral-500 font-bold mt-2 leading-relaxed">{otpModal.message}</p>
                        </div>
                        <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                            <input type="text" maxLength={4} value={userOtpInput} onChange={(e) => setUserOtpInput(e.target.value.replace(/\D/g, ''))} className="w-full px-4 py-3 border rounded-xl text-center font-mono text-xl tracking-widest outline-none focus:border-rose-600" placeholder="Enter 1234" required />
                            <div className="flex gap-2">
                                <button type="button" onClick={() => { setOtpModal({ isOpen: false }); setUserOtpInput(''); }} className="w-1/2 bg-neutral-50 text-neutral-500 font-bold py-3 rounded-xl text-xs uppercase tracking-widest">Cancel</button>
                                <button type="submit" className="w-1/2 bg-rose-700 text-white font-black py-3 rounded-xl shadow-md text-xs uppercase tracking-widest">Verify</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-neutral-100 p-8 my-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-rose-800 to-purple-900" />

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black text-black tracking-tight uppercase">Admin Registration</h1>
                    <p className="text-xs font-bold text-neutral-400 mt-1 uppercase tracking-wider">Initialize corporate workspace and compliance data</p>
                </div>

                {/* FIXED EMOJI HERE */}
                {error && (
                    <div className="mb-6 p-4 text-xs font-black uppercase tracking-wider border rounded-xl bg-rose-50 text-rose-700 border-rose-200">
                        <span role="img" aria-label="warning">⚠️</span> {error}
                    </div>
                )}

                <form onSubmit={handleSignupSubmit} className="space-y-10">

                    {/* LOGO UPLOAD */}
                    <div className="flex flex-col items-center justify-center">
                        <label className="relative cursor-pointer group">
                            <div className={`w-28 h-28 rounded-full border-2 border-dashed flex flex-col items-center justify-center overflow-hidden transition-all ${profileImage ? 'border-rose-600' : 'border-neutral-300 hover:bg-neutral-50'}`}>
                                {profileImage ? <img src={profileImage} alt="Logo" className="w-full h-full object-cover" /> : <span className="text-[9px] font-black uppercase text-neutral-400">Upload Logo</span>}
                            </div>
                            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                        </label>
                    </div>

                    {/* 1. SYSTEM & ACCESS */}
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100">
                        <span className="block text-[10px] font-black text-orange-600 uppercase tracking-widest pb-2 border-b border-neutral-200 mb-4">1. System & Account Access (Required)</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <label className={labelStyles}>Founder / Admin Name *</label>
                                <input type="text" placeholder="John Doe" value={name} onChange={e => setName(e.target.value)} required className={inputBaseStyles} />
                            </div>
                            <div className="relative">
                                <label className={labelStyles}>Secure Email Login *</label>
                                <input type="email" disabled={isEmailVerified} placeholder="admin@company.com" value={email} onChange={e => setEmail(e.target.value)} required className={isEmailVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none" : inputBaseStyles} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('email', email)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isEmailVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isEmailVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                            <div className="relative sm:col-span-2">
                                <label className={labelStyles}>Secure Password *</label>
                                <input type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required className={inputBaseStyles} />
                                {/* FIXED EMOJI HERE */}
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-9.5 text-xs" aria-label={showPassword ? "Hide password" : "Show password"}>
                                    <span role="img" aria-hidden="true">👁️</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 2. CORPORATE IDENTITY */}
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100 relative z-20">
                        <span className="block text-[10px] font-black text-orange-600 uppercase tracking-widest pb-2 border-b border-neutral-200 mb-4">2. Corporate Identity (Required)</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div className="sm:col-span-2">
                                <label className={labelStyles}>Company Name *</label>
                                <input type="text" placeholder="Nexus Quantum Corp" value={companyName} onChange={e => setCompanyName(e.target.value)} required className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>Company Type *</label>
                                <select value={companyType} onChange={e => setCompanyType(e.target.value)} required className={inputBaseStyles}>
                                    <option value="Startup">Startup</option><option value="SME">SME</option><option value="Enterprise">Enterprise</option><option value="MNC">MNC</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Industry Type *</label>
                                <select value={industryType} onChange={e => setIndustryType(e.target.value)} required className={inputBaseStyles}>
                                    <option value="IT">IT / Software</option><option value="SaaS">SaaS</option><option value="Finance">Finance</option><option value="Healthcare">Healthcare</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Company Size *</label>
                                <select value={companySizeRange} onChange={e => setCompanySizeRange(e.target.value)} required className={inputBaseStyles}>
                                    <option value="1-10">1-10 Employees</option><option value="11-50">11-50 Employees</option><option value="51-200">51-200 Employees</option><option value="201-500">201-500 Employees</option><option value="501+">501+ Employees</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Incorporation Date *</label>
                                <input type="date" value={companyStartDate} onChange={e => setCompanyStartDate(e.target.value)} required className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>Corporate Website *</label>
                                <input type="url" placeholder="https://company.com" value={website} onChange={e => setWebsite(e.target.value)} required className={inputBaseStyles} />
                            </div>
                            <div ref={wrapperRef} className="relative">
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">HQ Location / Branch *</label>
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
                                        placeholder="BKC Complex, Mumbai" 
                                        value={branchLocation} 
                                        onChange={handleBranchChange} 
                                        required 
                                        className={`${inputBaseStyles} ${isBranchVerified ? 'pr-10 bg-emerald-50 text-emerald-800' : ''}`}
                                    />
                                    {isBranchVerified && (
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600">
                                            ✅
                                        </div>
                                    )}
                                </div>
                                
                                {isBranchVerified ? (
                                    <div className="mt-2 flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-emerald-600">✓ Verified by Map</span>
                                    </div>
                                ) : branchLocation.trim() && !showBranchDropdown ? (
                                    <div className="mt-2 flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-neutral-400">Custom Address</span>
                                    </div>
                                ) : null}

                                {/* Dropdown */}
                                {showBranchDropdown && branchLocation.trim() && (
                                    <div className="absolute z-[100] w-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                        {isFetchingSuggestions ? (
                                            <div className="p-4 text-xs text-neutral-500 text-center">Searching...</div>
                                        ) : branchSuggestions.length > 0 ? (
                                            <ul className="py-2">
                                                {branchSuggestions.map((sug, i) => (
                                                    <li 
                                                        key={i} 
                                                        onClick={() => handleSelectBranch(sug)}
                                                        className="px-4 py-2 hover:bg-neutral-50 cursor-pointer border-b border-neutral-100 last:border-0"
                                                    >
                                                        <div className="text-xs font-bold text-neutral-800">{sug.display_name.split(',')[0]}</div>
                                                        <div className="text-[10px] text-neutral-500 line-clamp-1">{sug.display_name}</div>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <div className="p-4 text-xs text-neutral-500 text-center">No exact matches. Click outside to use custom.</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 3. LEGAL & COMPLIANCE PIPELINE */}
                    <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 relative z-10">
                        <span className="block text-[10px] font-black text-rose-600 uppercase tracking-widest pb-2 border-b border-rose-200 mb-4">3. Verification Pipeline (Required)</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div className="relative">
                                <label className={labelStyles}>Contact Number *</label>
                                <input type="tel" disabled={isPhoneVerified} placeholder="10-digit phone" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} required className={isPhoneVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none" : inputBaseStyles} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('phone', phone)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isPhoneVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isPhoneVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                            <div className="relative">
                                <label className={labelStyles}>Registration Number (CIN) *</label>
                                <input type="text" disabled={isRegVerified} placeholder="U12345MH2023PTC123456" value={registrationNumber} onChange={e => setRegistrationNumber(e.target.value.toUpperCase())} required className={isRegVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none uppercase" : `${inputBaseStyles} uppercase`} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('registration', registrationNumber)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isRegVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isRegVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                            <div className="relative">
                                <label className={labelStyles}>PAN ID *</label>
                                <input type="text" disabled={isPanVerified} maxLength={10} placeholder="ABCDE1234F" value={panId} onChange={e => setPanId(e.target.value.toUpperCase())} required className={isPanVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none uppercase" : `${inputBaseStyles} uppercase`} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('pan', panId)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isPanVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isPanVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                            <div className="relative">
                                <label className={labelStyles}>GSTIN *</label>
                                <input type="text" disabled={isGstVerified} maxLength={15} placeholder="22AAAAA1111A1Z1" value={gstId} onChange={e => setGstId(e.target.value.toUpperCase())} required className={isGstVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none uppercase" : `${inputBaseStyles} uppercase`} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('gst', gstId)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isGstVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isGstVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                            <div className="relative sm:col-span-2">
                                <label className={labelStyles}>TAN Number *</label>
                                <input type="text" disabled={isTanVerified} maxLength={10} placeholder="MUMM12345E" value={tanId} onChange={e => setTanId(e.target.value.toUpperCase())} required className={isTanVerified ? "w-full pl-4 pr-24 py-3 text-sm font-bold bg-emerald-50 text-emerald-800 rounded-xl outline-none uppercase" : `${inputBaseStyles} uppercase`} />
                                <button type="button" onClick={() => handleTriggerOtpDispatch('tan', tanId)} className={`absolute right-2 top-7.5 text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${isTanVerified ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-500 text-white hover:bg-rose-600'}`}>{isTanVerified ? "✓ Verified" : "Verify"}</button>
                            </div>
                        </div>
                    </div>

                    {/* 4. SYSTEM LOCALIZATION */}
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100">
                        <span className="block text-[10px] font-black text-orange-600 uppercase tracking-widest pb-2 border-b border-neutral-200 mb-4">4. Localization Settings (Optional)</span>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                                <label className={labelStyles}>Financial Year</label>
                                <select value={financialYear} onChange={e => setFinancialYear(e.target.value)} className={inputBaseStyles}>
                                    <option value="Apr-Mar">Apr-Mar</option><option value="Jan-Dec">Jan-Dec</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Working Days</label>
                                <select value={workingDays} onChange={e => setWorkingDays(e.target.value)} className={inputBaseStyles}>
                                    <option value="Mon-Fri">Mon-Fri</option><option value="Mon-Sat">Mon-Sat</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Currency</label>
                                <select value={currency} onChange={e => setCurrency(e.target.value)} className={inputBaseStyles}>
                                    <option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelStyles}>Time Zone</label>
                                <select value={timeZone} onChange={e => setTimeZone(e.target.value)} className={inputBaseStyles}>
                                    <option value="IST">IST</option><option value="GMT">GMT</option><option value="EST">EST</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* 5. SOCIAL MEDIA LINKS */}
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100">
                        <span className="block text-[10px] font-black text-orange-600 uppercase tracking-widest pb-2 border-b border-neutral-200 mb-4">5. Social Media Presence (Optional)</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className={labelStyles}>LinkedIn</label>
                                <input type="url" placeholder="URL" value={socialLinks.linkedin} onChange={e => setSocialLinks({ ...socialLinks, linkedin: e.target.value })} className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>Twitter</label>
                                <input type="url" placeholder="URL" value={socialLinks.twitter} onChange={e => setSocialLinks({ ...socialLinks, twitter: e.target.value })} className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>Facebook</label>
                                <input type="url" placeholder="URL" value={socialLinks.facebook} onChange={e => setSocialLinks({ ...socialLinks, facebook: e.target.value })} className={inputBaseStyles} />
                            </div>
                        </div>
                    </div>

                    {/* 6. SMTP SETUP */}
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100">
                        <span className="block text-[10px] font-black text-orange-600 uppercase tracking-widest pb-2 border-b border-neutral-200 mb-4">6. Automated Email Integration / SMTP (Optional)</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={labelStyles}>SMTP Host</label>
                                <input type="text" placeholder="smtp.gmail.com" value={smtpSettings.host} onChange={e => setSmtpSettings({ ...smtpSettings, host: e.target.value })} className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>SMTP Port</label>
                                <input type="number" placeholder="587" value={smtpSettings.port} onChange={e => setSmtpSettings({ ...smtpSettings, port: e.target.value })} className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>Sender Email (User)</label>
                                <input type="email" placeholder="no-reply@company.com" value={smtpSettings.user} onChange={e => setSmtpSettings({ ...smtpSettings, user: e.target.value })} className={inputBaseStyles} />
                            </div>
                            <div>
                                <label className={labelStyles}>App Password</label>
                                <div className="relative">
                                    <input 
                                        type={showSmtpPassword ? "text" : "password"} 
                                        placeholder="••••••••" 
                                        value={smtpSettings.pass} 
                                        onChange={e => setSmtpSettings({ ...smtpSettings, pass: e.target.value })} 
                                        className={`${inputBaseStyles} pr-10`} 
                                    />
                                    <button 
                                        type="button" 
                                        onClick={() => setShowSmtpPassword(!showSmtpPassword)} 
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                    >
                                        {showSmtpPassword ? (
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
                    </div>

                    <button type="submit" className="w-full font-black text-xs uppercase tracking-widest py-4 rounded-xl bg-black text-white hover:bg-black shadow-xl mt-4">
                        Proceed to Subscription Plan →
                    </button>
                    <button type="button" onClick={() => navigate('/')} className="w-full text-center text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-orange-600 mt-2">
                        ← Cancel and Return to Login
                    </button>
                </form>
            </div>
        </div>
    );
}