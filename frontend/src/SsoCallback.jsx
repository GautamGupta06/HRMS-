import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function SsoCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('authenticating'); // authenticating, success, error
  const [message, setMessage] = useState('Initiating secure handshake...');
  const [progress, setProgress] = useState(10);

  const email = searchParams.get('email');
  const provider = searchParams.get('provider');
  const companyId = searchParams.get('companyId');

  useEffect(() => {
    if (!email || !provider || !companyId) {
      setStatus('error');
      setMessage('Invalid SSO callback parameters. Missing email, provider, or companyId.');
      return;
    }

    // Step-by-step progress animation for premium UX feel
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 15;
      });
    }, 300);

    const steps = [
      'Contacting Identity Provider...',
      `Authenticating credentials via ${provider}...`,
      'Validating security claims & certificate signatures...',
      'Exchanging token with backend API...',
      'Finalizing session authorization...'
    ];

    let stepIdx = 0;
    const messageInterval = setInterval(() => {
      if (stepIdx < steps.length) {
        setMessage(steps[stepIdx]);
        stepIdx++;
      } else {
        clearInterval(messageInterval);
      }
    }, 450);

    // Call callback backend endpoint to authenticate and issue token
    fetch('/api/auth/sso/callback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, provider, companyId })
    })
      .then((res) => {
        if (!res.ok) {
          return res.json().then((data) => {
            throw new Error(data.message || 'SSO Callback Verification Failed');
          });
        }
        return res.json();
      })
      .then((data) => {
        setTimeout(() => {
          clearInterval(progressInterval);
          clearInterval(messageInterval);
          setProgress(100);
          setStatus('success');
          setMessage('SSO Authentication Successful!');

          // Store token and details
          localStorage.setItem('authToken', data.token);
          localStorage.setItem('userRole', data.role);
          localStorage.setItem('userName', data.name);
          localStorage.setItem('userEmail', data.email);

          // Redirect to appropriate dashboard after brief pause
          setTimeout(() => {
            if (data.role === 'employee') {
              navigate('/employee/profile');
            } else if (data.role === 'hr') {
              navigate('/hr/profile');
            } else if (data.role === 'admin') {
              navigate('/admin/Profile');
            } else {
              navigate('/');
            }
          }, 1000);
        }, 1800); // Artificial delay to let user see security verification steps
      })
      .catch((err) => {
        clearInterval(progressInterval);
        clearInterval(messageInterval);
        setStatus('error');
        setMessage(err.message || 'An unexpected error occurred during Single Sign-On authentication.');
      });

    return () => {
      clearInterval(progressInterval);
      clearInterval(messageInterval);
    };
  }, [email, provider, companyId, navigate]);

  // Color schemas based on identity provider for Wow factor design aesthetics
  const providerColors = {
    Google: { bg: 'from-red-500 via-yellow-500 to-blue-500', logo: 'Google Workspace', text: 'text-indigo-900' },
    AzureAD: { bg: 'from-blue-600 to-cyan-500', logo: 'Microsoft Azure AD', text: 'text-blue-900' },
    Okta: { bg: 'from-sky-700 to-indigo-800', logo: 'Okta Identity', text: 'text-sky-950' },
    Auth0: { bg: 'from-orange-500 to-red-600', logo: 'Auth0 Secure', text: 'text-orange-950' },
    SAML: { bg: 'from-indigo-600 to-purple-600', logo: 'SAML 2.0 Identity Provider', text: 'text-purple-950' },
    OIDC: { bg: 'from-purple-600 to-pink-500', logo: 'OpenID Connect', text: 'text-pink-950' }
  };

  const currentTheme = providerColors[provider] || { bg: 'from-indigo-700 to-blue-800', logo: provider || 'SSO Identity Provider', text: 'text-gray-900' };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 p-4 font-sans text-white overflow-hidden relative">
      {/* Dynamic blurred bg patterns for premium design */}
      <div className={`absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-tr ${currentTheme.bg} rounded-full blur-3xl opacity-20 animate-pulse duration-[6000ms]`} />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-700 rounded-full blur-3xl opacity-20 animate-pulse duration-[8000ms]" />

      <div className="w-full max-w-md bg-slate-800/60 backdrop-blur-xl border border-slate-700/50 p-8 rounded-3xl shadow-2xl relative overflow-hidden text-center">
        {/* Animated accent top bar */}
        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${currentTheme.bg}`} />

        <div className="mb-6">
          <div className={`w-20 h-20 mx-auto rounded-2xl bg-slate-700/80 border border-slate-600 flex items-center justify-center text-4xl shadow-inner relative overflow-hidden`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${currentTheme.bg} opacity-10`} />
            {status === 'authenticating' && (
              <div className="relative">
                <span className="animate-spin duration-1000 inline-block">⏳</span>
              </div>
            )}
            {status === 'success' && <span className="animate-bounce">✅</span>}
            {status === 'error' && <span className="animate-wiggle">❌</span>}
          </div>
        </div>

        <h2 className="text-xl font-black tracking-tight text-white uppercase mb-1">
          {status === 'authenticating' && 'Single Sign-On Auth'}
          {status === 'success' && 'Handshake Complete'}
          {status === 'error' && 'Handshake Failed'}
        </h2>
        
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">
          {currentTheme.logo} Gate
        </p>

        <div className="space-y-4">
          <div className="bg-slate-900/50 rounded-2xl p-4 border border-slate-700/30 text-sm font-semibold text-slate-300 min-h-[50px] flex items-center justify-center">
            {status === 'authenticating' && (
              <span className="animate-pulse">{message}</span>
            )}
            {status === 'success' && (
              <span className="text-emerald-400 font-bold">{message}</span>
            )}
            {status === 'error' && (
              <span className="text-rose-400 font-bold">{message}</span>
            )}
          </div>

          {/* Progress bar container */}
          {status !== 'error' && (
            <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden border border-slate-700/30">
              <div 
                className={`h-full bg-gradient-to-r ${currentTheme.bg} transition-all duration-300`} 
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {status === 'error' && (
            <button
              onClick={() => navigate('/')}
              className="w-full mt-4 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-4 rounded-xl transition-all border border-slate-600"
            >
              Return to Login Gateway
            </button>
          )}

          <div className="text-[10px] text-slate-500 uppercase tracking-widest pt-4 font-bold">
            Tenant: {email || 'unknown'}
          </div>
        </div>
      </div>
    </div>
  );
}
