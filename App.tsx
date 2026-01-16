
import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import { ApplyFlow } from './components/ApplyFlow';
import { Auth } from './components/Auth';
import { ProcedurePage, EligibilityPage } from './components/InfoPages';
import Assistant from './components/Assistant';
import { FeedbackForm } from './components/FeedbackForm';
import { StaffPortal } from './components/StaffPortal';
import { NRApplication, AppView, User, ApplicationStatus } from './types';
import { apiService } from './services/apiService';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('uitm-nr-user');
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [view, setView] = useState<AppView>('homepage');
  const [isLoading, setIsLoading] = useState(false);
  const [applications, setApplications] = useState<NRApplication[]>([]);
  const [notification, setNotification] = useState<string | null>(null);
  const [initialAuthRole, setInitialAuthRole] = useState<'student' | 'staff'>('student');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareTab, setShareTab] = useState<'home' | 'login' | 'signup'>('home');
  
  // URL Management for QR access
  const [portalUrl, setPortalUrl] = useState('');
  const [customIp, setCustomIp] = useState('');
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  const UITM_LOGO_URL = "https://sarawak.uitm.edu.my/images/logo/logo-uitm-sarawak.png";

  useEffect(() => {
    const url = new URL(window.location.href);
    const base = `${url.origin}${url.pathname}`;
    setPortalUrl(base);

    // Deep Linking: Check for view parameter in URL
    const params = new URLSearchParams(url.search);
    const targetView = params.get('view') as AppView;

    if (targetView && ['login', 'signup', 'homepage', 'procedure'].includes(targetView)) {
      setView(targetView);
      // Clean the URL without reloading to keep a clean state
      window.history.replaceState({}, '', base);
    } else {
      const savedUser = localStorage.getItem('uitm-nr-user');
      if (savedUser) {
        try {
          const u = JSON.parse(savedUser);
          setView(u.role === 'staff' ? 'staff-portal' : 'dashboard');
        } catch (e) {
          setView('homepage');
        }
      }
    }

    const loadData = async () => {
      try {
        const apps = await apiService.getApplications();
        setApplications(apps);
      } catch (err) {
        console.error("Failed to load server data", err);
      }
    };
    loadData();

    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('uitm-nr-user', JSON.stringify(user));
    } else {
      localStorage.removeItem('uitm-nr-user');
    }
  }, [user]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleAuth = (u: User) => {
    setUser(u);
    setView(u.role === 'staff' ? 'staff-portal' : 'dashboard');
    setNotification(`Welcome, ${u.name}`);
    setTimeout(() => setNotification(null), 3000);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotification('✅ Link copied! Send via WhatsApp/Email to your phone.');
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setNotification('❌ Failed to copy link.');
      setTimeout(() => setNotification(null), 2000);
    }
  };

  // Logic to build the URL for the QR code
  const getShareUrl = (v: string) => {
    const base = customIp || portalUrl;
    const separator = base.includes('?') ? '&' : '?';
    return v === 'home' ? base : `${base}${separator}view=${v}`;
  };

  const handleNativeShare = async () => {
    const targetUrl = getShareUrl(shareTab);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `UiTM NR Portal - ${shareTab.toUpperCase()}`,
          text: `Access the UiTM Samarahan NR Portal directly to ${shareTab}:`,
          url: targetUrl,
        });
      } catch (err) {
        copyToClipboard(targetUrl);
      }
    } else {
      copyToClipboard(targetUrl);
    }
  };

  const handleNewApplication = async (appData: Partial<NRApplication>) => {
    setIsLoading(true);
    try {
      const newApp = await apiService.submitApplication(appData);
      setApplications(prev => [newApp, ...prev]);
      setView('important-dates');
      setNotification('Application Submitted Successfully!');
    } catch (err) {
      setNotification('❌ Server error. Please try again.');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleUpdateStatus = async (appId: string, status: ApplicationStatus) => {
    try {
      const updatedApp = await apiService.updateApplicationStatus(appId, status);
      setApplications(prev => prev.map(app => app.id === appId ? updatedApp : app));
      setNotification(`Application ${status.toLowerCase()} successfully!`);
    } catch (err) {
      setNotification('❌ Failed to update status.');
    } finally {
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('uitm-nr-user');
    setView('homepage');
  };

  const openAuth = (role: 'student' | 'staff' = 'student') => {
    setInitialAuthRole(role);
    setView('login');
  };

  const userLatestApp = user ? applications.find(app => app.userId === user.id) : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      {isLoading && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/40 backdrop-blur-md flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl flex flex-col items-center gap-4 animate-fadeIn">
            <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
            <p className="font-black text-xs uppercase tracking-widest text-slate-500">Processing Request...</p>
          </div>
        </div>
      )}

      <nav className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-[60]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('homepage')}>
            <div className="h-12 flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
              <img src={UITM_LOGO_URL} alt="UiTM Sarawak Logo" className="h-full object-contain" />
            </div>
            <div className="hidden sm:block border-l border-slate-200 dark:border-slate-700 h-8 ml-2 pl-4">
              <p className="text-xs font-bold text-purple-600 dark:text-purple-400 tracking-widest uppercase">NR Portal</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button onClick={() => setIsShareOpen(true)} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition" title="Device Sync">
              📱
            </button>
            <button onClick={toggleTheme} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
              {isDarkMode ? '☀️' : '🌙'}
            </button>

            {user ? (
              <>
                <button onClick={() => setView(user.role === 'staff' ? 'staff-portal' : 'dashboard')} className="text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition hidden sm:block">Dashboard</button>
                <button onClick={logout} className="px-5 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 rounded-xl font-bold text-sm hover:bg-gray-200 dark:hover:bg-slate-700 transition border border-transparent dark:border-slate-700">Logout</button>
              </>
            ) : (
              <>
                <button onClick={() => openAuth('student')} className="text-sm font-bold text-purple-600 dark:text-purple-400 px-4 py-2 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition">Login</button>
                <button onClick={() => setView('signup')} className="px-6 py-2.5 uitm-bg-purple text-white rounded-xl font-bold text-sm shadow-md hover:scale-105 transition">Sign Up</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Share / Mobile Sync Modal */}
      {isShareOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-fadeIn border border-slate-100 dark:border-slate-800">
            <div className="uitm-bg-purple p-6 text-center text-white">
              <h3 className="text-xl font-black uppercase tracking-tight">Access on Mobile</h3>
              <p className="text-xs opacity-70 mt-1">Direct Deep-Link Access</p>
            </div>
            
            <div className="p-8 space-y-6 text-center">
              {/* QR Navigation Tabs */}
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
                {(['home', 'login', 'signup'] as const).map(t => (
                  <button 
                    key={t}
                    onClick={() => setShareTab(t)}
                    className={`flex-1 py-2 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest ${shareTab === t ? 'bg-white dark:bg-slate-700 shadow-md text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-500'}`}
                  >
                    {t === 'home' ? 'Portal' : t}
                  </button>
                ))}
              </div>

              {/* The QR Code */}
              <div className="bg-white p-4 rounded-3xl inline-block shadow-inner border dark:border-slate-700">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(getShareUrl(shareTab))}&color=5F259F&bgcolor=FFFFFF`} 
                  alt="Deep Link QR" 
                  className="w-48 h-48 rounded-xl"
                />
                <div className="mt-4">
                  <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-lg text-[9px] font-black uppercase tracking-widest">
                    Link to {shareTab.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* DNS Error Troubleshooting */}
              <div className="bg-amber-50 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-900/30 text-left space-y-3">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <span className="text-lg">⚠️</span>
                  <p className="text-[10px] font-black uppercase tracking-widest">Fixing "Site can't be reached"</p>
                </div>
                <p className="text-[10px] text-amber-800/70 dark:text-amber-400/70 leading-relaxed">
                  Preview links (ending in .goog) are private. If scanning fails, <strong>Copy the Link</strong> and send it to your phone via WhatsApp/Chat.
                </p>
                
                {/* Manual IP Entry for Local Testing */}
                <div className="pt-2">
                  <label className="block text-[8px] font-bold text-amber-600/60 dark:text-amber-400/60 uppercase tracking-widest mb-1">Local IP Override (Optional)</label>
                  <input 
                    type="text"
                    placeholder="e.g. 192.168.1.5:3000"
                    className="w-full bg-white dark:bg-slate-800 border-none rounded-xl px-4 py-2 text-[10px] outline-none focus:ring-1 focus:ring-amber-400"
                    value={customIp}
                    onChange={(e) => setCustomIp(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={handleNativeShare}
                  className="py-4 uitm-bg-purple text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-purple-100 dark:shadow-none text-xs"
                >
                  🔗 Copy {shareTab} Link
                </button>
                <button 
                  onClick={() => setIsShareOpen(false)}
                  className="py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition text-xs"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {notification && (
        <div className="fixed top-24 right-6 z-[70] bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-4 rounded-2xl shadow-2xl font-bold animate-slideIn border border-slate-700 dark:border-slate-100">
          {notification}
        </div>
      )}

      <main className="flex-grow container mx-auto px-6 py-12">
        {view === 'homepage' && (
          <div className="text-center space-y-12 animate-fadeIn max-w-4xl mx-auto">
            <div className="space-y-6">
              <div className="h-32 mx-auto mb-8 bg-white/50 dark:bg-white/10 p-4 rounded-3xl backdrop-blur-sm animate-pulse flex items-center justify-center">
                <img src={UITM_LOGO_URL} alt="UiTM Sarawak Large Logo" className="h-full object-contain" />
              </div>
              <h1 className="text-5xl sm:text-7xl font-black text-slate-900 dark:text-white leading-tight">
                Vehicle <br/>
                <span className="uitm-text-purple dark:text-purple-400">Digital Access</span>
              </h1>
              <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
                UiTM Samarahan official NR portal for vehicle sticker management. Apply, track, and verify in one place.
              </p>
            </div>
            
            {!user ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <button onClick={() => setView('signup')} className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl border border-slate-50 dark:border-slate-800 hover:shadow-2xl hover:border-purple-200 dark:hover:border-purple-900 transition group text-center">
                  <div className="w-14 h-14 bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 group-hover:scale-110 transition">📝</div>
                  <h3 className="font-black text-lg dark:text-white text-slate-900">Sign Up</h3>
                  <p className="text-slate-400 dark:text-slate-500 text-sm mt-2 font-medium tracking-tight">Create your account</p>
                </button>
                <button onClick={() => openAuth('student')} className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl border border-slate-50 dark:border-slate-800 hover:shadow-2xl hover:border-blue-200 dark:hover:border-blue-900 transition group text-center">
                  <div className="w-14 h-14 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 group-hover:scale-110 transition">🔑</div>
                  <h3 className="font-black text-lg dark:text-white text-slate-900">Login</h3>
                  <p className="text-slate-400 dark:text-slate-500 text-sm mt-2 font-medium tracking-tight">Existing students</p>
                </button>
                <button onClick={() => setView('procedure')} className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl border border-slate-50 dark:border-slate-800 hover:shadow-2xl hover:border-orange-200 dark:hover:border-orange-900 transition group text-center">
                  <div className="w-14 h-14 bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 group-hover:scale-110 transition">ℹ️</div>
                  <h3 className="font-black text-lg dark:text-white text-slate-900">Procedure</h3>
                  <p className="text-slate-400 dark:text-slate-500 text-sm mt-2 font-medium tracking-tight">How it works</p>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-6">
                <p className="text-slate-500 dark:text-slate-400 italic font-medium">Peace be upon you, {user.name}!</p>
                <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
                  <button onClick={() => setView(user.role === 'staff' ? 'staff-portal' : 'dashboard')} className="flex-1 px-10 py-5 uitm-bg-purple text-white rounded-3xl font-black text-xl shadow-2xl hover:scale-105 active:scale-95 transition-all">My Portal</button>
                  <button onClick={() => setIsShareOpen(true)} className="flex-1 px-8 py-5 bg-white dark:bg-slate-900 border-2 border-purple-100 dark:border-purple-900 text-purple-600 dark:text-purple-400 rounded-3xl font-bold shadow-xl hover:scale-105 transition-all">Mobile Access</button>
                </div>
              </div>
            )}
          </div>
        )}

        {(view === 'login' || view === 'signup') && (
          <Auth 
            type={view === 'login' ? 'login' : 'signup'} 
            onAuthSuccess={handleAuth} 
            onSwitch={() => setView(view === 'login' ? 'signup' : 'login')} 
            onCancel={() => setView('homepage')} 
            initialRole={initialAuthRole} 
          />
        )}

        {view === 'procedure' && <ProcedurePage onNext={() => setView('eligibility')} />}
        {view === 'eligibility' && <EligibilityPage onApply={() => { if(!user) setView('signup'); else setView('apply-step1'); }} />}

        {view.startsWith('apply-') && user && (
          <ApplyFlow 
            step={parseInt(view.split('-')[1].replace('step', ''))} 
            setStep={(s) => setView(`apply-step${s}` as AppView)} 
            onSubmit={handleNewApplication} 
            user={user} 
          />
        )}

        {view === 'dashboard' && user && <Dashboard user={user} applications={applications} setView={setView} />}
        {view === 'staff-portal' && user && <StaffPortal user={user} applications={applications} onUpdateStatus={handleUpdateStatus} setView={setView} />}

        {view === 'feedback' && (
          <FeedbackForm 
            onCancel={() => setView(user?.role === 'staff' ? 'staff-portal' : 'dashboard')} 
            onSubmit={async () => {
              setNotification("❤️ Feedback received! Thank you.");
              setView(user?.role === 'staff' ? 'staff-portal' : 'dashboard');
              setTimeout(() => setNotification(null), 3000);
            }} 
          />
        )}

        {view === 'profile' && user && (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-xl animate-fadeIn border border-slate-100 dark:border-slate-800">
            <h2 className="text-3xl font-black mb-8 dark:text-white uppercase tracking-tight">Account Profile</h2>
            <div className="space-y-6">
              {[ { l: 'Full Name', v: user.name }, { l: 'Student ID', v: user.studentId }, { l: 'Faculty', v: user.faculty }, { l: 'Contact', v: user.phone || 'N/A' }, ].map(f => (
                <div key={f.l} className="pb-6 border-b border-slate-50 dark:border-slate-800 last:border-0">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{f.l}</p>
                  <p className="text-lg text-slate-800 dark:text-slate-200 font-bold">{f.v}</p>
                </div>
              ))}
              <button onClick={() => setView(user.role === 'staff' ? 'staff-portal' : 'dashboard')} className="w-full py-5 uitm-bg-purple text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:opacity-90 transition shadow-xl">Back to Dashboard</button>
            </div>
          </div>
        )}

        {view === 'esticker' && user && (
          <div className="max-w-md mx-auto animate-fadeIn text-center space-y-8">
            {userLatestApp ? (
              <div className="relative group perspective-1000">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-[48px] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden relative transition-transform duration-700 hover:rotate-y-12">
                   <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-purple-500/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                   <div className="absolute top-0 left-0 w-full h-3 uitm-bg-purple" />
                   <div className="flex justify-between items-start mb-6">
                      <div className="h-10 bg-slate-50 dark:bg-white/10 p-2 rounded-xl">
                        <img src={UITM_LOGO_URL} alt="UiTM Logo" className="h-full object-contain" />
                      </div>
                      <div className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase border-2 ${
                        userLatestApp.status === ApplicationStatus.APPROVED 
                          ? 'border-green-500 text-green-600 bg-green-50' 
                          : 'border-orange-500 text-orange-600 bg-orange-50'
                      }`}>
                        {userLatestApp.status === ApplicationStatus.APPROVED ? 'VERIFIED' : 'APPLIED • PENDING'}
                      </div>
                   </div>
                   <div className="mb-8">
                     <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-none uppercase tracking-tight">
                       {userLatestApp.status === ApplicationStatus.APPROVED ? 'DIGITAL E-STICKER' : 'APPLICATION PROOF'}
                     </h3>
                     <p className="text-[10px] text-purple-600 dark:text-purple-400 font-black tracking-[0.2em] uppercase mt-2">NON-RESIDENT VEHICLE ACCESS</p>
                   </div>
                   <div className="relative flex items-center justify-center mb-10">
                      <div className="absolute w-64 h-64 opacity-10 bg-[radial-gradient(circle_at_center,_#5F259F_2px,_transparent_2px)] bg-[length:12px_12px]" />
                      <div className="relative z-10 bg-white dark:bg-slate-800 p-6 rounded-[3rem] shadow-inner border border-slate-100 dark:border-slate-700 flex flex-col items-center">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`APP_ID:${userLatestApp.id}|STATUS:${userLatestApp.status}|ID:${user.studentId}`)}&color=5F259F&bgcolor=FFFFFF`} 
                          alt="Security Verification QR" 
                          className="w-40 h-40"
                        />
                        <div className="mt-4 text-center">
                          <p className="font-mono text-xl font-black tracking-[0.2em] text-slate-900 dark:text-white uppercase">{userLatestApp.plateNumber}</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{userLatestApp.vehicleMakeModel}</p>
                        </div>
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-6 text-left border-t border-slate-50 dark:border-slate-800 pt-8 mb-4">
                     <div>
                       <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mb-1">HOLDER</p>
                       <p className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate uppercase">{user.name}</p>
                       <p className="text-[10px] text-slate-500 font-mono mt-0.5">{user.studentId}</p>
                     </div>
                     <div className="text-right">
                       <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mb-1">VALID UNTIL</p>
                       <p className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase">FEB 2025</p>
                       <p className="text-[10px] text-slate-500 font-mono mt-0.5">NR-BATCH-24</p>
                     </div>
                   </div>
                   <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl flex items-center gap-3">
                      <span className="text-xl">🛡️</span>
                      <p className="text-[9px] text-left text-slate-500 dark:text-slate-400 leading-tight font-medium">
                        Secured via UiTM NR Server. Presentation of this pass is mandatory for vehicle entry.
                      </p>
                   </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-12 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800 text-center space-y-6 animate-fadeIn">
                <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-4xl mx-auto mb-6">🎫</div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">No e-Sticker</h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-xs mx-auto font-medium">You haven't applied yet. Submit an application to get your digital pass.</p>
                <button onClick={() => setView('procedure')} className="w-full py-5 uitm-bg-purple text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-lg hover:scale-105 transition">Apply Now</button>
              </div>
            )}
            <button onClick={() => setView('dashboard')} className="text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest text-[10px] hover:text-purple-600 dark:hover:text-purple-400 transition">Back to Dashboard</button>
          </div>
        )}

        {view === 'status' && user && (
           <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-xl animate-fadeIn border border-slate-100 dark:border-slate-800">
              <h2 className="text-2xl font-black mb-8 dark:text-white uppercase tracking-tight">Application Tracking</h2>
              <div className="space-y-12">
                {[ { t: 'Submitted', d: 'Ready for Review', s: 'Completed' }, { t: 'Faculty Check', d: 'Verification Pending', s: 'Current' }, { t: 'Security Approval', d: 'Sticker Printing', s: 'Waiting' }, { t: 'Ready to Collect', d: 'Final Stage', s: 'Waiting' }, ].map((step, i) => (
                  <div key={i} className="flex gap-6 relative">
                    {i !== 3 && <div className="absolute left-[15px] top-8 w-1 h-12 bg-slate-100 dark:bg-slate-800" />}
                    <div className={`w-8 h-8 rounded-full border-4 flex-shrink-0 flex items-center justify-center z-10 transition-colors ${ step.s === 'Completed' ? 'bg-purple-600 border-purple-100 dark:border-purple-900' : step.s === 'Current' ? 'bg-white dark:bg-slate-800 border-purple-600' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-800' }`}>
                      {step.s === 'Completed' && <span className="text-white text-[10px]">✓</span>}
                    </div>
                    <div>
                      <h4 className={`font-black transition uppercase tracking-tight ${step.s === 'Waiting' ? 'text-slate-300 dark:text-slate-700' : 'text-slate-900 dark:text-slate-100'}`}>{step.t}</h4>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">{step.d}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setView('dashboard')} className="mt-12 w-full py-5 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-transparent dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition">Return</button>
           </div>
        )}

        {view === 'important-dates' && (
           <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-xl animate-fadeIn border border-slate-100 dark:border-slate-800">
              <h2 className="text-2xl font-black mb-8 dark:text-white uppercase tracking-tight">Important Deadlines</h2>
              <div className="space-y-6">
                <div className="flex gap-6 p-6 bg-red-50 dark:bg-red-950/20 rounded-[2rem] border border-red-100 dark:border-red-900/30 items-center">
                  <div className="text-center pr-6 border-r border-red-100 dark:border-red-900/30 flex-shrink-0">
                    <p className="text-[10px] text-red-400 dark:text-red-500 font-black uppercase tracking-widest">MAR</p>
                    <p className="text-4xl font-black text-red-600 dark:text-red-400 leading-none">15</p>
                  </div>
                  <div>
                    <h4 className="font-black text-red-900 dark:text-red-300 uppercase tracking-tight">Sticker Deadline</h4>
                    <p className="text-xs text-red-700 dark:text-red-400 opacity-80 mt-1 font-medium leading-relaxed">Final date for Semester March 2024 - August 2024 sticker applications.</p>
                  </div>
                </div>
              </div>
              <button onClick={() => setView('dashboard')} className="mt-12 w-full py-5 uitm-bg-purple text-white rounded-2xl font-black uppercase tracking-widest text-sm shadow-lg transition hover:opacity-90">Acknowledged</button>
           </div>
        )}
      </main>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-12 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 text-center sm:text-left flex flex-col sm:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="h-10 bg-white/50 p-1 rounded-lg">
              <img src={UITM_LOGO_URL} alt="UiTM Logo" className="h-full object-contain" />
            </div>
            <div>
              <p className="font-black text-slate-900 dark:text-white uppercase tracking-tight">UiTM Samarahan NR Portal</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-widest font-black opacity-60">Connected to Cloud Infrastructure</p>
            </div>
          </div>
          <div className="flex gap-8 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            <button onClick={() => setIsShareOpen(true)} className="hover:text-purple-600 dark:hover:text-purple-400 transition">Mobile Sync</button>
            <a href="#" className="hover:text-purple-600 dark:hover:text-purple-400 transition">Help Desk</a>
          </div>
        </div>
      </footer>
      <Assistant />
      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        .animate-slideIn { animation: slideIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .perspective-1000 { perspective: 1000px; }
        .rotate-y-12:hover { transform: rotateY(12deg) rotateX(2deg); }
      `}</style>
    </div>
  );
};

export default App;
