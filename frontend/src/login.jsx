import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const inputBaseStyles = "w-full px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-200 shadow-sm";
const labelStyles = "block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2";

// ==========================================
// 1. EMPLOYEE & HR LOGIN COMPONENT (Shared Tab)
// ==========================================
function EmployeeLogin({ onLoginStart, onLoginSuccess, onLoginError, onForgotPassword }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onLoginStart();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'employee' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      onLoginSuccess(data.token, data.role, data.positionLevel, data);
    } catch (err) {
      onLoginError(err.message);
    }
  };

  return (
    <form className="space-y-5 animate-fadeIn" onSubmit={handleSubmit}>
      <div>
        <label className={labelStyles}>Work Email</label>
        <input
          type="email"
          placeholder="name@company.com"
          className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label className={labelStyles}>Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700 pr-10`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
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
        <div className="text-right mt-1.5">
          <button
            type="button"
            onClick={() => onForgotPassword('employee')}
            className="text-[10px] font-bold text-rose-600 hover:text-rose-800 transition-colors uppercase tracking-wider"
          >
            Forgot Password?
          </button>
        </div>
      </div>
      <button className="w-full bg-rose-700 hover:bg-rose-800 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-100 transition-all active:scale-[0.98]" type='submit' >
        Login
      </button>
    </form>
  );
}

// ==========================================
// 2. ADMIN LOGIN COMPONENT
// ==========================================
function AdminLogin({ onLoginStart, onLoginSuccess, onLoginError, onForgotPassword }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onLoginStart();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'admin' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      onLoginSuccess(data.token, 'admin', null, data);
    } catch (err) {
      onLoginError(err.message);
    }
  };

  return (
    <form className="space-y-5 animate-fadeIn" onSubmit={handleSubmit}>
      <div>
        <label className={labelStyles}>Admin Email</label>
        <input
          type="email"
          placeholder="admin@company.com"
          className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label className={labelStyles}>Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••••••"
            className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700 pr-10`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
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
        <div className="text-right mt-1.5">
          <button
            type="button"
            onClick={() => onForgotPassword('admin')}
            className="text-[10px] font-bold text-rose-600 hover:text-rose-800 transition-colors uppercase tracking-wider"
          >
            Forgot Password?
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <button className="w-full bg-rose-700 hover:bg-rose-800 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-100 transition-all active:scale-[0.98]" type="submit">
          Login
        </button>

        <button
          type="button"
          onClick={() => navigate('/admin/signup')}
          className="w-full bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold py-3 rounded-xl transition-all text-xs uppercase tracking-wider border border-rose-200 shadow-sm"
        >
          Create Admin Account (Sign Up) →
        </button>
      </div>
    </form>
  );
}

