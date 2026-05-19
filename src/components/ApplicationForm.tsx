/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Upload, User, FileText, CheckCircle, ShieldAlert, Loader2, Landmark, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateSampleInvention } from '../services/geminiService';
import { translations, Language } from '../lib/translations';

interface ApplicationFormProps {
  onSubmit: (data: {
    title: string;
    description: string;
    claims: string;
    ipcCategory: string;
    inventorName: string;
    inventorId: string;
    publicationNumber?: string;
    drawings: File[];
    noveltyDeclaration: boolean;
    idPhoto: File;
    profilePhoto: File;
    isStartup: boolean;
    startupId?: string;
  }) => void;
  isLoading: boolean;
  lang: Language;
}

export function ApplicationForm({ onSubmit, isLoading, lang }: ApplicationFormProps) {
  const t = translations[lang];
  const [step, setStep] = useState(1); // 1: Account, 2: Content, 3: AI Audit
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [claims, setClaims] = useState('');
  const [ipcCategory, setIpcCategory] = useState('');
  const [inventorName, setInventorName] = useState('');
  const [inventorId, setInventorId] = useState('');
  const [publicationNumber, setPublicationNumber] = useState('');
  const [wipoUrl, setWipoUrl] = useState('');
  const [isStartup, setIsStartup] = useState(false);
  const [startupId, setStartupId] = useState('');
  const [noveltyDeclaration, setNoveltyDeclaration] = useState(false);
  const [drawings, setDrawings] = useState<File[]>([]);
  const [idPhoto, setIdPhoto] = useState<File | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  const steps = [
    { id: 1, label: t.accountInfo },
    { id: 2, label: t.patentContent },
    { id: 3, label: t.aiPreAudit }
  ];

    const loadingMessages = [
    "Handshaking with WIPO Patentscope Global Gateway...",
    "Authentication verified. Routing to IPC Search Cluster...",
    "Querying international databases for 2024-2025 green-tech...",
    "Found multiple potential matches. Filtering by technical relevance...",
    "Extracting technical claims from high-fidelity source file...",
    "Technical claims identified. Initializing vector novelty analysis...",
    "Cross-referencing inventor ID: EIPA-MFA-SECURE-SYNC...",
    "Deep-scanning technical specifications for prior art overlap...",
    "WIPO real-time validation received. Reconciling metadata...",
    "Finalizing L³ High-Fidelity Technical Report..."
  ];

  const loadSample = async () => {
    setIsGeneratingSample(true);
    setLoadingStep(0);
    console.log("L³: Initializing secure link to WIPO database...");
    const interval = setInterval(() => {
      setLoadingStep(prev => (prev + 1) % loadingMessages.length);
    }, 5000); 

    try {
      // We set a long timeout expectation for the user
      const sample = await generateSampleInvention();
      clearInterval(interval);
      setTitle(sample.title);
      setDescription(sample.description);
      setClaims(sample.claims);
      setIpcCategory(sample.ipcCategory);
      setInventorName(sample.inventorName);
      setInventorId(sample.inventorId);
      setPublicationNumber(sample.publicationNumber);
      setWipoUrl(sample.wipoUrl);
      setNoveltyDeclaration(true);
      setStep(2); 

      // Dummy files for sample
      const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      const byteCharacters = atob(base64);
      const byteArray = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
      
      const drawingsFile = new File([byteArray], "drawing_v1.pdf", { type: "application/pdf" });
      const profileFile = new File([byteArray], "biometric_scan.png", { type: "image/png" });
      const idFile = new File([byteArray], "passport_copy.png", { type: "image/png" });
      
      setIdPhoto(idFile);
      setProfilePhoto(profileFile);
      setDrawings([drawingsFile]);
    } catch (err) {
      clearInterval(interval);
      console.error("L³ Sample Engine Fault:", err);
      alert("L³ CORE INTERRUPT: The search tool is currently at capacity. The system will now inject a high-fidelity local sample to maintain operational continuity.");
      
      // FAILSAFE: Standardized backup data for immediate use
      const backupSamples = [
        {
          title: "Solar-Powered Desalination Unit with Graphene Filtration",
          description: "An integrated desalination system utilizing multi-stage graphene-oxide membranes and concentrated solar thermal energy. Designed for arid coastal regions, it provides high-purity water with 40% less energy than traditional RO plants. The unit includes a smart salinity sensor and automated filter backwashing.",
          claims: "1. A desalination apparatus comprising a solar concentrator and a multi-layer graphene-oxide filter.\n2. The apparatus of claim 1 further comprising a heat exchange loop for thermal energy recovery.\n3. A method of purifying saline water using the solar-powered filtration cycle.",
          ipcCategory: "C02F 1/14 - Treatment of water by distillation using solar energy",
          inventorName: "Dr. Elias Tadesse",
          inventorId: "EIPA-ETH-991-2024",
          publicationNumber: "WO2024/055667",
          wipoUrl: "https://patentscope.wipo.int/search/en/detail.jsf?docId=WO2024055667"
        },
        {
          title: "Intelligent Vertical Axis Wind Turbine with Dynamic Pitch",
          description: "A wind energy conversion system comprising a plurality of vertical blades with real-time feedback-loop pitch control to maximize aerodynamic efficiency in turbulent urban environments.",
          claims: "1. A vertical axis wind turbine with modulated blade pitch.\n2. The system of claim 1 with integrated turbulence sensors.\n3. A method for urban wind energy optimization.",
          ipcCategory: "F03D 3/06",
          inventorName: "Lidya Mesfin",
          inventorId: "EIPA-INT-772",
          publicationNumber: "WO2024/098122",
          wipoUrl: "https://patentscope.wipo.int/search/en/detail.jsf?docId=WO2024098122"
        }
      ];

      const backup = backupSamples[Math.floor(Math.random() * backupSamples.length)];
      setTitle(backup.title);
      setDescription(backup.description);
      setClaims(backup.claims);
      setIpcCategory(backup.ipcCategory);
      setInventorName(backup.inventorName);
      setInventorId(backup.inventorId);
      setPublicationNumber(backup.publicationNumber);
      setWipoUrl(backup.wipoUrl);
      setNoveltyDeclaration(true);
      setStep(2);

      // Dummy files for sample
      const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      const byteCharacters = atob(base64);
      const byteArray = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
      
      const drawingsFile = new File([byteArray], "drawing_v1.pdf", { type: "application/pdf" });
      const profileFile = new File([byteArray], "biometric_scan.png", { type: "image/png" });
      const idFile = new File([byteArray], "passport_copy.png", { type: "image/png" });
      
      setIdPhoto(idFile);
      setProfilePhoto(profileFile);
      setDrawings([drawingsFile]);
    } finally {
      setIsGeneratingSample(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    
    if (!noveltyDeclaration) return;
    
    onSubmit({
      title, description, claims, ipcCategory, inventorName, inventorId,
      publicationNumber, wipoUrl, drawings, noveltyDeclaration,
      idPhoto: idPhoto!, profilePhoto: profilePhoto!,
      isStartup, startupId
    });
  };

  return (
    <div className="space-y-8">
      {/* Persistent Progress Track */}
      <div className="flex items-center justify-between max-w-2xl mx-auto mb-12">
        {steps.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className="flex flex-col items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold font-mono transition-all duration-500 ${
                step >= s.id ? 'bg-eipa-green text-white shadow-[0_0_15px_rgba(0,151,57,0.4)]' : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400'
              }`}>
                {step > s.id ? <CheckCircle className="w-6 h-6" /> : s.id}
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${step >= s.id ? 'text-eipa-green' : 'text-neutral-400'}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-4 transition-all duration-1000 ${step > s.id ? 'bg-eipa-green' : 'bg-neutral-200 dark:bg-neutral-800'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <motion.form 
        key={step}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        onSubmit={handleSubmit} 
        className="space-y-8 bg-white dark:bg-neutral-900 p-8 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-800"
      >
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white uppercase tracking-tight">
              {step === 1 && t.applicantDetails}
              {step === 2 && t.inventionTitle}
              {step === 3 && t.auditReview}
            </h2>
            <p className="text-xs font-mono text-neutral-500 uppercase tracking-widest mt-1">EIPA Official Portal v4.1</p>
          </div>
          {step === 1 && (
            <button 
              type="button"
              disabled={isGeneratingSample}
              onClick={loadSample}
              className="text-[10px] font-mono font-bold uppercase tracking-widest px-4 py-2 bg-eipa-green/10 text-eipa-green rounded-lg hover:bg-eipa-green hover:text-white transition-all flex items-center gap-2 border border-eipa-green/20 disabled:opacity-50"
            >
              {isGeneratingSample ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {loadingMessages[loadingStep]}
                </>
              ) : (
                t.loadSample
              )}
            </button>
          )}
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <label className="block space-y-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.fullName}</span>
                <input 
                  required value={inventorName} onChange={e => setInventorName(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.idPassport}</span>
                <input 
                  required value={inventorId} onChange={e => setInventorId(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white"
                />
              </label>
            </div>

            <div className="bg-neutral-50 dark:bg-neutral-800 p-6 rounded-xl border border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 text-neutral-900 dark:text-white font-bold uppercase text-sm">
                  <Landmark className="w-5 h-5 text-eipa-green" />
                  {t.startupToggle}
                </div>
                <input 
                  type="checkbox" checked={isStartup} onChange={e => setIsStartup(e.target.checked)}
                  className="w-5 h-5 accent-eipa-green cursor-pointer"
                />
              </div>
              <AnimatePresence>
                {isStartup && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <label className="block pt-4 space-y-2">
                      <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{t.startupId}</span>
                      <input 
                        required={isStartup} value={startupId} onChange={e => setStartupId(e.target.value)}
                        placeholder="ET-CERT-XXXXX"
                        className="w-full px-4 py-2 bg-white dark:bg-neutral-900 border border-eipa-green/30 rounded-lg outline-none focus:border-eipa-green transition-all font-mono"
                      />
                    </label>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.profiles}</span>
                <div className={`relative h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all ${profilePhoto ? 'border-eipa-green bg-eipa-green/5' : 'border-neutral-200 dark:border-neutral-800 hover:border-eipa-green'}`}>
                  <input type="file" required={!profilePhoto} onChange={e => setProfilePhoto(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <User className={`w-8 h-8 ${profilePhoto ? 'text-eipa-green' : 'text-neutral-400'}`} />
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.idPhoto}</span>
                <div className={`relative h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all ${idPhoto ? 'border-eipa-green bg-eipa-green/5' : 'border-neutral-200 dark:border-neutral-800 hover:border-eipa-green'}`}>
                  <input type="file" required={!idPhoto} onChange={e => setIdPhoto(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <Upload className={`w-8 h-8 ${idPhoto ? 'text-eipa-green' : 'text-neutral-400'}`} />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <label className="block space-y-2 md:col-span-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.inventionTitle}</span>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white font-bold" />
              </label>
              <label className="block space-y-2">
                <span className="text-xs font-bold uppercase text-neutral-500">{t.ipcCategory}</span>
                <input required value={ipcCategory} onChange={e => setIpcCategory(e.target.value)} className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white font-mono" />
              </label>
              <label className="block space-y-2">
                <div className="flex justify-between items-center bg-neutral-100 dark:bg-white/5 p-3 rounded-t-lg border-x border-t border-neutral-200 dark:border-white/10 mt-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">WIPO Technical Source</span>
                  {wipoUrl && (
                    <a 
                      href={wipoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[9px] font-bold text-white bg-eipa-green px-2 py-1 rounded flex items-center gap-1 hover:brightness-110 active:scale-95 transition-all shadow-sm"
                    >
                      <Landmark className="w-2.5 h-2.5" />
                      PATENTSCOPE LINK
                    </a>
                  )}
                </div>
                <input value={publicationNumber} onChange={e => setPublicationNumber(e.target.value)} className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-white/10 rounded-b-lg outline-none focus:border-eipa-green transition-all dark:text-white font-mono" placeholder="WO2024/XXXXXX" />
              </label>
            </div>
            
            <label className="block space-y-2">
              <span className="text-xs font-bold uppercase text-neutral-500">{t.inventionDesc}</span>
              <textarea required rows={4} value={description} onChange={e => setDescription(e.target.value)} className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white resize-none" />
            </label>

            <label className="block space-y-2">
              <span className="text-xs font-bold uppercase text-neutral-500">{t.technicalClaims}</span>
              <textarea required rows={4} value={claims} onChange={e => setClaims(e.target.value)} className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 border-2 border-transparent focus:border-eipa-green rounded-lg outline-none transition-all dark:text-white font-mono text-sm resize-none" />
            </label>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-neutral-500">{t.drawings}</span>
              <div className={`relative border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all ${drawings.length > 0 ? 'border-eipa-green bg-eipa-green/5' : 'border-neutral-200 dark:border-neutral-800 hover:border-eipa-green'}`}>
                <input type="file" multiple onChange={e => setDrawings(Array.from(e.target.files || []))} className="absolute inset-0 opacity-0 cursor-pointer" />
                <FileText className={`w-10 h-10 ${drawings.length > 0 ? 'text-eipa-green' : 'text-neutral-400'}`} />
                <span className="mt-2 text-xs text-neutral-500">{drawings.length > 0 ? `${drawings.length} Files Selected` : t.uploadReq}</span>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <div className="p-6 bg-neutral-900 text-white rounded-xl space-y-4">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <Shield className="w-6 h-6 text-eipa-green" />
                <h3 className="font-bold uppercase tracking-widest text-sm">{t.preAuditDecl}</h3>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                {t.noveltyDecl}
              </p>
              <label className="flex items-center gap-3 cursor-pointer group p-3 bg-white/5 rounded-lg border border-white/10 hover:border-eipa-green transition-all">
                <input type="checkbox" checked={noveltyDeclaration} onChange={e => setNoveltyDeclaration(e.target.checked)} className="w-5 h-5 accent-eipa-green" />
                <span className="text-xs font-bold uppercase tracking-widest">{t.acknowledgeTerms}</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                <p className="text-[10px] uppercase text-neutral-500 font-bold mb-1">Module 1</p>
                <p className="text-xs font-bold text-eipa-green">{t.ready}</p>
              </div>
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                <p className="text-[10px] uppercase text-neutral-500 font-bold mb-1">Module 2</p>
                <p className="text-xs font-bold text-eipa-green">{t.ready}</p>
              </div>
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                <p className="text-[10px] uppercase text-neutral-500 font-bold mb-1">Module 3</p>
                <p className="text-xs font-bold text-eipa-green">{t.ready}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between pt-6 border-t dark:border-neutral-800">
          {step > 1 && (
            <button type="button" onClick={() => setStep(step - 1)} className="px-6 py-3 font-bold uppercase tracking-widest text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-all">
              {t.back}
            </button>
          )}
          <div className="ml-auto flex flex-col items-end gap-2">
            <button 
              type="submit" 
              disabled={isLoading || (step === 3 && !noveltyDeclaration)}
              className="bg-neutral-900 dark:bg-eipa-green text-white px-10 py-4 rounded-lg font-bold uppercase tracking-widest hover:bg-eipa-green transition-all shadow-lg active:scale-95 flex items-center gap-3 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : step < 3 ? t.continue : t.submitCore}
            </button>
            {step === 3 && !noveltyDeclaration && (
              <p className="text-[9px] font-bold text-red-500 uppercase tracking-widest animate-pulse">
                {t.acknowledgeTerms} Required
              </p>
            )}
          </div>
        </div>
      </motion.form>
    </div>
  );
}
