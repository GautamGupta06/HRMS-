import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SignupPlanSelect() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPaymentSlipOpen, setIsPaymentSlipOpen] = useState(false);
  const [paymentSlipFile, setPaymentSlipFile] = useState(null);

  // Coupon state hooks
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [validatedCoupon, setValidatedCoupon] = useState(null);
  const [couponResult, setCouponResult] = useState('');
  const [percentOff, setPercentOff] = useState(0);
  const [isCheckingCoupon, setIsCheckingCoupon] = useState(false);

  const pendingData = (() => {
    try {
      return JSON.parse(localStorage.getItem('pendingAdminData') || 'null');
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await fetch('/api/superadmin/plans');
        const data = await res.json();
        if (res.ok && data.plans) {
          const activePlans = data.plans.filter(p => p.status !== 'Inactive');
          const mappedPlans = activePlans.map(plan => {
            const enabledModules = [];
            if (plan.modules?.attendance) enabledModules.push('Attendance & Leave management');
            if (plan.modules?.payroll) enabledModules.push('Payroll & appraisal processing');
            if (plan.modules?.performance) enabledModules.push('Performance management');
            if (plan.modules?.recruitment) enabledModules.push('Recruitment & ATS portal');
            if (plan.modules?.training) enabledModules.push('Training & L&D modules');
            if (plan.modules?.asset) enabledModules.push('Asset & damage tracking');
            if (plan.modules?.expense) enabledModules.push('Expense reimbursement channel');
            if (plan.modules?.documents) enabledModules.push('HR Documents storage');
            if (plan.modules?.chat) enabledModules.push('Real-time team messaging');

            const features = [
              `${plan.maxEmployees >= 99999 ? 'Unlimited' : 'Up to ' + plan.maxEmployees} Employees`,
              `${plan.maxHrUsers} HR Admin seats`,
              `${plan.maxDepartments} Departments maximum`,
              `${plan.storageLimitGB} GB storage capacity`,
              ...enabledModules
            ];

            let badgeText = null;
            if (plan.isPopular) badgeText = 'Most Popular';
            else if (plan.isRecommended) badgeText = 'Recommended';
            else if (plan.name === 'Enterprise') badgeText = 'Best Value';

            let cardColor = 'from-slate-700/30 to-slate-800/30';
            let cardBorder = 'border-slate-700/50';
            let cardGlow = '';
            let btnClass = 'bg-white text-slate-900 hover:bg-slate-100';

            if (plan.isPopular || plan.name === 'Business') {
              cardColor = 'from-rose-900/40 to-red-900/40';
              cardBorder = 'border-rose-500/50';
              cardGlow = 'shadow-2xl shadow-rose-900/30';
              btnClass = 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white';
            } else if (plan.isRecommended || plan.name === 'Enterprise') {
              cardColor = 'from-amber-900/30 to-orange-900/30';
              cardBorder = 'border-amber-600/40';
              btnClass = 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white';
            }

            return {
              id: plan._id,
              name: plan.name,
              label: plan.name,
              price: plan.priceMonthly,
              priceDisplay: plan.priceMonthly.toLocaleString('en-IN'),
              duration: '1 Month',
              maxEmployees: plan.maxEmployees,
              badge: badgeText,
              color: cardColor,
              border: cardBorder,
              glow: cardGlow,
              btnClass: btnClass,
              features: features
            };
          });
          setPlans(mappedPlans);
          const initialSelected = mappedPlans.find(p => p.badge === 'Most Popular') || mappedPlans.find(p => p.badge === 'Recommended') || mappedPlans[0];
          if (initialSelected) {
            setSelected(initialSelected.id);
          }
        }
      } catch (err) {
        console.error("Failed to load subscription plans dynamically:", err);
      }
    };
    fetchPlans();
  }, []);

  const handleSelect = (planId) => setSelected(planId);

  const handleConfirm = () => {
    const plan = plans.find((p) => p.id === selected);
    if (!plan) return;

    if (!pendingData || !pendingData.companyName || !pendingData.email) {
      alert('Registration session expired. Please sign up again.');
      navigate('/admin/signup');
      return;
    }

    setIsPaymentSlipOpen(true);
  };

  const handleClosePaymentSlip = () => {
    setIsPaymentSlipOpen(false);
    setCouponCode('');
    setValidatedCoupon(null);
    setCouponDiscount(0);
    setPercentOff(0);
    setCouponResult('');
    setPaymentSlipFile(null);
  };

  const applyCoupon = async () => {
    const plan = plans.find((p) => p.id === selected);
    if (!plan) return;

    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponResult('Enter a valid coupon code.');
      return;
    }
    setIsCheckingCoupon(true);
    try {
      const res = await fetch('/api/auth/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      
      if (res.ok) {
        setValidatedCoupon(code);
        let discountAmount = 0;
        if (data.discountType === 'percentage') {
          discountAmount = Math.round(plan.price * data.discountValue / 100);
          setPercentOff(data.discountValue);
        } else {
          discountAmount = data.discountValue;
          setPercentOff(0);
        }
        
        if (discountAmount > plan.price) discountAmount = plan.price;
        setCouponDiscount(discountAmount);
        setCouponResult('Coupon applied successfully!');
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

  const processSignup = async () => {
    const plan = plans.find((p) => p.id === selected);
    if (!plan) return;

    setLoading(true);
    const expiryMonths = 1;
    const finalPrice = Math.max(0, plan.price - couponDiscount);

    const payload = {
      ...pendingData,
      selectedPlanName: plan.name,
      planPrice: String(finalPrice),
      originalPrice: String(plan.price),
      couponCode: validatedCoupon,
      durationMonths: expiryMonths,
      autoRenew: false,
      hasPaidTier: true,
    };

    try {
      const newCompany = {
          _id: `comp_${Date.now()}`,
          companyName: payload.companyName,
          adminEmail: payload.email,
          companyType: payload.companyType,
          industryType: payload.industryType,
          companySize: payload.companySizeRange,
          gstNumber: payload.gstId,
          panNumber: payload.panId,
          subscriptionPlan: plan.name,
          status: 'Pending Approval',
          logo: payload.logo || ''
      };
      const existing = JSON.parse(localStorage.getItem('registered_companies') || '[]');
      existing.unshift(newCompany);
      localStorage.setItem('registered_companies', JSON.stringify(existing));

      try {
        await fetch('/api/auth/register-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (e) { /* ignore backend failure for now */ }

      localStorage.removeItem('pendingAdminData');
      localStorage.removeItem('authToken');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userPositionLevel');

      alert(`🎉 Account created!\nPlan: ${plan.label} — ₹${finalPrice.toLocaleString('en-IN')}`);
      alert(`🎉 Account created!\nPlan: ${plan.label} — ₹${plan.priceDisplay}\n\nYour account is Pending Approval from the Super Admin.`);
      navigate('/');
    } catch (err) {
      alert(`❌ ${err.message}`);
    } finally {
      setLoading(false);
      handleClosePaymentSlip();
    }
  };

  const selectedPlan = plans.find((p) => p.id === selected);

  return (
    <div className="signup-plan-root">
      {/* Background blobs */}
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      <div className="signup-plan-container">
        {/* Back button */}
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate('/admin/signup')}
        >
          ← Back
        </button>

        {/* Header */}
        <div className="plan-header">
          <div className="plan-step-chip">Step 2 of 2 — Choose Your Plan</div>
          <h1 className="plan-title">
            Select a <span className="plan-title-accent">Subscription Plan</span>
          </h1>
          <p className="plan-subtitle">
            All plans include GST. You can upgrade or cancel anytime from your admin dashboard.
          </p>
        </div>

        {/* Plan cards */}
        <div className="plan-cards-grid">
          {plans.map((plan) => {
            const isSelected = selected === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                className={`plan-card${isSelected ? ' plan-card--selected' : ''} plan-card--${plan.id}`}
                onClick={() => handleSelect(plan.id)}
              >
                {plan.badge && (
                  <div className={`plan-badge plan-badge--${plan.id}`}>{plan.badge}</div>
                )}

                {isSelected && (
                  <div className="plan-selected-check">
                    <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Selected
                  </div>
                )}

                <div className="plan-card-top">
                  <div className="plan-name">{plan.label}</div>
                  <div className="plan-price-block">
                    <span className="plan-currency">₹</span>
                    <span className="plan-amount">{plan.priceDisplay}</span>
                  </div>
                  <div className="plan-price-note">INR · inclusive of GST · {plan.duration}</div>
                  <div className="plan-employee-cap">
                    {plan.maxEmployees >= 99999 ? 'Unlimited' : `Up to ${plan.maxEmployees.toLocaleString()}`} employees
                  </div>
                </div>

                <ul className="plan-features">
                  {plan.features.map((f) => (
                    <li key={f} className="plan-feature-item">
                      <span className="plan-feature-check">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="plan-cta-bar">
          <div className="plan-cta-summary">
            {selectedPlan && (
              <>
                <span className="plan-cta-label">Selected:</span>
                <span className="plan-cta-plan">{selectedPlan.label}</span>
                <span className="plan-cta-price">₹{selectedPlan.priceDisplay}</span>
              </>
            )}
          </div>
          <button
            type="button"
            className={`plan-confirm-btn${loading ? ' plan-confirm-btn--loading' : ''}`}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? (
              <span className="plan-spinner" />
            ) : (
              `Confirm & Create Account →`
            )}
          </button>
        </div>

        <p className="plan-terms">
          By confirming, you agree to our{' '}
          <a href="#terms" className="plan-link">Terms of Service</a> and{' '}
          <a href="#privacy" className="plan-link">Privacy Policy</a>.
          You can cancel anytime.
        </p>
      </div>

      {isPaymentSlipOpen && selectedPlan && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div className="bg-white rounded-4xl p-8 max-w-md w-full shadow-2xl relative overflow-y-auto max-h-[90vh]" style={{ backgroundColor: 'white', borderRadius: '2rem', padding: '2rem', maxWidth: '28rem', width: '100%', position: 'relative' }}>
                <button onClick={handleClosePaymentSlip} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', color: '#94a3b8', fontWeight: 'bold', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.25rem' }}>✕</button>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e293b', marginBottom: '0.5rem', marginTop: 0 }}>Complete Payment</h2>
                <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#64748b', marginBottom: '1.25rem' }}>Scan QR code and upload payment slip to activate {selectedPlan.label}.</p>
                
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
                    <div style={{ width: '10rem', height: '10rem', backgroundColor: '#f1f5f9', borderRadius: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed #cbd5e1', gap: '0.5rem' }}>
                        <svg style={{ width: '2.5rem', height: '2.5rem', color: '#94a3b8' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
                        <span style={{ color: '#94a3b8', fontWeight: 'bold', fontSize: '0.75rem' }}>Scan to Pay</span>
                    </div>
                </div>

                {/* Coupon Code Section */}
                <div style={{ marginBottom: '1.25rem', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.625rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>Have a Coupon?</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input 
                            type="text" 
                            value={couponCode} 
                            onChange={e => setCouponCode(e.target.value)} 
                            placeholder="Enter coupon code" 
                            style={{ flex: 1, padding: '0.625rem 0.875rem', borderRadius: '0.75rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.8125rem', fontWeight: 'bold', boxSizing: 'border-box', color: '#1e293b' }}
                        />
                        <button 
                            type="button"
                            onClick={applyCoupon}
                            disabled={isCheckingCoupon}
                            style={{ padding: '0.625rem 1rem', backgroundColor: '#e11d48', color: 'white', borderRadius: '0.75rem', fontSize: '0.75rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', border: 'none', cursor: 'pointer' }}
                        >
                            {isCheckingCoupon ? '...' : 'Apply'}
                        </button>
                    </div>
                    {couponResult && (
                        <p style={{ marginTop: '0.375rem', fontSize: '0.75rem', fontWeight: 'bold', color: validatedCoupon ? '#10b981' : '#f43f5e', margin: '0.375rem 0 0' }}>
                            {couponResult}
                        </p>
                    )}
                </div>

                {/* Price Summary Breakdown */}
                <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '0.875rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', fontWeight: 'bold', color: '#64748b' }}>
                        <span>Original Plan Cost</span>
                        <span style={validatedCoupon ? { textDecoration: 'line-through', color: '#94a3b8' } : {}}>
                            ₹{selectedPlan.priceDisplay}.00
                        </span>
                    </div>
                    {validatedCoupon && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', fontWeight: 'bold', color: '#10b981', marginTop: '0.375rem' }}>
                            <span>Discount ({validatedCoupon})</span>
                            <span>- ₹{couponDiscount.toLocaleString('en-IN')}.00</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed #e2e8f0' }}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '0.625rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Payable Amount</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.125rem' }}>
                                {validatedCoupon && percentOff > 0 && (
                                    <span style={{ fontSize: '1rem', fontWeight: 900, color: '#f43f5e' }}>-{percentOff}%</span>
                                )}
                                <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1e293b' }}>
                                    ₹{Math.max(0, selectedPlan.price - couponDiscount).toLocaleString('en-IN')}.00
                                </span>
                            </div>
                        </div>
                    </div>
                    {validatedCoupon && (
                        <div style={{ fontSize: '0.625rem', color: '#94a3b8', fontWeight: 'bold', textDecoration: 'line-through', textAlign: 'right', marginTop: '0.25rem' }}>
                            M.R.P.: ₹{selectedPlan.priceDisplay}.00
                        </div>
                    )}
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '0.625rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>Upload Payment Slip</label>
                    <input 
                        type="file" 
                        accept="image/*,.pdf"
                        onChange={(e) => setPaymentSlipFile(e.target.files[0])}
                        style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '1rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.875rem', fontWeight: 'bold', boxSizing: 'border-box', color: '#1e293b' }}
                    />
                </div>

                <button 
                    onClick={processSignup}
                    disabled={!paymentSlipFile || loading}
                    style={{ width: '100%', background: 'linear-gradient(to right, #10b981, #0d9488)', color: 'white', padding: '1rem 0', borderRadius: '1.5rem', fontWeight: 900, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em', border: 'none', cursor: (!paymentSlipFile || loading) ? 'not-allowed' : 'pointer', opacity: (!paymentSlipFile || loading) ? 0.5 : 1 }}
                >
                    {loading ? 'Processing...' : 'Submit Payment'}
                </button>
            </div>
        </div>
      )}

      <style>{`
        .signup-plan-root {
          min-height: 100vh;
          background: #ffffff;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 40px 16px 80px;
          position: relative;
          overflow: hidden;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          color: #111827;
        }

        /* animated blobs */
        .blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.15;
          pointer-events: none;
          animation: blobFloat 12s ease-in-out infinite alternate;
        }
        .blob-1 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, #e11d48, transparent);
          top: -120px; left: -100px;
          animation-delay: 0s;
        }
        .blob-2 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #2563eb, transparent);
          top: 200px; right: -80px;
          animation-delay: 4s;
        }
        .blob-3 {
          width: 350px; height: 350px;
          background: radial-gradient(circle, #d97706, transparent);
          bottom: -80px; left: 40%;
          animation-delay: 8s;
        }
        @keyframes blobFloat {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(30px, -30px) scale(1.08); }
        }

        .signup-plan-container {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1100px;
        }

        .back-btn {
          background: transparent;
          border: 1px solid #e5e7eb;
          color: #6b7280;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.25s;
          margin-bottom: 32px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .back-btn:hover {
          border-color: #d1d5db;
          color: #111827;
          background: #f9fafb;
        }

        .plan-header {
          text-align: center;
          margin-bottom: 48px;
        }
        .plan-step-chip {
          display: inline-block;
          background: #f3f4f6;
          border: 1px solid #e5e7eb;
          color: #4b5563;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 5px 14px;
          border-radius: 999px;
          margin-bottom: 18px;
        }
        .plan-title {
          font-size: clamp(28px, 5vw, 46px);
          font-weight: 900;
          letter-spacing: -0.02em;
          line-height: 1.1;
          margin: 0 0 14px;
          color: #111827;
        }
        .plan-title-accent {
          background: linear-gradient(135deg, #fb7185, #f87171);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .plan-subtitle {
          font-size: 15px;
          color: #6b7280;
          max-width: 480px;
          margin: 0 auto;
          line-height: 1.6;
        }

        /* Plan cards grid */
        .plan-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 20px;
          margin-bottom: 36px;
        }
        @media (max-width: 900px) {
          .plan-cards-grid { grid-template-columns: 1fr; }
        }

        .plan-card {
          position: relative;
          background: #ffffff;
          border: 2px solid #e5e7eb;
          border-radius: 20px;
          padding: 28px 24px;
          cursor: pointer;
          text-align: left;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
          gap: 20px;
          outline: none;
          color: #111827;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .plan-card:hover {
          border-color: #d1d5db;
          transform: translateY(-3px);
          background: #fafafa;
        }
        .plan-card--selected {
          border-color: #e11d48 !important;
          background: #fefeff !important;
          box-shadow: 0 0 0 1px #e11d4840, 0 10px 40px #e11d481a !important;
          transform: translateY(-4px);
        }

        .plan-badge {
          position: absolute;
          top: -12px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 4px 12px;
          border-radius: 999px;
          white-space: nowrap;
          background: linear-gradient(135deg, #e11d48, #dc2626);
          color: #fff;
        }

        .plan-selected-check {
          position: absolute;
          top: 14px;
          right: 14px;
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 10px;
          font-weight: 700;
          color: #fb7185;
          background: #4c0519;
          padding: 4px 10px 4px 8px;
          border-radius: 999px;
          border: 1px solid #88133740;
        }

        .plan-card-top {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .plan-name {
          font-size: 18px;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.01em;
        }
        .plan-price-block {
          display: flex;
          align-items: flex-start;
          gap: 2px;
          margin-top: 4px;
        }
        .plan-currency {
          font-size: 20px;
          font-weight: 700;
          color: #6b7280;
          margin-top: 6px;
        }
        .plan-amount {
          font-size: 42px;
          font-weight: 900;
          color: #111827;
          letter-spacing: -0.03em;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }
        .plan-price-note {
          font-size: 11px;
          color: #6b7280;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .plan-employee-cap {
          font-size: 13px;
          color: #4b5563;
          margin-top: 6px;
        }
        .plan-employee-cap strong {
          color: #111827;
        }

        .plan-features {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
          border-top: 1px solid #e5e7eb;
          padding-top: 20px;
        }
        .plan-feature-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 13px;
          color: #4b5563;
          line-height: 1.4;
        }
        .plan-feature-check {
          color: #4ade80;
          font-size: 12px;
          font-weight: 900;
          margin-top: 1px;
          flex-shrink: 0;
        }

        /* Bottom CTA */
        .plan-cta-bar {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 20px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 20px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .plan-cta-summary {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .plan-cta-label {
          font-size: 12px;
          color: #6b7280;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .plan-cta-plan {
          font-size: 15px;
          font-weight: 700;
          color: #111827;
        }
        .plan-cta-price {
          font-size: 15px;
          font-weight: 900;
          color: #e11d48;
          font-variant-numeric: tabular-nums;
        }
        .plan-confirm-btn {
          background: linear-gradient(135deg, #e11d48, #dc2626);
          color: #fff;
          border: none;
          border-radius: 12px;
          padding: 14px 32px;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 0.01em;
          cursor: pointer;
          transition: all 0.25s;
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
          position: relative;
          overflow: hidden;
          min-width: 220px;
          justify-content: center;
        }
        .plan-confirm-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 30px #e11d4850;
        }
        .plan-confirm-btn:active:not(:disabled) {
          transform: translateY(0);
        }
        .plan-confirm-btn--loading {
          opacity: 0.8;
          cursor: not-allowed;
        }
        .plan-spinner {
          width: 18px;
          height: 18px;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .plan-terms {
          text-align: center;
          font-size: 12px;
          color: #6b7280;
          line-height: 1.6;
        }
        .plan-link {
          color: #e11d48;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
