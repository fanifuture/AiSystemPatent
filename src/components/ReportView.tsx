import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { 
  CheckCircle, 
  ShieldAlert, 
  ShieldCheck, 
  Printer, 
  Download, 
  Globe, 
  Search,
  Loader2
} from 'lucide-react';
import { translations, Language } from '../lib/translations';
import { EvaluationResult } from '../services/geminiService';

interface ReportViewProps {
  report: EvaluationResult;
  inventorName: string;
  inventorId: string;
  lang: Language;
}

export function ReportView({ report, inventorName, inventorId, lang }: ReportViewProps) {
  const t = translations[lang];
  const [showCertificate, setShowCertificate] = useState(report.isNovel);
  const [isExporting, setIsExporting] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    const element = document.getElementById('report-document');
    if (!element) return;

    try {
      setIsExporting(true);
      
      // Select the active document view
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#0a0a0f' : '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`EIPA-${report.isNovel ? 'CERTIFICATE' : 'AUDIT'}-${report.referenceNumber}.pdf`);
    } catch (err) {
      console.error("PDF Generation Error:", err);
      // Fallback
      window.print();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex justify-between items-center bg-white dark:bg-neutral-900 p-4 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-800 sticky top-4 z-50 transition-colors no-print">
        <div className="flex gap-2">
          {report.isNovel && (
            <button 
              onClick={() => setShowCertificate(!showCertificate)}
              className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                showCertificate ? 'bg-eipa-green text-white shadow-[0_0_15px_rgba(0,151,57,0.3)]' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {showCertificate ? t.viewAuditReport : t.viewProvisionalCert}
            </button>
          )}
        </div>
        <div className="flex gap-4">
          <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all text-xs font-bold uppercase tracking-widest">
            <Printer className="w-4 h-4" />
            {t.print}
          </button>
          <button 
            onClick={handleDownloadPdf} 
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-900 dark:bg-eipa-green text-white rounded-lg hover:bg-eipa-green transition-all text-xs font-bold uppercase tracking-widest shadow-lg disabled:opacity-50 disabled:cursor-wait"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {t.savePdf}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showCertificate && report.isNovel ? (
          <motion.div 
            key="certificate"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            id="report-document"
            className="relative bg-white dark:bg-neutral-900 border-[12px] border-eipa-green p-12 rounded-lg shadow-2xl overflow-hidden transition-colors"
          >
            {/* Certificate Background Elements */}
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <ShieldCheck className="w-64 h-64 text-eipa-green" />
            </div>
            
            <div className="relative z-10 text-center space-y-8">
              <div className="flex flex-col items-center">
                <div className="bg-eipa-green text-white p-4 rounded-full mb-6 shadow-xl">
                  <ShieldCheck className="w-12 h-12" />
                </div>
                <h1 className="text-4xl font-display font-black text-neutral-900 dark:text-white uppercase tracking-tighter leading-none mb-2">
                  {t.title}
                </h1>
                <p className="text-eipa-green font-mono font-bold uppercase tracking-[0.3em] text-xs">
                  {t.subtitle}
                </p>
              </div>

              <div className="w-32 h-1 bg-eipa-green/20 mx-auto" />

              <div className="space-y-4">
                <p className="text-neutral-500 uppercase tracking-widest text-[10px] font-bold">{t.certifies}</p>
                <div className="space-y-1">
                  <p className="text-3xl font-display font-bold text-neutral-900 dark:text-white underline decoration-eipa-green/30 decoration-4 underline-offset-8 uppercase">{inventorName}</p>
                  <p className="text-xs font-mono text-neutral-400">National ID: {inventorId}</p>
                </div>
              </div>

              <div className="max-w-xl mx-auto py-8">
                <p className="text-sm dark:text-neutral-300 leading-relaxed italic">
                  {t.successProtocol}
                </p>
              </div>

                <div className="grid grid-cols-2 gap-8 text-left max-w-lg mx-auto bg-neutral-50 dark:bg-neutral-800 p-6 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <div>
                    <p className="text-[10px] uppercase text-neutral-400 font-bold mb-1">{t.protectionId}</p>
                    <p className="text-sm font-mono font-bold text-eipa-green uppercase">{report.provisionalCertId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-neutral-400 font-bold mb-1">{t.issueDate}</p>
                    <p className="text-sm font-mono font-bold text-neutral-900 dark:text-white">{new Date().toLocaleDateString()}</p>
                  </div>
                  {report.wipoUrl && (
                    <div className="col-span-2 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                      <p className="text-[10px] uppercase text-neutral-400 font-bold mb-1">WIPO Source Reference</p>
                      <a 
                        href={report.wipoUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs font-mono font-bold text-eipa-green hover:underline break-all"
                      >
                        {report.wipoUrl}
                      </a>
                    </div>
                  )}
                  <div className="col-span-2 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                    <p className="text-[10px] uppercase text-neutral-400 font-bold mb-1">{t.complianceEngine}</p>
                    <p className="text-[10px] font-mono font-bold text-neutral-600 dark:text-neutral-400">EIPA ENGINE v4.1 / NATIONAL-SHIELD</p>
                  </div>
                </div>

              <div className="pt-12 text-[10px] text-neutral-400 font-mono flex items-center justify-center gap-4">
                <span className="w-12 h-[1px] bg-neutral-200 dark:bg-neutral-800" />
                {t.officialSealPending}
                <span className="w-12 h-[1px] bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            id="report-document"
            className="flex flex-col md:flex-row gap-8"
          >
            <div className="flex-1 space-y-8 text-left">
              {/* Audit Header */}
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-8 rounded-xl shadow-sm transition-colors">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${report.isNovel ? 'bg-emerald text-white' : 'bg-red-500 text-white'}`}>
                      {report.isNovel ? <CheckCircle className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold uppercase tracking-widest text-deep-navy dark:text-white">{t.evaluationReport}</h2>
                      <p className="text-[10px] font-mono text-neutral-500 uppercase">{t.auditRef}: {report.referenceNumber}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-neutral-400 font-bold mb-1">{t.confidenceScore}</p>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${report.confidenceScore * 100}%` }}
                          className={`h-full ${report.isNovel ? 'bg-emerald' : 'bg-red-500'}`}
                        />
                      </div>
                      <span className="text-xs font-mono font-bold dark:text-white">{(report.confidenceScore * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </div>

                <div className="prose dark:prose-invert max-w-none">
                  <div className="p-6 bg-neutral-50 dark:bg-neutral-800 rounded-xl font-mono text-[11px] leading-relaxed whitespace-pre-wrap border border-neutral-200 dark:border-neutral-700 dark:text-neutral-300">
                    {report.reportText}
                  </div>
                </div>
              </div>

              {/* Justification */}
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-8 rounded-xl shadow-sm transition-colors">
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-4">{t.legalComplianceInsight}</h3>
                <p className="text-sm dark:text-neutral-300 leading-relaxed font-display font-medium">
                  {report.legalJustification}
                </p>
              </div>
            </div>

            {/* Sidebar with Prior Art */}
            <div className="w-full md:w-80 space-y-6 text-left">
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 rounded-xl shadow-sm transition-colors">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-4 flex items-center gap-2">
                  <Globe className="w-3 h-3 text-emerald" />
                  {t.priorArtMatrix}
                </h3>
                <div className="space-y-4">
                  {report.priorArtMatches.length > 0 ? (
                    report.priorArtMatches.map((match, i) => (
                      <div key={i} className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg border border-neutral-100 dark:border-neutral-700 group hover:border-emerald transition-all">
                        <p className="text-[10px] font-bold text-deep-navy dark:text-white uppercase mb-1 line-clamp-2">{match.title}</p>
                        <p className="text-[9px] text-neutral-500 dark:text-neutral-400 mb-2">{match.overlap}</p>
                        <a 
                          href={`https://www.google.com/search?q=${encodeURIComponent(match.title)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[8px] font-mono font-bold text-emerald uppercase group-hover:underline"
                        >
                          {t.verifySource} →
                        </a>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6">
                      <Search className="w-8 h-8 text-neutral-200 mx-auto mb-2" />
                      <p className="text-[10px] uppercase text-neutral-400 font-bold">{t.noCriticalMatches}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-neutral-900 p-6 rounded-xl text-white shadow-xl">
                <h3 className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-4">{t.sovereignData}</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-widest">{t.privacyGuard}</span>
                    <CheckCircle className="w-3 h-3 text-eipa-green shadow-[0_0_8px_rgba(0,151,57,0.5)]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-widest">{t.noveltyCheck}</span>
                    <CheckCircle className="w-3 h-3 text-eipa-green shadow-[0_0_8px_rgba(0,151,57,0.5)]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-widest">{t.eipaValidation}</span>
                    <CheckCircle className="w-3 h-3 text-eipa-green shadow-[0_0_88px_rgba(0,151,57,0.5)]" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
