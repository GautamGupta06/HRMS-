import { useState, useEffect, useRef } from 'react';
import AdminSidebar from '../components/AdminSidebar.jsx';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Plan price mapping
const PLAN_PRICES = {
    '1 month Go': '1,499',
    '3 months Plus': '5,999',
    '6 months Pro': '24,999',
    'Go': '1,499',
    'Plus': '5,999',
    'Pro': '24,999',
    'None': '0'
};

export default function AdminProfile() {
    const [adminData, setAdminData] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Form state initialized with all schema fields
    const [formData, setFormData] = useState({
        name: '', companyName: '', companyType: 'Startup', industryType: 'IT',
        website: '', branchLocation: 'HQ', branchLat: null, branchLng: null, phone: '', panId: '', gstId: '',
        registrationNumber: '', tanId: '', companySizeRange: '1-10',
        financialYear: 'Apr-Mar', workingDays: 'Mon-Fri', workingHours: '9 AM - 6 PM',
        timeZone: 'IST', currency: 'INR', dateFormat: 'DD/MM/YYYY', language: 'English',
        selectedPlanName: 'None', planPrice: '0', subscriptionExpiry: '', autoRenew: false,
        socialLinks: { linkedin: '', facebook: '', twitter: '' },
        branches: [],
        smtpSettings: { host: '', port: 587, user: '', pass: '' }
    });

    const [verified, setVerified] = useState({ phone: true, pan: true, gst: true, tan: true });
    const [activeOtp, setActiveOtp] = useState(null);
    const [showSmtpPassword, setShowSmtpPassword] = useState(false);
    const [otpCode, setOtpCode] = useState("");
    const [generatedOtp, setGeneratedOtp] = useState("");
    const [subscriptionLoading, setSubscriptionLoading] = useState(false);
    const [couponCode, setCouponCode] = useState('');
    const [couponResult, setCouponResult] = useState('');
    const [subscriptionMessage, setSubscriptionMessage] = useState('');
    const [paymentHistory, setPaymentHistory] = useState([]);
    
    // Checkout Modal State
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [checkoutPlan, setCheckoutPlan] = useState(null);
    const [couponDiscount, setCouponDiscount] = useState(0);
    const [validatedCoupon, setValidatedCoupon] = useState(null);
    const [isPaymentSlipOpen, setIsPaymentSlipOpen] = useState(false);
    const [paymentSlipFile, setPaymentSlipFile] = useState(null);
    const [availablePlans, setAvailablePlans] = useState([]);
    const confidentialFields = ['phone', 'pan', 'gst', 'tan'];

    // MAP AUTOCOMPLETE STATES
    const [branchSuggestions, setBranchSuggestions] = useState([]);
    const [isBranchVerified, setIsBranchVerified] = useState(false);
    const [activeBranchIndex, setActiveBranchIndex] = useState(null);
    const [showBranchDropdown, setShowBranchDropdown] = useState(false);
    const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
    const branchDebounceRef = useRef(null);
    const hqWrapperRef = useRef(null);
    const branchWrapperRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            const clickedOutsideHQ = hqWrapperRef.current && !hqWrapperRef.current.contains(event.target);
            const clickedOutsideBranch = branchWrapperRef.current && !branchWrapperRef.current.contains(event.target);
            if (clickedOutsideHQ && clickedOutsideBranch) {
                setShowBranchDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleBranchChange = (e, idx = null) => {
        const val = e.target.value;
        setActiveBranchIndex(idx);
        
        if (idx === null) {
            setFormData(prev => ({ ...prev, branchLocation: val, branchLat: null, branchLng: null }));
            setIsBranchVerified(false); 
        } else {
            setFormData(prev => {
                const newBranches = [...(prev.branches || [])];
                if (newBranches[idx]) {
                    newBranches[idx].address = val;
                    newBranches[idx].lat = null;
                    newBranches[idx].lng = null;
                    newBranches[idx].isVerified = false;
                }
                return { ...prev, branches: newBranches };
            });
        }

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
        if (activeBranchIndex === null) {
            setFormData(prev => ({ ...prev, branchLocation: suggestion.display_name, branchLat: suggestion.lat, branchLng: suggestion.lon }));
            setIsBranchVerified(true);
        } else {
            setFormData(prev => {
                const newBranches = [...(prev.branches || [])];
                if (newBranches[activeBranchIndex]) {
                    newBranches[activeBranchIndex].address = suggestion.display_name;
                    newBranches[activeBranchIndex].lat = suggestion.lat;
                    newBranches[activeBranchIndex].lng = suggestion.lon;
                    newBranches[activeBranchIndex].isVerified = true;
                }
                return { ...prev, branches: newBranches };
            });
        }
        setShowBranchDropdown(false);
        setBranchSuggestions([]);
    };

    const handleDropCurrentLocation = (idx = null) => {
        setActiveBranchIndex(idx);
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
                    if (idx === null) {
                        setFormData(prev => ({ ...prev, branchLocation: data.display_name, branchLat: latitude, branchLng: longitude }));
                        setIsBranchVerified(true);
                    } else {
                        setFormData(prev => {
                            const newBranches = [...(prev.branches || [])];
                            if (newBranches[idx]) {
                                newBranches[idx].address = data.display_name;
                                newBranches[idx].lat = latitude;
                                newBranches[idx].lng = longitude;
                                newBranches[idx].isVerified = true;
                            }
                            return { ...prev, branches: newBranches };
                        });
                    }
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

    // Hoisted function so it can be used in effects before its textual declaration
    async function fetchAdminProfile() {
        setIsLoading(true);
        const token = localStorage.getItem('authToken');
        try {
            const [profileRes, invoicesRes] = await Promise.all([
                fetch('/api/auth/admin-profile', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/subscriptions/invoices', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            const profileData = await profileRes.json();
            if (!profileRes.ok) throw new Error(profileData.message || 'Failed to load profile.');
            
            setAdminData(profileData);
            
            // Set planPrice based on dynamic planPrice or fallback to '0'
            const planPrice = profileData.planPrice || '0';
            setFormData(prev => ({ ...prev, ...profileData, planPrice }));
            sessionStorage.setItem('adminProfileData', JSON.stringify(profileData));

            if (invoicesRes.ok) {
                const invoicesData = await invoicesRes.json();
                const mappedInvoices = invoicesData.map(inv => ({
                    id: inv.invoiceNumber,
                    date: new Date(inv.paymentDate || inv.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
                    plan: inv.subscriptionId?.planName || 'Subscription',
                    amount: inv.totalAmount,
                    status: inv.status,
                    taxAmount: inv.taxAmount,
                    baseAmount: inv.amount,
                    paymentMethod: inv.paymentMethod || 'Credit Card',
                    companyName: profileData.companyName || 'Company',
                    adminEmail: profileData.email || profileData.adminEmail || 'admin@company.com'
                }));
                setPaymentHistory(mappedInvoices);
            }
        } catch (err) {
            toast.error(err.message || "Failed to load profile.");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        fetchAdminProfile();
        const fetchPlans = async () => {
            try {
                const res = await fetch('/api/superadmin/plans');
                const data = await res.json();
                if (res.ok && data.plans) {
                    const plans = data.plans.filter(p => p.status !== 'Inactive');
                    setAvailablePlans(plans);
                    
                    setFormData(prev => {
                        let price = prev.planPrice;
                        if (!price || price === '0') {
                            const matchedPlan = plans.find(p => p.name === prev.selectedPlanName);
                            if (matchedPlan) price = matchedPlan.price;
                        }
                        return { ...prev, planPrice: price };
                    });
                }
            } catch (err) {
                console.error("Error loading plans:", err);
            }
        };
        fetchPlans();
    }, []);

    const handleVerify = () => {
        if (otpCode === generatedOtp) {
            setVerified(prev => ({ ...prev, [activeOtp]: true }));
            setActiveOtp(null);
            setOtpCode("");
            setGeneratedOtp("");
            toast.success("Verification successful! ✅");
        } else {
            toast.error("Invalid OTP. Please check your messages.");
        }
    };

    async function handleSave(e) {
        e.preventDefault();
        
        const token = localStorage.getItem('authToken');
        const res = await fetch('/api/auth/admin-profile', {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        const data = await res.json();

        if (res.ok) {
            toast.success("Profile updated successfully!");
            setIsEditing(false);
            setAdminData(data);
            setFormData(prev => ({ ...prev, ...data }));
            sessionStorage.setItem('adminProfileData', JSON.stringify(data));
        } else {
            toast.error(data.message || "Update failed.");
        }
    };

    const subscriptionExpiryDate = formData.subscriptionExpiry ? new Date(formData.subscriptionExpiry) : null;
    const subscriptionDaysLeft = subscriptionExpiryDate ? Math.max(0, Math.ceil((subscriptionExpiryDate - new Date()) / (1000 * 60 * 60 * 24))) : null;

    const applyCoupon = async () => {
        const code = couponCode.trim().toUpperCase();
        if (!code) {
            setCouponResult('Enter a valid coupon code.');
            return;
        }
        
        try {
            const token = localStorage.getItem('authToken');
            const res = await fetch('/api/auth/validate-coupon', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });
            const data = await res.json();
            
            if (res.ok) {
                setValidatedCoupon(code);
                const currentPrice = checkoutPlan ? Number(checkoutPlan.price.replace(/,/g, '') || 0) : 0;
                let discountAmount = 0;
                if (data.discountType === 'percentage') {
                    discountAmount = Math.round(currentPrice * data.discountValue / 100);
                } else if (data.discountType === 'flat') {
                    discountAmount = data.discountValue;
                }
                // Cap discount at the original price
                if (discountAmount > currentPrice) discountAmount = currentPrice;
                
                setCouponDiscount(discountAmount);
                setCouponResult(`Coupon applied! ${data.discountType === 'percentage' ? `${data.discountValue}%` : `₹${data.discountValue}`} off`);
            } else {
                setValidatedCoupon(null);
                setCouponDiscount(0);
                setCouponResult(data.message || 'Coupon code not recognized.');
            }
        } catch (err) {
            setCouponResult('Error validating coupon.');
        }
    };

    const downloadInvoice = (invoice) => {
        const invoiceHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>Invoice - ${invoice.id}</title>
<style>
  @page { margin: 0.5in; }
  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; line-height: 1.6; }
  .invoice-box { max-width: 800px; margin: auto; padding: 30px; border: 1px solid #eee; box-shadow: 0 0 10px rgba(0, 0, 0, 0.15); font-size: 14px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #ff9900; padding-bottom: 20px; margin-bottom: 20px; }
  .header h1 { color: #ff9900; margin: 0; font-size: 32px; letter-spacing: -1px; }
  .invoice-details { text-align: right; }
  .invoice-details h2 { margin: 0; font-size: 24px; color: #555; }
  .info-section { display: flex; justify-content: space-between; margin-bottom: 40px; }
  .info-block { width: 45%; }
  .info-block h3 { margin: 0 0 10px 0; color: #777; font-size: 12px; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 5px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
  table th { background: #f8f9fa; text-align: left; padding: 12px; border-bottom: 2px solid #ddd; color: #555; font-size: 13px; text-transform: uppercase; }
  table td { padding: 12px; border-bottom: 1px solid #eee; }
  .totals { width: 50%; float: right; }
  .totals-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
  .totals-row.grand-total { font-size: 18px; font-weight: bold; color: #111; border-bottom: none; border-top: 2px solid #333; padding-top: 12px; margin-top: 5px; }
  .footer { clear: both; text-align: center; color: #777; font-size: 12px; margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; }
</style>
</head>
<body>
  <div class="invoice-box">
    <div class="header">
      <div>
        <h1>HRMS PRO</h1>
        <p style="margin:5px 0 0 0; color:#777;">SaaS Subscription Services</p>
      </div>
      <div class="invoice-details">
        <h2>TAX INVOICE</h2>
        <p style="margin:5px 0 0 0; font-weight:bold;"># ${invoice.id}</p>
        <p style="margin:0; color:#777;">Date: ${invoice.date}</p>
        <span style="display:inline-block; margin-top:10px; padding:4px 12px; border-radius:4px; font-weight:bold; font-size:12px; background:${invoice.status === 'Paid' ? '#d4edda' : '#f8d7da'}; color:${invoice.status === 'Paid' ? '#155724' : '#721c24'};">${invoice.status.toUpperCase()}</span>
      </div>
    </div>
    
    <div class="info-section">
      <div class="info-block">
        <h3>Billed To</h3>
        <strong>${invoice.companyName}</strong><br/>
        ${invoice.adminEmail}<br/>
        <br/>
      </div>
      <div class="info-block">
        <h3>Payment Details</h3>
        Method: <strong>${invoice.paymentMethod}</strong><br/>
        Status: <strong>${invoice.status}</strong><br/>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${invoice.plan} Subscription</strong><br/>
            <span style="font-size:12px; color:#777;">HRMS software license</span>
          </td>
          <td style="text-align:right;">₹${Number(invoice.baseAmount || invoice.amount).toLocaleString('en-IN')}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row">
        <span>Subtotal</span>
        <span>₹${Number(invoice.baseAmount || invoice.amount).toLocaleString('en-IN')}</span>
      </div>
      <div class="totals-row">
        <span>Tax / GST (18%)</span>
        <span>₹${Number(invoice.taxAmount || 0).toLocaleString('en-IN')}</span>
      </div>
      <div class="totals-row grand-total">
        <span>Total Paid</span>
        <span>₹${Number(invoice.amount).toLocaleString('en-IN')}</span>
      </div>
    </div>

    <div class="footer">
      <p>Thank you for subscribing to HRMS PRO. If you have any questions about this invoice, please contact support@hrmspro.com.</p>
    </div>
  </div>
  <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); };</script>
</body>
</html>`;
        const win = window.open('', '_blank', 'width=850,height=900');
        if (!win) {
            toast.error('Popup blocked! Please allow popups to download the invoice.');
            return;
        }
        win.document.write(invoiceHTML);
        win.document.close();
    };

    async function handleSubscriptionUpdate(payload) {
        setSubscriptionLoading(true);
        setSubscriptionMessage('');
        const token = localStorage.getItem('authToken');
        try {
            const res = await fetch('/api/auth/admin-subscription', {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to update subscription.');
            setAdminData(data);
            setFormData(prev => ({ ...prev, ...data }));
            sessionStorage.setItem('adminProfileData', JSON.stringify(data));
            fetchAdminProfile(); // Refresh invoices and full state
            setSubscriptionMessage('Subscription updated successfully.');
        } catch (err) {
            setSubscriptionMessage(err.message || 'Subscription update failed.');
        } finally {
            setSubscriptionLoading(false);
        }
    };

    const handleToggleAutoRenew = () => {
        handleSubscriptionUpdate({ autoRenew: !formData.autoRenew });
    };

    const handleCancelSubscription = () => {
        if (!window.confirm('Are you sure you want to cancel the current subscription?')) return;
        handleSubscriptionUpdate({ action: 'cancel' });
    };

    const handlePlanChange = (planName, planPrice) => {
        const durationMonths = 1;
        setCheckoutPlan({
            name: planName,
            price: String(planPrice),
            durationMonths
        });
        setCouponCode('');
        setValidatedCoupon(null);
        setCouponDiscount(0);
        setCouponResult('');
        setIsCheckoutOpen(true);
    };

    const processCheckout = () => {
        if (!checkoutPlan) return;
        setIsCheckoutOpen(false);
        setIsPaymentSlipOpen(true);
    };

    const confirmPaymentAndUpgrade = () => {
        if (!checkoutPlan) return;
        const currentPrice = Number(checkoutPlan.price.replace(/,/g, '') || 0);
        const finalPrice = Math.max(0, currentPrice - couponDiscount);
        
        handleSubscriptionUpdate({
            selectedPlanName: checkoutPlan.name,
            originalPrice: String(currentPrice),
            planPrice: String(finalPrice),
            durationMonths: checkoutPlan.durationMonths,
            couponCode: validatedCoupon,
            autoRenew: true
        });
        setIsPaymentSlipOpen(false);
        setPaymentSlipFile(null);
    };

    const renderInput = (label, key, verKey = null) => (
        <div className="relative">
            <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">{label}</label>
            <div className="flex items-center">
                <input
                    value={formData[key] ?? ''}
                    placeholder={!isEditing ? 'Not set' : `Enter ${label}`}
                    disabled={!isEditing}
                    onChange={e => {
                        setFormData({ ...formData, [key]: e.target.value });
                        if (verKey) setVerified(prev => ({ ...prev, [verKey]: false }));
                    }}
                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500 transition-all duration-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20"
                />
                {verKey && isEditing && (
                    <div className="absolute right-3">
                        {verified[verKey] ? <span className="text-emerald-400 text-lg">✅</span> :
                            <button type="button" onClick={() => {
                                const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
                                setGeneratedOtp(newOtp);
                                setActiveOtp(verKey);
                                toast.info(`Mock SMS Received: Your OTP is ${newOtp}`);
                            }} className="text-[9px] bg-linear-to-r from-amber-400 to-orange-500 text-slate-950 px-3 py-1 rounded-2xl shadow-lg shadow-amber-500/20 transition-transform duration-300 -translate-y-0.5">VERIFY</button>}
                    </div>
                )}
            </div>
        </div>
    );

    const renderSelect = (label, key, options) => (
        <div className="relative">
            <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">{label}</label>
            <select
                value={formData[key] ?? ''}
                disabled={!isEditing}
                onChange={e => setFormData({ ...formData, [key]: e.target.value })}
                className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold transition-all duration-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20 disabled:bg-neutral-50 disabled:text-neutral-500"
            >
                {options.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-white font-sans relative overflow-hidden text-black">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-br from-rose-200/30 via-white to-white blur-3xl" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-72 bg-linear-to-l from-violet-200/10 to-transparent blur-3xl" />
            <AdminSidebar activeModule="settings" />
            <ToastContainer />

            {activeOtp && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white p-6 rounded-3xl w-full max-w-sm shadow-2xl">
                        <h4 className="font-black uppercase mb-2 tracking-widest text-black">OTP Verification: {activeOtp.toUpperCase()}</h4>
                        <p className="text-xs text-neutral-500 font-bold mb-4 leading-relaxed">
                            {activeOtp === 'phone' ? `Sending SMS OTP to +91-${formData.phone}` : `Connecting to Govt Portal... Sending OTP to the mobile number registered with ${activeOtp.toUpperCase()} ${formData[activeOtp + 'Id'] || formData.registrationNumber}`}
                        </p>
                        <input value={otpCode} onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))} placeholder="Enter 1234" className="w-full border border-neutral-300/70 bg-neutral-50/95 p-3 mb-4 rounded-3xl font-mono text-center text-black shadow-sm shadow-slate-500/20 transition-all duration-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20" />
                        <button onClick={handleVerify} className="w-full bg-linear-to-r from-rose-500 to-rose-600 text-slate-950 py-3 rounded-3xl font-black shadow-xl shadow-rose-500/20 transition-transform duration-300 -translate-y-1">Submit</button>
                    </div>
                </div>
            )}

            <main className="flex-1 p-8 overflow-y-auto md:ml-64">
                <form onSubmit={handleSave} className="max-w-5xl mx-auto space-y-8">
                    <div className="bg-white p-6 rounded-4xl border border-neutral-200 flex justify-between items-center shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1">
                        <div>
                            <p className="text-[10px] uppercase tracking-widest text-rose-500/80">Administrator Workspace</p>
                            <h1 className="text-3xl font-black uppercase tracking-[0.12em] text-black mt-3">Platform Settings</h1>
                        </div>
                        <button type="button" onClick={() => setIsEditing(!isEditing)} className="bg-linear-to-r from-rose-500 to-rose-600 text-slate-950 px-6 py-3 rounded-3xl text-xs font-black uppercase tracking-widest shadow-xl shadow-rose-500/20 transition-transform duration-300 -translate-y-1">
                            {isEditing ? "Cancel" : "Edit Profile"}
                        </button>
                    </div>

                    {/* 1. Corporate Identity */}
                    <div className="bg-white p-8 rounded-4xl border border-neutral-200 shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1 relative z-20">
                        <div className="flex justify-between items-center mb-6 border-b border-rose-200/50 pb-4">
                            <h3 className="font-black uppercase text-rose-600">1. Corporate Identity</h3>
                            
                            <label htmlFor="companyLogoUpload" className="relative group w-16 h-16 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 text-xl font-bold overflow-hidden cursor-pointer shadow-md">
                                {formData.companyLogo ? (
                                    <img src={formData.companyLogo} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                    <span>{formData.companyName ? formData.companyName.charAt(0) : "C"}</span>
                                )}
                                <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center text-[8px] tracking-widest text-white backdrop-blur-sm transition-all text-center">UPLOAD LOGO</div>
                            </label>
                            <input type="file" id="companyLogoUpload" accept="image/*" onChange={async (e) => {
                                const file = e.target.files[0];
                                if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = async () => {
                                        const logoData = reader.result;
                                        setFormData(prev => ({ ...prev, companyLogo: logoData }));
                                        const token = localStorage.getItem('authToken');
                                        try {
                                            const res = await fetch('/api/auth/admin-profile', {
                                                method: 'PUT',
                                                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ ...formData, companyLogo: logoData })
                                            });
                                            if (res.ok) {
                                                toast.success("Company Logo updated successfully!");
                                                const data = await res.json();
                                                setAdminData(data);
                                            }
                                        } catch (err) { toast.error("Error saving logo."); }
                                    };
                                    reader.readAsDataURL(file);
                                }
                            }} className="hidden" />
                        </div>
                        <div className="grid grid-cols-3 gap-6">
                            {renderInput("Admin Name", "name")}
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">Secure Email Login</label>
                                <input value={formData.email || ''} disabled={true} className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-neutral-50 text-neutral-500 font-semibold cursor-not-allowed" title="Admin email cannot be changed after registration" />
                            </div>
                            {renderInput("Company Name", "companyName")}
                            {renderInput("Contact Phone", "phone", "phone")}
                            {renderInput("Website", "website")}
                            {renderInput("Company Type", "companyType")}
                            {renderInput("Industry", "industryType")}
                            
                            {/* HQ Location / Branch */}
                            <div ref={hqWrapperRef} className="relative">
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest">HQ Location *</label>
                                    {isEditing && (
                                        <button 
                                            type="button" 
                                            onClick={() => handleDropCurrentLocation(null)}
                                            className="text-[9px] font-bold text-rose-600 hover:text-rose-700 uppercase tracking-widest flex items-center gap-1 bg-rose-50 px-2 py-1 rounded"
                                        >
                                            📍 Drop Current Location
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        placeholder={!isEditing ? 'Not set' : 'HQ Location'}
                                        disabled={!isEditing}
                                        value={formData.branchLocation || ''} 
                                        onChange={e => handleBranchChange(e, null)} 
                                        className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500 transition-all duration-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20"
                                    />
                                    {isBranchVerified && isEditing && (
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">
                                            <span className="text-emerald-500 text-xs">✅</span>
                                            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Verified Map</span>
                                        </div>
                                    )}
                                </div>
                                {showBranchDropdown && activeBranchIndex === null && (
                                    <div className="absolute z-[100] w-full mt-2 bg-white rounded-xl shadow-2xl shadow-slate-200/50 border border-neutral-200 max-h-60 overflow-y-auto">
                                        {isFetchingSuggestions ? (
                                            <div className="p-4 text-center text-xs font-bold text-neutral-400 animate-pulse">Searching maps...</div>
                                        ) : branchSuggestions.length > 0 ? (
                                            branchSuggestions.map((sug, i) => (
                                                <div 
                                                    key={i} 
                                                    onClick={() => handleSelectBranch(sug)}
                                                    className="p-3 text-xs font-semibold text-neutral-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer border-b border-neutral-100 last:border-0 transition-colors flex items-start gap-2"
                                                >
                                                    <span className="mt-0.5 text-rose-400">📍</span>
                                                    <span>{sug.display_name}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-4 text-center text-xs font-bold text-neutral-400">No suggestions found. Using custom address.</div>
                                        )}
                                    </div>
                                )}
                            </div>
                            {renderSelect("Company Size", "companySizeRange", [
                                { value: '1-10', label: '1 - 10 Employees' },
                                { value: '11-50', label: '11 - 50 Employees' },
                                { value: '51-200', label: '51 - 200 Employees' },
                                { value: '201-500', label: '201 - 500 Employees' },
                                { value: '501+', label: '501+ Employees' }
                            ])}
                        </div>
                        <h4 className="font-black uppercase text-xs text-neutral-500 mt-6 mb-4">Social Media Links</h4>
                        <div className="grid grid-cols-3 gap-6">
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">LinkedIn</label>
                                <input
                                    value={formData.socialLinks?.linkedin ?? ''}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? 'Not set' : 'LinkedIn URL'}
                                    onChange={e => setFormData({ ...formData, socialLinks: { ...formData.socialLinks, linkedin: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">Twitter</label>
                                <input
                                    value={formData.socialLinks?.twitter ?? ''}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? 'Not set' : 'Twitter URL'}
                                    onChange={e => setFormData({ ...formData, socialLinks: { ...formData.socialLinks, twitter: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">Facebook</label>
                                <input
                                    value={formData.socialLinks?.facebook ?? ''}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? 'Not set' : 'Facebook URL'}
                                    onChange={e => setFormData({ ...formData, socialLinks: { ...formData.socialLinks, facebook: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                        </div>

                        <div className="mt-8" ref={branchWrapperRef}>
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-black uppercase text-xs text-neutral-500">Branch Locations</h4>
                                {isEditing && (
                                    <button type="button" onClick={() => setFormData({ ...formData, branches: [...(formData.branches || []), { name: '', address: '', type: 'Branch' }] })} className="bg-rose-100 text-rose-700 px-3 py-1 text-xs font-bold rounded-full">
                                        + Add Branch
                                    </button>
                                )}
                            </div>
                            <div className="space-y-4">
                                {formData.branches && formData.branches.map((branch, idx) => (
                                    <div key={idx} className="flex gap-4 items-end bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                                        <div className="flex-1">
                                            <label className="block text-[10px] font-black text-neutral-400 uppercase mb-1">Branch Name</label>
                                            <input value={branch.name} disabled={!isEditing} onChange={e => {
                                                const newBranches = [...formData.branches];
                                                newBranches[idx].name = e.target.value;
                                                setFormData({ ...formData, branches: newBranches });
                                            }} className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 bg-white disabled:bg-neutral-50" placeholder="e.g. London Office" />
                                        </div>
                                        <div className="flex-1 relative">
                                            <div className="flex items-center justify-between mb-1">
                                                <label className="block text-[10px] font-black text-neutral-400 uppercase">Address</label>
                                                {isEditing && (
                                                    <button 
                                                        type="button" 
                                                        onClick={() => handleDropCurrentLocation(idx)}
                                                        className="text-[9px] font-bold text-rose-600 hover:text-rose-700 uppercase tracking-widest flex items-center gap-1 bg-rose-50 px-2 py-1 rounded"
                                                    >
                                                        📍 Drop
                                                    </button>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <input 
                                                    value={branch.address} 
                                                    disabled={!isEditing} 
                                                    onChange={e => handleBranchChange(e, idx)} 
                                                    className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 bg-white disabled:bg-neutral-50" 
                                                    placeholder="Address..." 
                                                />
                                                {branch.isVerified && isEditing && (
                                                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-100">
                                                        <span className="text-emerald-500 text-[10px]">✅</span>
                                                    </div>
                                                )}
                                            </div>
                                            {showBranchDropdown && activeBranchIndex === idx && (
                                                <div className="absolute z-[100] w-full mt-1 bg-white rounded-xl shadow-2xl shadow-slate-200/50 border border-neutral-200 max-h-60 overflow-y-auto">
                                                    {isFetchingSuggestions ? (
                                                        <div className="p-4 text-center text-xs font-bold text-neutral-400 animate-pulse">Searching maps...</div>
                                                    ) : branchSuggestions.length > 0 ? (
                                                        branchSuggestions.map((sug, i) => (
                                                            <div 
                                                                key={i} 
                                                                onClick={() => handleSelectBranch(sug)}
                                                                className="p-3 text-xs font-semibold text-neutral-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer border-b border-neutral-100 last:border-0 transition-colors flex items-start gap-2"
                                                            >
                                                                <span className="mt-0.5 text-rose-400">📍</span>
                                                                <span>{sug.display_name}</span>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="p-4 text-center text-xs font-bold text-neutral-400">No suggestions found. Using custom address.</div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="w-32">
                                            <label className="block text-[10px] font-black text-neutral-400 uppercase mb-1">Type</label>
                                            <select value={branch.type} disabled={!isEditing} onChange={e => {
                                                const newBranches = [...formData.branches];
                                                newBranches[idx].type = e.target.value;
                                                setFormData({ ...formData, branches: newBranches });
                                            }} className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 bg-white disabled:bg-neutral-50">
                                                <option value="Branch">Branch</option>
                                                <option value="HQ">HQ</option>
                                            </select>
                                        </div>
                                        {isEditing && (
                                            <button type="button" onClick={() => {
                                                const newBranches = formData.branches.filter((_, i) => i !== idx);
                                                setFormData({ ...formData, branches: newBranches });
                                            }} className="bg-rose-100 text-rose-600 px-3 py-2 rounded-xl text-xs font-bold">Remove</button>
                                        )}
                                    </div>
                                ))}
                                {(!formData.branches || formData.branches.length === 0) && (
                                    <p className="text-xs text-neutral-400 italic">No branch locations added.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 2. Legal & Compliance */}
                    <div className="bg-white p-8 rounded-4xl border border-neutral-200 shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1 relative z-10">
                        <h3 className="font-black uppercase text-fuchsia-600 mb-6 border-b border-fuchsia-200/50 pb-2">2. Legal & Compliance</h3>
                        <div className="grid grid-cols-2 gap-6">
                            {renderInput("Reg. Number", "registrationNumber")}
                            {renderInput("TAN Number", "tanId", "tan")}
                            {renderInput("PAN ID", "panId", "pan")}
                            {renderInput("GSTIN", "gstId", "gst")}
                        </div>
                    </div>

                    {/* 3. Subscription Management */}
                    <div className="bg-white p-8 rounded-4xl border border-neutral-200 shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                                <h3 className="font-black uppercase text-sky-700 mb-2 border-b pb-2">3. Subscription Management</h3>
                                <p className="text-xs text-neutral-500">Manage plan, renewal, invoices and subscription status from your admin panel.</p>
                            </div>
                            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-black ${formData.autoRenew ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                Auto-renew {formData.autoRenew ? 'ON' : 'OFF'}
                            </span>
                        </div>
                        
                        {!localStorage.getItem('superAdminAuthToken') && (!formData.hasPaidTier || formData.selectedPlanName === 'None') && (
                            <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold flex items-center gap-2">
                                <span className="text-xl">⚠</span> No plan exists. Please choose a subscription plan below.
                            </div>
                        )}
                        {!localStorage.getItem('superAdminAuthToken') && (formData.hasPaidTier && formData.selectedPlanName !== 'None' && subscriptionDaysLeft === 0) && (
                            <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm font-bold flex items-center gap-2">
                                <span className="text-xl">⚠</span> Your plan expired! Please renew it to continue using the services.
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                            <div className="rounded-3xl bg-neutral-50 p-5 border border-neutral-200 shadow-xl shadow-slate-200/30">
                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Current Plan</p>
                                <p className="text-xl font-black text-black mt-3">{formData.selectedPlanName || 'None'}</p>
                                <p className="text-sm text-neutral-500 mt-1">₹{formData.planPrice}</p>
                            </div>
                            <div className="rounded-3xl bg-neutral-50 p-5 border border-neutral-200 shadow-xl shadow-slate-200/30 transition-all duration-300 -translate-y-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Expiry Date</p>
                                <p className="text-xl font-black text-black mt-3">{subscriptionExpiryDate ? subscriptionExpiryDate.toLocaleDateString() : 'Not set'}</p>
                                {subscriptionDaysLeft !== null && (
                                    <p className={`text-xs font-bold mt-2 ${subscriptionDaysLeft <= 7 ? 'text-rose-400' : 'text-amber-300'}`}>
                                        {subscriptionDaysLeft > 0 ? `${subscriptionDaysLeft} day(s) remaining` : 'Expired'}
                                    </p>
                                )}
                            </div>
                            <div className="rounded-3xl bg-neutral-50 p-5 border border-neutral-200 shadow-xl shadow-slate-200/30 space-y-3">
                                <button type="button" onClick={handleToggleAutoRenew} disabled={subscriptionLoading} className="w-full bg-linear-to-r from-rose-500 to-violet-600 text-slate-950 py-3 rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-500/20 transition-transform duration-300 -translate-y-1">
                                    {formData.autoRenew ? 'Disable Auto-Renew' : 'Enable Auto-Renew'}
                                </button>
                                <button type="button" onClick={handleCancelSubscription} disabled={subscriptionLoading} className="w-full bg-linear-to-r from-red-500 to-rose-600 text-white py-3 rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-red-500/20 transition-transform duration-300 -translate-y-1">
                                    Cancel Subscription
                                </button>
                                {subscriptionMessage && <p className="text-xs text-neutral-600">{subscriptionMessage}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-1 gap-6 mt-8">
                            <div className="rounded-3xl border border-neutral-200 p-5 bg-neutral-50 shadow-xl shadow-slate-200/30">
                                <p className="text-[10px] font-black uppercase text-neutral-400 tracking-widest">Plan Actions</p>
                                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    {availablePlans.map((p) => (
                                        <button
                                            key={p._id}
                                            type="button"
                                            onClick={() => handlePlanChange(p.name, p.priceMonthly)}
                                            className="rounded-3xl bg-slate-200 border border-neutral-200 text-black py-3 text-xs font-black uppercase tracking-widest transition-all duration-300 hover:bg-slate-300"
                                        >
                                            Upgrade to {p.name} (₹{p.priceMonthly.toLocaleString('en-IN')})
                                        </button>
                                    ))}
                                    {availablePlans.length === 0 && (
                                        <p className="text-xs text-neutral-500 font-bold italic">Loading plans...</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 rounded-[1.8rem] border border-neutral-200 bg-neutral-50 p-5 shadow-xl shadow-slate-200/30">
                            <div className="flex items-center justify-between mb-4">
                                <p className="text-[10px] font-black uppercase text-neutral-500 tracking-widest">Payment History</p>
                                <span className="text-xs text-neutral-500">Download invoices below</span>
                            </div>
                            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                                {paymentHistory.map((invoice) => (
                                    <div key={invoice.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-3xl border border-neutral-200 bg-neutral-50 p-4 shadow-lg shadow-slate-200/20 transition-all duration-300 -translate-y-0.5">
                                        <div>
                                            <p className="text-sm font-black text-black">{invoice.plan}</p>
                                            <p className="text-xs text-neutral-500">{invoice.date} · {invoice.id}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-black text-black">₹{Number(invoice.amount).toLocaleString('en-IN')}</span>
                                            <button type="button" onClick={() => downloadInvoice(invoice)} className="text-xs uppercase tracking-widest text-black bg-slate-200 px-3 py-2 rounded-xl transition-colors duration-300">Download</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 4. System & Localization */}
                    <div className="bg-white p-8 rounded-4xl border border-neutral-200 shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1">
                        <h3 className="font-black uppercase text-emerald-300 mb-6 border-b border-emerald-400/20 pb-2">4. Localization & System</h3>
                        <div className="grid grid-cols-4 gap-6">
                            {renderSelect("Financial Year", "financialYear", [
                                { value: 'Apr-Mar', label: 'Apr - Mar' },
                                { value: 'Jan-Dec', label: 'Jan - Dec' },
                                { value: 'Jul-Jun', label: 'Jul - Jun' }
                            ])}
                            {renderSelect("Working Days", "workingDays", [
                                { value: 'Mon-Fri', label: 'Mon - Fri' },
                                { value: 'Mon-Sat', label: 'Mon - Sat' },
                                { value: 'Tue-Sat', label: 'Tue - Sat' }
                            ])}
                            {renderSelect("Working Hours", "workingHours", [
                                { value: '9 AM - 6 PM', label: '9 AM - 6 PM' },
                                { value: '10 AM - 7 PM', label: '10 AM - 7 PM' },
                                { value: 'Flexible', label: 'Flexible' }
                            ])}
                            {renderSelect("Time Zone", "timeZone", [
                                { value: 'IST', label: 'IST' },
                                { value: 'GMT', label: 'GMT' },
                                { value: 'EST', label: 'EST' },
                                { value: 'PST', label: 'PST' }
                            ])}
                            {renderSelect("Currency", "currency", [
                                { value: 'INR', label: 'INR' },
                                { value: 'USD', label: 'USD' },
                                { value: 'EUR', label: 'EUR' }
                            ])}
                            {renderSelect("Date Format", "dateFormat", [
                                { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                                { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                                { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
                            ])}
                            {renderSelect("Language", "language", [
                                { value: 'English', label: 'English' },
                                { value: 'Hindi', label: 'Hindi' },
                                { value: 'Spanish', label: 'Spanish' }
                            ])}
                        </div>
                    </div>

                    {/* 5. System Integrations (SMTP) */}
                    <div className="bg-white p-8 rounded-4xl border border-neutral-200 shadow-2xl shadow-slate-200/40 transition-all duration-500 -translate-y-1">
                        <h3 className="font-black uppercase text-amber-500 mb-6 border-b border-amber-200/50 pb-2">5. System Integrations (SMTP)</h3>
                        <p className="text-xs text-neutral-500 mb-6">Configure mail server credentials for automated system emails and reports.</p>
                        <div className="grid grid-cols-2 gap-6">
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">SMTP Host</label>
                                <input
                                    value={formData.smtpSettings?.host ?? ''}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? 'Not set' : 'e.g., smtp.gmail.com'}
                                    onChange={e => setFormData({ ...formData, smtpSettings: { ...formData.smtpSettings, host: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">SMTP Port</label>
                                <input
                                    type="number"
                                    value={formData.smtpSettings?.port ?? 587}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? '587' : 'e.g., 587 or 465'}
                                    onChange={e => setFormData({ ...formData, smtpSettings: { ...formData.smtpSettings, port: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                            <div className="relative">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">SMTP Username</label>
                                <input
                                    value={formData.smtpSettings?.user ?? ''}
                                    disabled={!isEditing}
                                    placeholder={!isEditing ? 'Not set' : 'Email Address'}
                                    onChange={e => setFormData({ ...formData, smtpSettings: { ...formData.smtpSettings, user: e.target.value } })}
                                    className="w-full px-5 py-3 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                />
                            </div>
                             <div className="relative">
                                 <label className="block text-[10px] font-black text-neutral-400 uppercase mb-2">SMTP Password / App Password</label>
                                 <div className="relative">
                                     <input
                                         type={showSmtpPassword ? "text" : "password"}
                                         value={formData.smtpSettings?.pass ?? ''}
                                         disabled={!isEditing}
                                         placeholder={!isEditing ? 'Not set' : 'Password'}
                                         onChange={e => setFormData({ ...formData, smtpSettings: { ...formData.smtpSettings, pass: e.target.value } })}
                                         className="w-full px-5 py-3 pr-10 text-sm rounded-3xl border border-neutral-300 bg-white text-black font-semibold placeholder:text-neutral-400 disabled:bg-neutral-50 disabled:text-neutral-500"
                                     />
                                     <button
                                         type="button"
                                         onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                                         className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                         disabled={!isEditing}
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

                    {isEditing && (
                        <button type="submit" className="w-full bg-linear-to-r from-rose-500 to-rose-600 text-slate-950 py-4 rounded-3xl font-black uppercase tracking-widest shadow-2xl shadow-rose-500/40 transition-transform duration-300 -translate-y-1">
                            Commit Settings to Database
                        </button>
                    )}
                </form>
            </main>

            {isCheckoutOpen && checkoutPlan && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-4xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-linear-to-r from-rose-400 to-rose-500"></div>
                        
                        <button onClick={() => setIsCheckoutOpen(false)} className="absolute top-6 right-6 text-neutral-400 hover:text-neutral-600 font-bold">
                            ✕
                        </button>
                        
                        <h2 className="text-2xl font-black text-black mb-2">Checkout</h2>
                        <p className="text-sm font-bold text-neutral-500 mb-8">{checkoutPlan.name} Plan</p>
                        
                        <div className="space-y-4 mb-8">
                            <div className="flex justify-between items-center text-sm font-bold text-neutral-600">
                                <span>Plan Amount</span>
                                <span>₹{Number(checkoutPlan.price).toLocaleString('en-IN')}</span>
                            </div>
                            
                            <div className="pt-4 border-t border-neutral-100">
                                <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Have a Coupon?</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={couponCode} 
                                        onChange={e => setCouponCode(e.target.value)} 
                                        placeholder="Enter code" 
                                        className="flex-1 px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm font-bold focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20 outline-none"
                                    />
                                    <button 
                                        onClick={applyCoupon}
                                        className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors"
                                    >
                                        Apply
                                    </button>
                                </div>
                                {couponResult && (
                                    <p className={`mt-2 text-xs font-bold ${validatedCoupon ? 'text-emerald-500' : 'text-rose-500'}`}>
                                        {couponResult}
                                    </p>
                                )}
                            </div>
                            
                            {validatedCoupon && (
                                <div className="flex justify-between items-center text-sm font-bold text-emerald-500 pt-4 border-t border-neutral-100">
                                    <span>Discount ({validatedCoupon})</span>
                                    <span>- ₹{couponDiscount.toLocaleString('en-IN')}</span>
                                </div>
                            )}
                            
                            <div className="flex justify-between items-center text-xl font-black text-black pt-4 border-t border-neutral-200">
                                <span>Total Payable</span>
                                <span>₹{Math.max(0, Number(checkoutPlan.price.replace(/,/g, '')) - couponDiscount).toLocaleString('en-IN')}</span>
                            </div>
                        </div>
                        
                        <button 
                            onClick={processCheckout}
                            className="w-full bg-linear-to-r from-rose-500 to-rose-600 text-slate-950 py-4 rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-rose-500/20 hover:scale-[1.02] transition-transform"
                        >
                            Pay using UPI App
                        </button>
                    </div>
                </div>
            )}

            {isPaymentSlipOpen && checkoutPlan && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-4xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
                        <button onClick={() => setIsPaymentSlipOpen(false)} className="absolute top-6 right-6 text-neutral-400 hover:text-neutral-600 font-bold">✕</button>
                        <h2 className="text-2xl font-black text-black mb-2">Complete Payment</h2>
                        <p className="text-sm font-bold text-neutral-500 mb-6">Scan QR code and upload payment slip to activate {checkoutPlan.name}.</p>
                        
                        <div className="flex justify-center mb-6">
                            <div className="w-48 h-48 bg-neutral-50 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 gap-2">
                                <svg className="w-12 h-12 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
                                <span className="text-neutral-400 font-bold text-xs">Scan to Pay</span>
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Upload Payment Slip</label>
                            <input 
                                type="file" 
                                accept="image/*,.pdf"
                                onChange={(e) => setPaymentSlipFile(e.target.files[0])}
                                className="w-full px-4 py-3 rounded-2xl bg-neutral-50 border border-neutral-200 text-sm font-bold focus:border-rose-400 focus:outline-none"
                            />
                        </div>

                        <button 
                            onClick={confirmPaymentAndUpgrade}
                            disabled={!paymentSlipFile || subscriptionLoading}
                            className="w-full bg-linear-to-r from-emerald-500 to-teal-600 text-white py-4 rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl disabled:opacity-50 transition-transform"
                        >
                            {subscriptionLoading ? 'Processing...' : 'Submit Payment'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}