// ==========================================
// 3. SUPER ADMIN LOGIN COMPONENT
// ==========================================
function SuperAdminLogin({ onLoginStart, onLoginSuccess, onLoginError, onForgotPassword }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onLoginStart();

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'superadmin' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      onLoginSuccess(data.token, 'superadmin', null, data);
    } catch (err) {
      onLoginError(err.message);
    }
  };

  return (
    <form className="space-y-5 animate-fadeIn" onSubmit={handleSubmit}>
      <div>
        <label className={labelStyles}>Email</label>
        <input
          type="email"
          placeholder="ceo@company.com"
          className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label className={labelStyles}>Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••••••••••"
            className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700 pr-10`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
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
        <div className="text-right mt-1.5">
          <button
            type="button"
            onClick={() => onForgotPassword('superadmin')}
            className="text-[10px] font-bold text-rose-600 hover:text-rose-800 transition-colors uppercase tracking-wider"
          >
            Forgot Password?
          </button>
        </div>
      </div>
      <button className="w-full bg-rose-700 hover:bg-rose-800 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-100 transition-all active:scale-[0.98]" type="submit">
        Login
      </button>
    </form>
  );
}

// ==========================================
// MAIN GATEWAY PAGE
// ==========================================
export default function LoginGateway() {
  const [activeTab, setActiveTab] = useState('employee');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const role = localStorage.getItem('userRole');
    if (token && role) {
      if (role === 'employee') {
        navigate('/employee/profile'); 
      } else if (role === 'hr') {
        navigate('/hr/profile');
      } else if (role === 'admin') {
        navigate('/admin/Profile');
      } else if (role === 'superadmin') {
        navigate('/superadmin/dashboard');
      }
    }
  }, [navigate]);

  // 2FA Authentication State
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [otpSimulation, setOtpSimulation] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);

  // Single Sign-On (SSO) State
  const [ssoLoginMode, setSsoLoginMode] = useState(false);
  const [ssoEmail, setSsoEmail] = useState('');

  // Forgot Password Management State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotRole, setForgotRole] = useState('admin');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [userOtpInput, setUserOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Send OTP, 2: Reset Password
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSsoSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/sso/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: ssoEmail }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'SSO resolution failed');

      if (data.redirectUrl) {
        navigate(data.redirectUrl);
      } else {
        throw new Error('Redirect URL not returned from server.');
      }
    } catch (err) {
      setLoading(false);
      setError(err.message);
    }
  };

  const accents = {
    employee: 'from-blue-700 to-rose-800',
    admin: 'from-blue-700 to-rose-800',
    superadmin: 'from-blue-700 to-rose-800'
  };

  const titles = {
    employee: 'Employee & HR Login',
    admin: 'Admin Login',
    superadmin: 'Super Admin Access'
  };

  const handleLoginStart = () => {
    setLoading(true);
    setError('');
  };

  const handleLoginSuccess = (token, role, positionLevel, fullData) => {
    setLoading(false);

    if (fullData && fullData.twoFactorRequired) {
      setTempToken(fullData.tempToken);
      setOtpSimulation(fullData.otpSimulation || '');
      setOtpInput('');
      setTwoFactorError('');
      setShow2FAModal(true);
      return;
    }

    localStorage.setItem('authToken', token);
    localStorage.setItem('userRole', role);
    if (positionLevel) localStorage.setItem('userPositionLevel', positionLevel);

    if (role === 'employee') {
      navigate('/employee/profile'); 
    } else if (role === 'hr') {
      navigate('/hr/profile');
    } else if (role === 'admin') {
      navigate('/admin/Profile');
    } else if (role === 'superadmin') {
      navigate('/superadmin/dashboard');
    } else {
      navigate('/');
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setTwoFactorError('');
    setTwoFactorLoading(true);

    try {
      const res = await fetch('/api/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tempToken, otp: otpInput })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Verification failed');

      setShow2FAModal(false);
      handleLoginSuccess(data.token, data.role, data.positionLevel);
    } catch (err) {
      setTwoFactorError(err.message);
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleLoginError = (errorMessage) => {
    setLoading(false);
    setError(errorMessage);
  };

  const triggerForgotPassword = (role) => {
    setForgotRole(role);
    setForgotEmail('');
    setForgotOtp('');
    setUserOtpInput('');
    setNewPassword('');
    setForgotStep(1);
    setForgotError('');
    setForgotSuccess('');
    setShowForgotModal(true);
  };

  const handleSendResetOtp = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    setForgotLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, role: forgotRole }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Verification failed');

      setForgotOtp(data.otp);
      setForgotStep(2);
      alert(`📨 [Security Gateway Dispatch]:\nSimulated password reset OTP code sent to your email: ${data.otp}`);

    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    if (userOtpInput !== forgotOtp) {
      setForgotError('Invalid OTP token. Please check and try again.');
      return;
    }

    setForgotLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail,
          role: forgotRole,
          newPassword: newPassword
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Reset password failed');

      setForgotSuccess('🎉 Password reset successfully! You can now log in.');
      setTimeout(() => {
        setShowForgotModal(false);
      }, 2500);

    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4 transition-colors duration-500 relative">
      
      {/* 2FA VERIFICATION MODAL */}
      {show2FAModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full border border-gray-100 shadow-2xl space-y-4 relative">
            <div className="text-center">
              <span className="text-3xl">🛡️</span>
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight mt-2">2FA Verification</h3>
              <p className="text-xs font-semibold text-gray-400 mt-1 uppercase">
                Enter code sent to your email
              </p>
            </div>

            {twoFactorError && (
              <div className="p-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl">
                ⚠️ {twoFactorError}
              </div>
            )}

            {otpSimulation && (
              <div className="p-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-100 rounded-xl text-center">
                🤖 Simulated OTP: <strong className="text-sm font-black tracking-widest">{otpSimulation}</strong>
              </div>
            )}

            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div>
                <label className={labelStyles}>Verification Code</label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  placeholder="••••"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-center font-mono tracking-widest text-lg font-black bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-700 outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShow2FAModal(false)}
                  className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold py-3 text-xs uppercase tracking-widest rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={twoFactorLoading}
                  className="w-1/2 bg-rose-700 hover:bg-rose-800 text-white font-black py-3 text-xs uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                >
                  {twoFactorLoading ? "Verifying..." : "Verify"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORGOT PASSWORD MODAL */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full border border-gray-100 shadow-2xl space-y-4 relative">
            <div className="text-center">
              <span className="text-3xl">🔑</span>
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight mt-2">Reset Password</h3>
              <p className="text-xs font-semibold text-gray-400 mt-1 uppercase">
                {forgotRole} Workspace Gateway
              </p>
            </div>

            {forgotError && (
              <div className="p-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl">
                ⚠️ {forgotError}
              </div>
            )}

            {forgotSuccess && (
              <div className="p-3 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl">
                ✨ {forgotSuccess}
              </div>
            )}

            {forgotStep === 1 ? (
              <form onSubmit={handleSendResetOtp} className="space-y-4">
                <div>
                  <label className={labelStyles}>Verify Email</label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className={inputBaseStyles}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold py-3 text-xs uppercase tracking-widest rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-1/2 bg-rose-700 hover:bg-rose-800 text-white font-black py-3 text-xs uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                  >
                    {forgotLoading ? "Sending..." : "Send OTP"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className={labelStyles}>Enter 4-Digit OTP</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    placeholder="••••"
                    value={userOtpInput}
                    onChange={(e) => setUserOtpInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-center font-mono tracking-widest text-lg font-black bg-gray-50 focus:bg-white focus:ring-2 focus:ring-rose-700 outline-none"
                  />
                </div>
                <div>
                  <label className={labelStyles}>New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      placeholder="••••••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={`${inputBaseStyles} pr-10`}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? (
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
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold py-3 text-xs uppercase tracking-widest rounded-xl transition-all"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-1/2 bg-rose-700 hover:bg-rose-800 text-white font-black py-3 text-xs uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
                  >
                    {forgotLoading ? "Updating..." : "Reset"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-gray-100 p-8 relative overflow-hidden">

        <div className={`absolute top-0 left-0 right-0 h-2 bg-linear-to-r transition-all duration-500 ${ssoLoginMode ? 'from-rose-600 via-purple-600 to-pink-600' : accents[activeTab]}`} />
        <img src="/logo.png" alt="Logo" className="w-16 h-16 mx-auto mb-4" />
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">
            {ssoLoginMode ? 'Enterprise SSO' : titles[activeTab]}
          </h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            {ssoLoginMode ? 'Sign in using your company identity provider' : 'Please enter your credentials below'}
          </p>
        </div>

        {/* Tab Switchers */}
        {!ssoLoginMode && (
          <div className="grid grid-cols-3 gap-1 p-1.5 bg-gray-100 rounded-2xl mb-6 border border-gray-200">
            {[
              { id: 'employee', label: 'Employee / HR' },
              { id: 'admin', label: 'Admin' },
              { id: 'superadmin', label: 'Super Admin' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setError('');
                }}
                className={`py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-md transform scale-105'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl animate-fadeIn">
            ⚠️ {error}
          </div>
        )}

        {loading && (
          <div className="text-center text-xs font-bold text-gray-400 my-2 animate-pulse">
            {ssoLoginMode ? 'Resolving Single Sign-On...' : 'Authenticating credentials...'}
          </div>
        )}

        <div className={loading ? "opacity-50 pointer-events-none transition-opacity duration-200" : ""}>
          {ssoLoginMode ? (
            <form onSubmit={handleSsoSubmit} className="space-y-5 animate-fadeIn">
              <div>
                <label className={labelStyles}>Work Email</label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  className={`${inputBaseStyles} focus:ring-rose-700 focus:border-rose-700`}
                  value={ssoEmail}
                  onChange={(e) => setSsoEmail(e.target.value)}
                  required
                />
              </div>
              <button className="w-full bg-rose-700 hover:bg-rose-800 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-rose-100 transition-all active:scale-[0.98]" type="submit">
                Login with Company Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setSsoLoginMode(false);
                  setError('');
                }}
                className="w-full text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors text-center uppercase tracking-wider block mt-2"
              >
                ← Back to standard login
              </button>
            </form>
          ) : (
            <>
              {activeTab === 'employee' && (
                <EmployeeLogin
                  onLoginStart={handleLoginStart}
                  onLoginSuccess={handleLoginSuccess}
                  onLoginError={handleLoginError}
                  onForgotPassword={triggerForgotPassword}
                />
              )}
              {activeTab === 'admin' && (
                <AdminLogin
                  onLoginStart={handleLoginStart}
                  onLoginSuccess={handleLoginSuccess}
                  onLoginError={handleLoginError}
                  onForgotPassword={triggerForgotPassword}
                />
              )}
              {activeTab === 'superadmin' && (
                <SuperAdminLogin
                  onLoginStart={handleLoginStart}
                  onLoginSuccess={handleLoginSuccess}
                  onLoginError={handleLoginError}
                  onForgotPassword={triggerForgotPassword}
                />
              )}
            </>
          )}
        </div>

        {!ssoLoginMode && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setSsoLoginMode(true);
                setError('');
              }}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors uppercase tracking-wider"
            >
              🏢 Login with Company Account (SSO)
            </button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
            Encryption Active • SSL Secured
          </p>
        </div>
      </div>
    </div>
  );
}
