import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from './components/AdminSidebar.jsx';

export default function UpgradePlan() {
    const navigate = useNavigate();
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [couponCode, setCouponCode] = useState('');
    const [couponDiscount, setCouponDiscount] = useState(0);
    const [validatedCoupon, setValidatedCoupon] = useState(null);
    const [couponResult, setCouponResult] = useState('');
    const [percentOff, setPercentOff] = useState(0);
    const [isCheckingCoupon, setIsCheckingCoupon] = useState(false);
    const [businessPlans, setBusinessPlans] = useState([]);
    const [loadingPlans, setLoadingPlans] = useState(true);
    const [hasUsedTrial, setHasUsedTrial] = useState(false);

    useEffect(() => {
        const fetchPlansAndProfile = async () => {
            try {
                // Fetch plans
                const res = await fetch('/api/superadmin/plans');
                const data = await res.json();
                if (res.ok && data.plans) {
                    const activePlans = data.plans.filter(p => p.status !== 'Inactive');
                    const mappedPlans = activePlans.map(plan => {
                        let btnText = "Upgrade Team";
                        let btnBg = "bg-white hover:bg-slate-100 text-slate-900 border border-slate-200";
                        let accent = "border-slate-800";
                        
                        if (plan.isPopular || plan.name === 'Business') {
                            btnText = "Upgrade Growth";
                            btnBg = "bg-rose-600 hover:bg-rose-700 text-white";
                            accent = "border-fuchsia-700/60 shadow-lg shadow-fuchsia-900/5";
                        } else if (plan.isRecommended || plan.name === 'Enterprise') {
                            btnText = "Upgrade Corporate";
                            btnBg = "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white";
                            accent = "border-amber-600/40";
                        } else if (plan.name === 'Free Trial') {
                            btnText = "Try Free";
                            btnBg = "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700";
                            accent = "border-slate-800";
                        }

                        return {
                            id: plan._id,
                            name: plan.name,
                            price: plan.priceMonthly.toLocaleString('en-IN'),
                            priceRaw: plan.priceMonthly,
                            desc: `${plan.maxEmployees >= 99999 ? 'Unlimited' : 'Up to ' + plan.maxEmployees} Employees, ${plan.maxHrUsers} HR Admins, ${plan.storageLimitGB}GB Storage`,
                            btnText: btnText,
                            popular: plan.isPopular,
                            accent: accent,
                            btnBg: btnBg,
                            maxEmployees: plan.maxEmployees,
                            durationMonths: 1
                        };
                    });
                    setBusinessPlans(mappedPlans);
                }

                // Fetch profile
                const token = localStorage.getItem('authToken');
                if (token) {
                    const profileRes = await fetch('/api/auth/admin-profile', {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const profileData = await profileRes.json();
                    if (profileRes.ok && profileData) {
                        setHasUsedTrial(!!profileData.hasUsedTrial);
                    }
                }
            } catch (err) {
                console.error("Failed to load subscription data dynamically:", err);
            } finally {
                setLoadingPlans(false);
            }
        };
        fetchPlansAndProfile();
    }, []);

    const applyCoupon = async () => {
        const code = couponCode.trim().toUpperCase();
        if (!code) {
            setCouponResult('Enter a valid coupon code.');
            return;
        }
        setIsCheckingCoupon(true);
        try {
            const token = localStorage.getItem('authToken');
            const headers = { 'Content-Type': 'application/json' };
            if (token) headers['Authorization'] = `Bearer ${token}`;
            
            const res = await fetch('/api/auth/validate-coupon', {
                method: 'POST',
                headers,
                body: JSON.stringify({ code })
            });
            const data = await res.json();
            
            if (res.ok) {
                setValidatedCoupon(code);
                const originalPriceVal = selectedPlan.priceRaw;
                let discountAmount = 0;
                if (data.discountType === 'percentage') {
                    discountAmount = Math.round(originalPriceVal * data.discountValue / 100);
                    setPercentOff(data.discountValue);
                } else {
                    discountAmount = data.discountValue;
                    setPercentOff(0);
                }
                
                if (discountAmount > originalPriceVal) discountAmount = originalPriceVal;
                setCouponDiscount(discountAmount);
                setCouponResult(`Coupon applied successfully!`);
            } else {
                setValidatedCoupon(null);
                setCouponDiscount(0);
                setPercentOff(0);
                setCouponResult(data.message || 'Coupon code not recognized.');
            }
        } catch (err) {
            setCouponResult('Error validating coupon.');
        } finally {
            setIsCheckingCoupon(false);
        }
    };

    const handleProcessCheckout = async (plan, appliedCouponCode = null, appliedDiscountAmount = 0) => {
        if (!plan) {
            alert("⚠️  Please choose a valid plan before proceeding.");
            return;
        }

        const token = localStorage.getItem('authToken');
        const originalPrice = plan.priceRaw;
        const pricePaid = Math.max(0, originalPrice - appliedDiscountAmount);
        
        // --- LOGGED IN ADMIN UPGRADE FLOW ---
        if (token) {
            try {
                const durationMonths = plan.durationMonths || 1;
                const res = await fetch('/api/subscriptions/upgrade', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        planName: plan.name,
                        maxEmployees: plan.maxEmployees,
                        pricePaid,
                        originalPrice,
                        couponCode: appliedCouponCode,
                        billingCycle: 'Monthly',
                        durationMonths
                    })
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.message || "Failed to upgrade subscription.");

                // Wait a moment for backend to fully process
                await new Promise(resolve => setTimeout(resolve, 500));
                
                sessionStorage.removeItem('adminProfileData');
                
                // Dispatch event to notify sidebar to refresh subscription data
                window.dispatchEvent(new Event('subscriptionUpdated'));

                alert(`🎉 Success! Your subscription has been upgraded to ${plan.name}.`);
                navigate('/admin/Dashboard');
            } catch (err) {
                alert(`❌ Upgrade Failure: ${err.message}`);
                console.error(err);
            }
            return;
        }

        // --- NEW SIGNUP CHECKOUT FLOW ---
        const rawCachedData = localStorage.getItem('pendingAdminData');

        if (!rawCachedData) {
            alert("⚠️  Registration session expired. Please return to the Signup page and fill out the form again.");
            navigate('/admin/signup');
            return;
        }

        const pendingPayload = JSON.parse(rawCachedData);

        if (!pendingPayload.companyName || !pendingPayload.email) {
            alert("⚠️  Signup details are incomplete. Please finish registration first.");
            navigate('/admin/signup');
            return;
        }

        const payloadWithPlan = {
            ...pendingPayload,
            selectedPlanName: plan.name,
            planPrice: String(pricePaid),
            originalPrice: String(originalPrice),
            couponCode: appliedCouponCode,
            durationMonths: plan.durationMonths || 1,
            autoRenew: false,
            hasPaidTier: true
        };

        try {
            const res = await fetch('/api/auth/register-admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payloadWithPlan)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to finalize corporate registration.");

            alert(`🎉 Success! Account created for ${payloadWithPlan.companyName}.\nPlan: ${plan.name} (₹${pricePaid})`);

            localStorage.removeItem('pendingAdminData');
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userPositionLevel');
            localStorage.setItem('hasPaidTier', 'true');
            navigate('/');

        } catch (err) {
            alert(`❌ Registration Failure: ${err.message}`);
            console.error(err);
        }
    };

    const isLoggedIn = !!localStorage.getItem('authToken');

    const content = (
        <div className="w-full max-w-5xl space-y-8 animate-fadeIn pb-12">
            <div className="text-center space-y-2">
                <h1 className="text-3xl md:text-4xl font-black tracking-tight text-slate-900">Select Business Plan</h1>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Enterprise infrastructure tiers scaled for operational management</p>
            </div>

            {loadingPlans ? (
                <div className="text-center py-12">
                    <p className="text-sm font-bold uppercase tracking-widest text-rose-500 animate-pulse">Loading Plans from Database...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                    {businessPlans.map((plan, idx) => {
                        const isTrialConsumed = plan.name === 'Free Trial' && hasUsedTrial;
                        const isPlanSelected = selectedPlan?.name === plan.name;
                        return (
                            <div
                                key={idx}
                                className={`bg-white rounded-3xl p-6 md:p-8 border flex flex-col justify-between space-y-8 transition-all shadow-sm ${
                                    isTrialConsumed ? 'border-slate-200 opacity-60' : isPlanSelected ? 'border-rose-500 shadow-xl shadow-rose-100 hover:scale-[1.01]' : 'border-slate-200 hover:border-slate-300 hover:scale-[1.01]'
                                }`}
                            >
                                <div className="space-y-4">
                                    <div className="flex justify-between items-start">
                                        <h2 className="text-xl font-black tracking-tight text-slate-900">{plan.name}</h2>
                                        {isTrialConsumed ? (
                                            <span className="text-[9px] font-black tracking-widest bg-rose-50 text-rose-500 border border-rose-200 px-2.5 py-1 rounded-full uppercase">
                                                Trial Consumed
                                            </span>
                                        ) : plan.popular ? (
                                            <span className="text-[9px] font-black tracking-widest bg-fuchsia-50 text-fuchsia-600 border border-fuchsia-200 px-2.5 py-1 rounded-full uppercase">
                                                Popular
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex items-baseline font-mono">
                                            <span className="text-xl font-bold text-slate-500">₹</span>
                                            <span className="text-4xl font-black text-slate-900 tracking-tight pl-0.5">{plan.price}</span>
                                        </div>
                                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wide">
                                            INR / Billing Cycle (inclusive of GST)
                                        </span>
                                    </div>

                                    <p className="text-sm font-medium text-slate-500 leading-relaxed normal-case pt-2">
                                        {plan.desc}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={isTrialConsumed}
                                    onClick={() => {
                                        setSelectedPlan(plan);
                                        setCouponCode('');
                                        setValidatedCoupon(null);
                                        setCouponDiscount(0);
                                        setPercentOff(0);
                                        setCouponResult('');
                                    }}
                                    className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${
                                        isTrialConsumed
                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                                            : isPlanSelected
                                            ? 'bg-rose-600 text-white ring-2 ring-rose-400'
                                            : plan.btnBg
                                    }`}
                                >
                                    {isTrialConsumed ? 'Already Used' : isPlanSelected ? 'Selected' : plan.btnText}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {selectedPlan && (
                <div className="bg-white border border-rose-200 rounded-3xl p-6 md:p-8 space-y-6 mt-8 max-w-2xl mx-auto shadow-xl shadow-rose-100/50 animate-fadeIn">
                    <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-lg font-black text-slate-900">Checkout Billing Details</h3>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-wide mt-1">Tier: {selectedPlan.name}</p>
                        </div>
                        <button 
                            type="button"
                            onClick={() => {
                                setSelectedPlan(null);
                                setCouponCode('');
                                setValidatedCoupon(null);
                                setCouponDiscount(0);
                                setPercentOff(0);
                                setCouponResult('');
                            }}
                            className="text-slate-400 hover:text-slate-700 text-[10px] font-black uppercase tracking-widest transition-colors border border-slate-200 px-3 py-1.5 rounded-lg"
                        >
                            Cancel
                        </button>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Have a Coupon?</label>
                            <div className="flex gap-2">
                                <input 
                                    type="text" 
                                    value={couponCode} 
                                    onChange={e => setCouponCode(e.target.value)} 
                                    placeholder="Enter coupon code" 
                                    className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold focus:border-rose-400 outline-none text-slate-800 placeholder-slate-400"
                                />
                                <button 
                                    type="button"
                                    onClick={applyCoupon}
                                    disabled={isCheckingCoupon}
                                    className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
                                >
                                    {isCheckingCoupon ? 'Checking...' : 'Apply'}
                                </button>
                            </div>
                            {couponResult && (
                                <p className={`mt-2 text-xs font-bold ${validatedCoupon ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {couponResult}
                                </p>
                            )}
                        </div>

                        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
                            <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
                                <span>Original Plan Cost</span>
                                <span className={validatedCoupon ? "line-through text-zinc-600" : ""}>
                                    ₹{Number(selectedPlan.price.replace(/,/g, '')).toLocaleString('en-IN')}.00
                                </span>
                            </div>

                            {validatedCoupon && (
                                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-600 pt-2 border-t border-slate-200">
                                    <span>Discount Applied</span>
                                    <span>
                                        - ₹{couponDiscount.toLocaleString('en-IN')}.00
                                    </span>
                                </div>
                            )}

                            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                                <div className="space-y-1">
                                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Payable</span>
                                    <div className="flex items-center gap-2.5">
                                        {validatedCoupon && percentOff > 0 && (
                                            <span className="text-xl md:text-2xl font-black text-rose-500">-{percentOff}%</span>
                                        )}
                                        <span className="text-2xl md:text-3xl font-black text-slate-900">
                                            ₹{Math.max(0, Number(selectedPlan.price.replace(/,/g, '')) - couponDiscount).toLocaleString('en-IN')}.00
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {validatedCoupon && (
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider text-right line-through">
                                    M.R.P.: ₹{Number(selectedPlan.price.replace(/,/g, '')).toLocaleString('en-IN')}.00
                                </p>
                            )}
                        </div>
                    </div>

                    <button 
                        type="button"
                        onClick={() => handleProcessCheckout(selectedPlan, validatedCoupon, couponDiscount)}
                        className="w-full py-4 bg-linear-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-zinc-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-emerald-950/20"
                    >
                        Confirm & Proceed to Pay
                    </button>
                </div>
            )}
        </div>
    );

    if (isLoggedIn) {
        return (
            <div className="min-h-screen flex bg-slate-50 font-sans text-slate-900 select-none">
                <AdminSidebar activeModule="subscriptions" />
                <main className="flex-1 p-4 md:p-8 overflow-y-auto md:ml-64 relative flex items-center justify-center">
                    {content}
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 md:p-8 font-sans text-slate-900 select-none">
            <button
                type="button"
                onClick={() => navigate('/admin/signup')}
                className="absolute top-6 right-6 w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-800 hover:border-slate-300 transition-all text-sm font-bold bg-white"
            >
                ✕
            </button>
            {content}
        </div>
    );
}