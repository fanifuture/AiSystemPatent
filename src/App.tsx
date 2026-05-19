import React, { useState, useEffect } from 'react';
import { evaluateInvention, EvaluationResult } from './services/geminiService';
import { ApplicationForm } from './components/ApplicationForm';
import { ReportView } from './components/ReportView';
import { 
  Shield, 
  LogOut, 
  History, 
  Landmark, 
  FileText, 
  Moon, 
  Sun,
  LayoutDashboard,
  Cpu,
  Fingerprint,
  Loader2,
  CheckCircle,
  AlertCircle,
  Globe,
  ShieldCheck,
  BarChart3,
  BookOpen,
  Mail,
  Home,
  PlusCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { translations, Language } from './lib/translations';

type View = 'home' | 'form' | 'report' | 'history' | 'gazette' | 'stats';

interface User {
  email: string;
  name?: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('eipa-user');
    return saved ? JSON.parse(saved) : null;
  });
  const [dbStatus, setDbStatus] = useState<{status: string, host?: string} | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [currentResult, setCurrentResult] = useState<EvaluationResult | null>(null);
  const [view, setView] = useState<View>('home');
  const [history, setHistory] = useState<any[]>([]);
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('eipa-lang') as Language) || 'en');
  const [isDark, setIsDark] = useState(() => localStorage.getItem('eipa-theme') === 'dark');

  const t = translations[lang];

  useEffect(() => {
    localStorage.setItem('eipa-lang', lang);
  }, [lang]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('eipa-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('eipa-theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const checkDb = async () => {
      try {
        const res = await fetch('/api/db-status');
        const data = await res.json();
        setDbStatus(data);
      } catch (e) {
        setDbStatus({ status: 'error' });
      }
    };
    checkDb();
    const interval = setInterval(checkDb, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user) {
      loadHistory(user.email);
    }
  }, [user]);

  const loadHistory = async (email: string) => {
    try {
      const response = await fetch(`/api/applications?email=${encodeURIComponent(email)}`);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Error loading history:", err);
    }
  };

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsAuthLoading(true);
    
    try {
      const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
      const body = isSignUp 
        ? { email: loginEmail, password: loginPassword, name: loginName }
        : { email: loginEmail, password: loginPassword };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (response.ok) {
        if (isSignUp) {
          // After registration, tell user to login
          setIsSignUp(false);
          setLoginError("Account created! Please sign in with your password.");
          setLoginPassword('');
        } else if (data.success) {
          setUser(data.user);
          localStorage.setItem('eipa-user', JSON.stringify(data.user));
          setShowLogin(false);
          setLoginEmail('');
          setLoginPassword('');
          setLoginName('');
          console.log("L³ AUTH: Session initialized for", data.user.email);
        }
      } else {
        setLoginError(data.error || "Authentication failed. Access denied.");
      }
    } catch (err) {
      console.error("Auth Error:", err);
      setLoginError("Connection to auth server failed.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('eipa-user');
    setView('home');
  };

  const handleSubmitApplication = async (formData: any) => {
    if (!user) return;
    
    setIsEvaluating(true);
    const referenceNumber = `L3-${Math.floor(100000 + Math.random() * 900000)}`;
    
    try {
      const result = await evaluateInvention(
        formData.title,
        formData.description,
        formData.claims,
        formData.ipcCategory,
        user.email,
        referenceNumber,
        formData.drawings,
        formData.profilePhoto,
        formData.idPhoto,
        formData.publicationNumber,
        formData.isStartup
      );

      const appData = {
        referenceNumber,
        title: formData.title,
        applicantName: formData.inventorName,
        applicantId: formData.inventorId,
        applicantEmail: user.email,
        technicalDescription: formData.description,
        claims: formData.claims,
        ipcCategory: formData.ipcCategory,
        publicationNumber: formData.publicationNumber || 'N/A',
        wipoUrl: formData.wipoUrl || '',
        status: result.isNovel ? 'ACCEPTED' : 'REJECTED',
        isNovel: result.isNovel,
        isStartup: formData.isStartup,
        startupId: formData.startupId || 'N/A',
        rejectionReason: result.isNovel ? '' : (result.legalJustification || 'Failed novelty criteria'),
        analysisResult: result.reportText,
        legalJustification: result.legalJustification,
        provisionalCertId: result.provisionalCertId,
        confidenceScore: result.confidenceScore,
        priorArtMatches: result.priorArtMatches,
        drawingsCount: formData.drawings?.length || 0,
        hasProfilePhoto: !!formData.profilePhoto,
        hasIdPhoto: !!formData.idPhoto,
      };

      const saveResponse = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(appData),
      });

      if (!saveResponse.ok) {
        const errData = await saveResponse.json();
        throw new Error(`L³ PERSISTENCE INTERRUPT: ${errData.details || "The filing was validated but could not be logged to the official register."}`);
      }
      
      setCurrentResult({
        ...result,
        wipoUrl: formData.wipoUrl
      });
      setView('report');
      loadHistory(user.email);
    } catch (err: any) {
      console.error("L³ CORE ERROR:", err);
      alert(err.message || "L³ Critical Engine Interruption");
    } finally {
      setIsEvaluating(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-neutral-900 text-white">
        <div className="flex flex-col items-center gap-6">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          >
            <Landmark className="w-12 h-12 text-eipa-green" />
          </motion.div>
          <p className="font-mono text-xs tracking-[0.3em] uppercase animate-pulse">{t.authenticating}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#0a0a0f] text-neutral-900 dark:text-neutral-100 transition-colors duration-500">
      {/* EIPA Official Top Bar */}
      <div className="h-10 bg-neutral-100 dark:bg-neutral-900 border-b border-neutral-200 dark:border-white/5 px-6 flex items-center justify-center gap-8 text-[11px] font-bold text-neutral-600 dark:text-neutral-400 no-print">
        <button onClick={() => user ? setView('form') : setShowLogin(true)} className="hover:text-eipa-green transition-colors cursor-pointer">{t.tmApp}</button>
        <button onClick={() => setView('gazette')} className="hover:text-eipa-green transition-colors cursor-pointer">{t.ipGazette}</button>
        <button onClick={() => setView('gazette')} className="hover:text-eipa-green transition-colors cursor-pointer">{t.newsletter}</button>
        <button onClick={() => user ? setView('form') : setShowLogin(true)} className="hover:text-eipa-green transition-colors cursor-pointer">{t.copyrightForms}</button>
        <button onClick={() => user ? setView('form') : setShowLogin(true)} className="hover:text-eipa-green transition-colors cursor-pointer">{t.tmForms}</button>
        <button onClick={() => user ? setView('form') : setShowLogin(true)} className="hover:text-eipa-green transition-colors cursor-pointer">{t.patentForms}</button>
        <button onClick={() => setView('stats')} className="hover:text-eipa-green transition-colors cursor-pointer">{t.statistics}</button>
      </div>

      {/* Main Control Rail */}
      <nav className="sticky top-0 left-0 right-0 h-20 bg-white/95 dark:bg-[#0d1117]/95 backdrop-blur-md z-50 px-6 border-b border-neutral-200 dark:border-white/5 flex items-center justify-between no-print shadow-sm">
        <div className="flex items-center gap-4 cursor-pointer group" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-eipa-green flex items-center justify-center rounded-lg shadow-lg shadow-eipa-green/20">
            <Cpu className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-black text-xl tracking-tighter uppercase leading-none text-neutral-900 dark:text-white">{t.hubTitle}</h1>
              {dbStatus?.status === 'connected' ? (
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald/10 border border-emerald/20 rounded text-[7px] font-black text-emerald uppercase tracking-widest animate-pulse">
                  <div className="w-1 h-1 bg-emerald rounded-full" />
                  DB Live
                </div>
              ) : dbStatus?.status === 'error' ? (
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-red-500/10 border border-red-500/20 rounded text-[7px] font-black text-red-500 uppercase tracking-widest">
                  <div className="w-1 h-1 bg-red-500 rounded-full" />
                  DB Offline
                </div>
              ) : null}
            </div>
            <p className="text-[9px] text-neutral-500 font-mono font-bold tracking-[0.2em] uppercase mt-1">{t.hubSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-8 mr-8">
            <button onClick={() => setView('home')} className={`text-[10px] font-black uppercase tracking-widest transition-colors ${view === 'home' ? 'text-eipa-green underline decoration-2 underline-offset-8' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'}`}>Portal Home</button>
            <button onClick={() => setView('gazette')} className={`text-[10px] font-black uppercase tracking-widest transition-colors ${view === 'gazette' ? 'text-eipa-green underline decoration-2 underline-offset-8' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'}`}>IP Gazette</button>
            <button onClick={() => setView('stats')} className={`text-[10px] font-black uppercase tracking-widest transition-colors ${view === 'stats' ? 'text-eipa-green underline decoration-2 underline-offset-8' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'}`}>Statistics</button>
            {user && <button onClick={() => setView('history')} className={`text-[10px] font-black uppercase tracking-widest transition-colors ${view === 'history' ? 'text-eipa-green underline decoration-2 underline-offset-8' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'}`}>Official Register</button>}
            {user && <button onClick={() => setView('form')} className={`text-[10px] font-black uppercase tracking-widest transition-colors ${view === 'form' ? 'text-eipa-green underline decoration-2 underline-offset-8' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'}`}>New Filing</button>}
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsDark(!isDark)}
              className="p-1.5 hover:bg-neutral-100 dark:hover:bg-white/5 rounded-lg transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-emerald" /> : <Moon className="w-4 h-4 text-neutral-400" />}
            </button>
            
            <div className="flex items-center gap-1 bg-neutral-100 dark:bg-white/5 p-1 rounded-lg">
              <button 
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition-all ${lang === 'en' ? 'bg-white dark:bg-emerald text-deep-navy dark:text-white shadow-sm' : 'text-neutral-400'}`}
              >
                EN
              </button>
              <button 
                onClick={() => setLang('am')}
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition-all ${lang === 'am' ? 'bg-white dark:bg-emerald text-deep-navy dark:text-white shadow-sm' : 'text-neutral-400'}`}
              >
                አማ
              </button>
            </div>
          </div>

          {user ? (
            <div className="flex items-center gap-4 pl-4 border-l border-neutral-200 dark:border-white/10">
              <div className="hidden sm:block text-right">
                <p className="text-[10px] font-bold font-mono leading-none">{user.name || user.email.split('@')[0]}</p>
                <p className="text-[8px] text-neutral-500 font-mono mt-1 uppercase tracking-tighter">{user.email}</p>
              </div>
              <button onClick={handleLogout} className="group p-1.5 hover:bg-red-500/10 rounded-lg transition-colors">
                <LogOut className="w-4 h-4 text-neutral-400 group-hover:text-red-500" />
              </button>
            </div>
          ) : (
            <button onClick={() => setShowLogin(true)} className="bg-emerald text-white px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-deep-navy transition-all shadow-lg active:scale-95">
              {t.secureLogin}
            </button>
          )}
        </div>
      </nav>

      {/* Main Control Center */}
      <main className="pt-24 pb-20 px-6 max-w-6xl mx-auto print:pt-0 print:pb-0 print:px-0 print:max-w-none">
        <AnimatePresence mode="wait">
          {/* Public views — gazette and stats accessible without login */}
          {view === 'gazette' || view === 'stats' ? null : !user ? (            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-20 text-center max-w-2xl mx-auto"
            >
              <div className="inline-block p-6 bg-eipa-green/10 rounded-full mb-8 relative">
                <Fingerprint className="w-16 h-16 text-eipa-green" />
              </div>
              <h2 className="text-6xl font-display font-black text-neutral-900 dark:text-white mb-6 uppercase tracking-tight leading-[0.95]">
                {t.protectIntel} <br/>
                <span className="text-eipa-green">{t.secureLegacy}</span>
              </h2>
              <p className="text-xl text-neutral-500 dark:text-neutral-400 mb-12 font-medium max-w-lg mx-auto">
                {t.coreFirewall}
              </p>
              <button 
                onClick={() => setShowLogin(true)}
                className="bg-eipa-green text-white px-12 py-5 rounded-xl font-bold text-lg uppercase tracking-widest hover:scale-105 transition-all shadow-2xl shadow-eipa-green/30 flex items-center gap-4 mx-auto"
              >
                {t.secureLogin}
                <CheckCircle className="w-6 h-6" />
              </button>
              
              <div className="mt-20 grid grid-cols-3 gap-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                <div className="flex flex-col items-center gap-2">
                  <Landmark className="w-6 h-6" />
                  <span className="text-[8px] font-black uppercase tracking-widest">Federal Agency</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <ShieldCheck className="w-6 h-6" />
                  <span className="text-[8px] font-black uppercase tracking-widest">Legal Protection</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <Globe className="w-6 h-6" />
                  <span className="text-[8px] font-black uppercase tracking-widest">Global IP Standards</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-8">
              {view === 'home' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
                  {/* Service Hero */}
                  <div className="bg-white dark:bg-neutral-900 rounded-3xl overflow-hidden border border-neutral-200 dark:border-white/5 shadow-2xl flex flex-col lg:flex-row">
                    <div className="flex-1 p-12 lg:p-16 space-y-8">
                       <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-eipa-green/10 text-eipa-green rounded-full text-[10px] font-black uppercase tracking-widest">
                          <Shield className="w-3 h-3" />
                          Registration Portal Open
                        </div>
                        <h2 className="text-5xl font-display font-black text-neutral-900 dark:text-white uppercase tracking-tight leading-[0.95]">
                          {t.protectIntel} <br/>
                          <span className="text-eipa-green">{t.secureLegacy}</span>
                        </h2>
                        <p className="text-lg text-neutral-500 dark:text-neutral-400 font-medium max-w-xl">
                          {t.coreFirewall}
                        </p>
                       </div>

                       <div className="flex flex-col sm:flex-row gap-4">
                        <button 
                          onClick={() => setView('form')}
                          className="bg-eipa-green text-white px-8 py-5 rounded-xl font-bold uppercase tracking-widest hover:bg-deep-navy transition-all shadow-xl shadow-eipa-green/20 flex items-center justify-center gap-3 active:scale-95"
                        >
                          {t.startRegistration}
                          <FileText className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => setView('history')}
                          className="px-8 py-5 rounded-xl font-bold uppercase tracking-widest text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/5 transition-all text-sm flex items-center justify-center gap-3 border border-neutral-200 dark:border-white/10"
                        >
                          {t.viewHistory}
                          <History className="w-5 h-5" />
                        </button>
                       </div>
                    </div>
                    <div className="w-full lg:w-[400px] bg-neutral-50 dark:bg-white/5 border-l border-neutral-200 dark:border-white/10 p-12 flex flex-col justify-center gap-8">
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Application Stats</p>
                        <div className="flex items-end gap-2">
                           <span className="text-4xl font-display font-black text-eipa-green">{history.length}</span>
                           <span className="text-[10px] font-bold uppercase tracking-widest mb-1 opacity-50">Assets Managed</span>
                        </div>
                      </div>
                      <div className="grid gap-3">
                        <div className="p-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-100 dark:border-white/5 flex items-center gap-3">
                          <div className="w-8 h-8 bg-eipa-yellow/20 rounded flex items-center justify-center text-eipa-yellow">
                            <CheckCircle className="w-4 h-4" />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-widest">WIPO Compliant</span>
                        </div>
                        <div className="p-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-100 dark:border-white/5 flex items-center gap-3">
                          <div className="w-8 h-8 bg-eipa-red/20 rounded flex items-center justify-center text-eipa-red">
                            <CheckCircle className="w-4 h-4" />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-widest">National Shield v4</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Educational Sections inspired by EIPA */}
                  <div className="grid md:grid-cols-3 gap-12 pt-12 border-t border-neutral-200 dark:border-white/10">
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full border-4 border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-900 dark:text-white">
                          <span className="text-2xl font-bold leading-none">©</span>
                        </div>
                        <h4 className="text-lg font-black uppercase tracking-tight text-neutral-900 dark:text-white">{t.learnCopyright}</h4>
                      </div>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        {t.copyrightDesc}
                      </p>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full border-4 border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-900 dark:text-white">
                          <span className="text-xl font-black leading-none">TM</span>
                        </div>
                        <h4 className="text-lg font-black uppercase tracking-tight text-neutral-900 dark:text-white">{t.learnTM}</h4>
                      </div>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        {t.tmDesc}
                      </p>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full border-4 border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-900 dark:text-white">
                          <Landmark className="w-6 h-6" />
                        </div>
                        <h4 className="text-lg font-black uppercase tracking-tight text-neutral-900 dark:text-white">{t.learnPatent}</h4>
                      </div>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        {t.patentDesc}
                      </p>
                    </div>
                  </div>

                  {/* Secondary Services Area */}
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="p-8 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 group hover:border-eipa-green transition-all">
                      <div className="w-12 h-12 bg-neutral-100 dark:bg-white/5 rounded-lg flex items-center justify-center text-neutral-400 group-hover:text-eipa-green mb-6 transition-colors">
                        <Cpu className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold uppercase text-sm mb-2">Automated Audit</h4>
                      <p className="text-xs text-neutral-500 leading-relaxed">AI-powered preliminary evaluation for rapid legal assessment and novelty reporting.</p>
                    </div>
                    <div className="p-8 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 group hover:border-eipa-green transition-all">
                      <div className="w-12 h-12 bg-neutral-100 dark:bg-white/5 rounded-lg flex items-center justify-center text-neutral-400 group-hover:text-eipa-green mb-6 transition-colors">
                        <Fingerprint className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold uppercase text-sm mb-2">Verified Identity</h4>
                      <p className="text-xs text-neutral-500 leading-relaxed">Secure MFA and biometric verification for official government-to-citizen interactions.</p>
                    </div>
                    <div className="p-8 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 group hover:border-eipa-green transition-all">
                      <div className="w-12 h-12 bg-neutral-100 dark:bg-white/5 rounded-lg flex items-center justify-center text-neutral-400 group-hover:text-eipa-green mb-6 transition-colors">
                        <Landmark className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold uppercase text-sm mb-2">Legal Support</h4>
                      <p className="text-xs text-neutral-500 leading-relaxed">Direct access to the Ethiopian Intellectual Property legal framework and proclamations.</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {view === 'form' && (
                <div className="space-y-6 focus-target" id="submission-portal">
                  <header className="flex items-center justify-between no-print">
                    <button onClick={() => setView('home')} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-deep-navy dark:hover:text-white transition-all">
                      ← {t.returnHub}
                    </button>
                    <div className="flex items-center gap-2">
                       <span className="w-2 h-2 bg-emerald rounded-full animate-pulse" />
                       <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-neutral-400">{t.encryptionActive}</span>
                    </div>
                  </header>
                  <ApplicationForm onSubmit={handleSubmitApplication} isLoading={isEvaluating} lang={lang} />
                </div>
              )}

              {view === 'report' && currentResult && (
                <div className="space-y-6">
                  <header className="flex items-center justify-between no-print">
                    <button onClick={() => setView('home')} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-deep-navy dark:hover:text-white transition-all">
                      ← {t.returnHub}
                    </button>
                    <div className={`px-3 py-1 rounded text-[8px] font-black uppercase tracking-widest ${currentResult.isNovel ? 'bg-emerald text-white' : 'bg-red-500 text-white'}`}>
                      {currentResult.isNovel ? t.validatedNovel : t.auditRejected}
                    </div>
                  </header>
                  <ReportView 
                    report={currentResult} 
                    inventorName={history.find(h => h.referenceNumber === currentResult.referenceNumber)?.applicantName || user.name || user.email.split('@')[0]}
                    inventorId={history.find(h => h.referenceNumber === currentResult.referenceNumber)?.applicantId || ''}
                    lang={lang}
                  />
                </div>
              )}

              {view === 'history' && (                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                  <header className="flex items-center justify-between border-b dark:border-white/10 pb-6">
                    <div>
                      <button onClick={() => setView('home')} className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-deep-navy dark:hover:text-white transition-all">
                        ← {t.returnHub}
                      </button>
                      <h2 className="text-3xl font-display font-black uppercase tracking-tight mt-2 dark:text-white">{t.historyTitle}</h2>
                    </div>
                    <div className="text-right">
                       <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1">{t.authEmail}</p>
                       <p className="text-sm font-mono font-bold dark:text-white">{user.email}</p>
                    </div>
                  </header>

                  {history.length === 0 ? (
                    <div className="text-center py-32 bg-white dark:bg-white/5 rounded-2xl border-2 border-dashed border-neutral-200 dark:border-white/10">
                      <LayoutDashboard className="w-16 h-16 text-neutral-200 dark:text-white/10 mx-auto mb-4" />
                      <p className="text-neutral-400 font-bold uppercase tracking-widest text-sm">{t.emptyHistory}</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {history.map((item) => (
                        <motion.div 
                          key={item.id}
                          whileHover={{ x: 8 }}
                          onClick={() => {
                            setCurrentResult({
                              reportText: item.analysisResult,
                              isNovel: item.isNovel,
                              referenceNumber: item.referenceNumber,
                              legalJustification: item.legalJustification,
                              provisionalCertId: item.provisionalCertId,
                              confidenceScore: item.confidenceScore || 0.85,
                              priorArtMatches: item.priorArtMatches || [],
                              wipoUrl: item.wipoUrl
                            });
                            setView('report');
                          }}
                          className="bg-white dark:bg-white/5 p-6 rounded-xl border border-neutral-200 dark:border-white/10 flex items-center justify-between cursor-pointer group hover:border-emerald transition-all"
                        >
                          <div className="flex items-center gap-6">
                            <div className="text-[10px] font-mono font-black text-neutral-400 uppercase bg-neutral-100 dark:bg-white/5 px-3 py-1 rounded">
                              {item.referenceNumber}
                            </div>
                            <div>
                              <h4 className="font-bold text-deep-navy dark:text-white uppercase text-sm">{item.title}</h4>
                              <p className="text-[10px] text-neutral-400 font-mono mt-1">
                                {new Date(item.createdAt).toLocaleDateString()} • {item.isStartup ? t.startupFastTrack : t.standardFiling}
                              </p>
                            </div>
                          </div>
                          <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                            item.isNovel ? 'bg-emerald/10 text-emerald border border-emerald/30' : 'bg-red-500/10 text-red-500 border border-red-500/30'
                          }`}>
                            {item.isNovel ? t.activeProvisional : t.complianceRejected}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

            </div>
          )}

          {/* Public: IP Gazette View */}
          {view === 'gazette' && (
            <motion.div key="gazette" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
              <header className="flex items-center justify-between border-b dark:border-white/10 pb-6">
                <div>
                  <button onClick={() => setView('home')} className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-deep-navy dark:hover:text-white transition-all">
                    ← {t.returnHub}
                  </button>
                  <h2 className="text-3xl font-display font-black uppercase tracking-tight mt-2 dark:text-white flex items-center gap-3">
                    <BookOpen className="w-8 h-8 text-eipa-green" />
                    {t.ipGazette}
                  </h2>
                  <p className="text-sm text-neutral-500 mt-1">Official publication of granted IP rights and public notices</p>
                </div>
              </header>
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  { issue: 'Vol. 12 No. 4', date: 'April 2025', title: 'Patent Grants — Q1 2025', desc: 'Official gazette listing all patent grants issued in the first quarter of 2025 under Proclamation No. 123/1995.', tag: 'Patents' },
                  { issue: 'Vol. 12 No. 3', date: 'March 2025', title: 'Trademark Registrations', desc: 'New trademark registrations and renewals published for public opposition under the 60-day statutory window.', tag: 'Trademarks' },
                  { issue: 'Vol. 12 No. 2', date: 'February 2025', title: 'Copyright Notices', desc: 'Copyright registrations for literary, artistic, and software works registered with EIPA this period.', tag: 'Copyright' },
                  { issue: 'Vol. 12 No. 1', date: 'January 2025', title: 'Annual IP Statistics Report', desc: 'Comprehensive annual report on IP filings, grants, and rejections across all categories for the year 2024.', tag: 'Report' },
                  { issue: 'Vol. 11 No. 12', date: 'December 2024', title: 'Patent Grants — Q4 2024', desc: 'Official gazette listing all patent grants issued in the fourth quarter of 2024.', tag: 'Patents' },
                  { issue: 'Vol. 11 No. 11', date: 'November 2024', title: 'Industrial Design Registrations', desc: 'New industrial design registrations published for public notice and opposition.', tag: 'Designs' },
                ].map((item, i) => (
                  <div key={i} className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 p-6 hover:border-eipa-green transition-all group">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-neutral-400 font-mono">{item.issue} • {item.date}</span>
                        <h3 className="font-black uppercase text-sm mt-1 text-neutral-900 dark:text-white group-hover:text-eipa-green transition-colors">{item.title}</h3>
                      </div>
                      <span className="px-2 py-1 bg-eipa-green/10 text-eipa-green text-[9px] font-black uppercase tracking-widest rounded shrink-0 ml-3">{item.tag}</span>
                    </div>
                    <p className="text-xs text-neutral-500 leading-relaxed">{item.desc}</p>
                    <button className="mt-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-eipa-green hover:underline">
                      <FileText className="w-3 h-3" /> View Publication
                    </button>
                  </div>
                ))}
              </div>
              <div className="text-center py-8 border-t dark:border-white/10">
                <p className="text-xs text-neutral-400 font-mono">The IP Gazette is published monthly by the Ethiopian Intellectual Property Authority under Proclamation No. 123/1995</p>
              </div>
            </motion.div>
          )}

          {/* Public: Statistics View */}
          {view === 'stats' && (
            <motion.div key="stats" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
              <header className="flex items-center justify-between border-b dark:border-white/10 pb-6">
                <div>
                  <button onClick={() => setView('home')} className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-deep-navy dark:hover:text-white transition-all">
                    ← {t.returnHub}
                  </button>
                  <h2 className="text-3xl font-display font-black uppercase tracking-tight mt-2 dark:text-white flex items-center gap-3">
                    <BarChart3 className="w-8 h-8 text-eipa-green" />
                    {t.statistics}
                  </h2>
                  <p className="text-sm text-neutral-500 mt-1">National IP filing statistics and trends</p>
                </div>
              </header>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Filings 2025', value: String(1240 + history.length), delta: '+12%', color: 'text-eipa-green' },
                  { label: 'Patents Granted', value: '384', delta: '+8%', color: 'text-emerald' },
                  { label: 'Trademarks Registered', value: '612', delta: '+18%', color: 'text-eipa-yellow' },
                  { label: 'Rejection Rate', value: '24%', delta: '-3%', color: 'text-eipa-red' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 p-6">
                    <p className="text-[9px] font-black uppercase tracking-widest text-neutral-400 mb-2">{stat.label}</p>
                    <p className={`text-4xl font-display font-black ${stat.color}`}>{stat.value}</p>
                    <p className="text-[10px] font-bold text-neutral-400 mt-1">{stat.delta} vs last year</p>
                  </div>
                ))}
              </div>
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-white/5 p-8">
                <h3 className="font-black uppercase text-sm mb-6 dark:text-white">Filings by Category — 2025</h3>
                <div className="space-y-4">
                  {[
                    { label: 'Patents', count: 384, total: 1240, color: 'bg-eipa-green' },
                    { label: 'Trademarks', count: 612, total: 1240, color: 'bg-eipa-yellow' },
                    { label: 'Copyright', count: 189, total: 1240, color: 'bg-emerald' },
                    { label: 'Industrial Designs', count: 55, total: 1240, color: 'bg-eipa-red' },
                  ].map((cat, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                        <span className="text-neutral-600 dark:text-neutral-300">{cat.label}</span>
                        <span className="text-neutral-400">{cat.count} filings ({Math.round(cat.count / cat.total * 100)}%)</span>
                      </div>
                      <div className="h-2 bg-neutral-100 dark:bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${cat.count / cat.total * 100}%` }}
                          transition={{ duration: 1, delay: i * 0.1 }}
                          className={`h-full ${cat.color} rounded-full`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {user && (
                <div className="bg-eipa-green/5 border border-eipa-green/20 rounded-2xl p-6 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-eipa-green mb-1">Your Filings</p>
                    <p className="text-3xl font-display font-black text-neutral-900 dark:text-white">{history.length}</p>
                    <p className="text-xs text-neutral-500 mt-1">applications in the national register</p>
                  </div>
                  <button onClick={() => setView('history')} className="bg-eipa-green text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all">
                    View Register
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-white/10 z-40 no-print">
        <div className="flex items-center justify-around h-16">
          <button onClick={() => setView('home')} className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${view === 'home' ? 'text-eipa-green' : 'text-neutral-400'}`}>
            <Home className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Home</span>
          </button>
          <button onClick={() => setView('gazette')} className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${view === 'gazette' ? 'text-eipa-green' : 'text-neutral-400'}`}>
            <BookOpen className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Gazette</span>
          </button>
          {user ? (
            <button onClick={() => setView('form')} className="flex flex-col items-center gap-1 px-4 py-2 text-white bg-eipa-green rounded-xl -mt-4 shadow-lg shadow-eipa-green/30">
              <PlusCircle className="w-5 h-5" />
              <span className="text-[9px] font-black uppercase tracking-widest">File</span>
            </button>
          ) : (
            <button onClick={() => setShowLogin(true)} className="flex flex-col items-center gap-1 px-4 py-2 text-white bg-eipa-green rounded-xl -mt-4 shadow-lg shadow-eipa-green/30">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[9px] font-black uppercase tracking-widest">Login</span>
            </button>
          )}
          <button onClick={() => setView('stats')} className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${view === 'stats' ? 'text-eipa-green' : 'text-neutral-400'}`}>
            <BarChart3 className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Stats</span>
          </button>
          {user ? (
            <button onClick={() => setView('history')} className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${view === 'history' ? 'text-eipa-green' : 'text-neutral-400'}`}>
              <History className="w-5 h-5" />
              <span className="text-[9px] font-black uppercase tracking-widest">Register</span>
            </button>
          ) : (
            <button onClick={() => setShowLogin(true)} className="flex flex-col items-center gap-1 px-4 py-2 text-neutral-400">
              <History className="w-5 h-5" />
              <span className="text-[9px] font-black uppercase tracking-widest">Register</span>
            </button>
          )}
        </div>
      </nav>

      {/* Login Modal */}
      <AnimatePresence>
        {showLogin && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] grid place-items-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-neutral-200 dark:border-white/10"
            >
              <div className="bg-eipa-green p-6 text-white text-center">
                <Landmark className="w-10 h-10 mx-auto mb-4" />
                <h3 className="font-display font-black text-xl uppercase tracking-tight">
                  {isSignUp ? 'Apply for EIPA Access' : 'Official IP Access'}
                </h3>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest opacity-80 mt-1">Ethiopian Intellectual Property Authority</p>
              </div>
              
              <div className="flex border-b border-neutral-200 dark:border-white/5">
                <button 
                  onClick={() => setIsSignUp(false)}
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${!isSignUp ? 'text-eipa-green bg-neutral-50 dark:bg-white/5' : 'text-neutral-400'}`}
                >
                  Sign In
                </button>
                <button 
                  onClick={() => setIsSignUp(true)}
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${isSignUp ? 'text-eipa-green bg-neutral-50 dark:bg-white/5' : 'text-neutral-400'}`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleAuthAction} className="p-8 space-y-6">
                {loginError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-500 text-[10px] font-bold uppercase tracking-widest">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {loginError}
                  </div>
                )}
                
                <div className="space-y-4">
                  {isSignUp && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={loginName}
                        onChange={(e) => setLoginName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-eipa-green outline-none transition-all"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Government Email</label>
                    <input 
                      type="email" 
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@eipa.gov.et"
                      className="w-full bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-eipa-green outline-none transition-all"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Security Passcode</label>
                    <input 
                      type="password" 
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 rounded-xl px-4 py-3 font-mono text-sm focus:ring-2 focus:ring-eipa-green outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowLogin(false)}
                    className="flex-1 px-4 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isAuthLoading}
                    className="flex-[2] bg-eipa-green text-white px-4 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:brightness-110 transition-all flex items-center justify-center gap-2"
                  >
                    {isAuthLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    {isSignUp ? 'Create Account' : 'Authorize Access'}
                  </button>
                </div>
              </form>
              
              <div className="p-4 bg-neutral-50 dark:bg-white/5 border-t border-neutral-200 dark:border-white/10 text-center">
                <p className="text-[9px] text-neutral-400 font-mono italic">Access is limited to EIPA registered inventors under Proclamation 123/1995.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* L3 Engine Critical Overlay */}
      <AnimatePresence>
        {isEvaluating && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-deep-navy/95 backdrop-blur-xl z-[100] grid place-items-center text-white"
          >
            <div className="max-w-md w-full px-8 space-y-12 text-center">
              <div className="relative">
                <motion.div 
                   animate={{ rotate: 360 }}
                   transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                   className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div className="w-32 h-32 border-4 border-eipa-green/20 border-t-eipa-green rounded-full" />
                </motion.div>
                <Landmark className="w-16 h-16 text-eipa-green mx-auto relative z-10" />
              </div>
              
              <div className="space-y-4">
                <h3 className="text-2xl font-display font-black uppercase tracking-tighter">EIPA Audit Protocol Active</h3>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3 text-eipa-green font-mono text-[10px] font-bold uppercase tracking-widest animate-pulse">
                    <CheckCircle className="w-4 h-4" /> Compliance Scanner v4.1
                  </div>
                  <div className="flex items-center gap-3 text-eipa-green font-mono text-[10px] font-bold uppercase tracking-widest animate-pulse delay-75">
                    <CheckCircle className="w-4 h-4" /> Prior Art Engine (Global)
                  </div>
                  <div className="flex items-center gap-3 text-eipa-green font-mono text-[10px] font-bold uppercase tracking-widest animate-pulse delay-150">
                    <CheckCircle className="w-4 h-4" /> Legal Assessment Module
                  </div>
                </div>
              </div>
              
              <p className="text-neutral-400 font-mono text-[10px] uppercase tracking-[0.3em]">{t.evaluating}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
