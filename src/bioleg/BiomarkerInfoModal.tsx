import React, { useCallback } from 'react';
import { Info, X, CheckCircle2, AlertTriangle, Sparkles, BookOpen, Clock, Activity } from 'lucide-react';
import { getBiomarkerClinicalInfo } from './clinicalData';
import { t } from '../i18n';

function getDomainColor(domainCode?: string): string {
  const domainColors: Record<string, string> = {
    // CBMI domains
    IR: '220,38,38',        // red-600
    MCDR: '168,85,247',     // violet-500
    BTR: '59,130,246',      // blue-500
    CMR: '234,88,12',       // orange-600
    NVFR: '6,182,212',      // cyan-500
    // CBLAI domains
    IRF: '220,38,38',       // red-600
    AVF: '236,72,153',      // pink-600
    PNF: '99,102,241',      // indigo-500
    CMF: '234,88,12',       // orange-600
    MHF: '168,85,247',      // violet-500
    BHF: '59,130,246',      // blue-500
    RFF: '6,182,212',       // cyan-500
    // Legacy simplified model domains
    MOB: '0,107,95',
    STR: '0,54,65',
    FUN: '14,122,233',
    SYM: '13,74,84',
  };
  return domainCode ? (domainColors[domainCode] || '13,74,84') : '13,74,84';
}

interface BiomarkerInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  biomarkerId: string;
  domainCode?: string;
  domainName?: string;
  currentValue?: number;
  absZ?: number;
  lang?: string;
}

export function BiomarkerInfoModal({
  isOpen,
  onClose,
  biomarkerId,
  domainCode,
  domainName,
  currentValue,
  absZ,
  lang = 'en',
}: BiomarkerInfoModalProps) {
  if (!isOpen) return null;

  const info = getBiomarkerClinicalInfo(biomarkerId);

  // Severity color mapping consistent with the clock gauge
  const severityColor = (() => {
    if (!absZ && absZ !== 0) return '#003641';
    if (absZ <= 1.0) return '#006b5f';
    if (absZ <= 2.0) return '#f59e0b';
    if (absZ <= 3.0) return '#0ea5e9';
    if (absZ <= 5.0) return '#f97316';
    return '#dc2626';
  })();

  const severityLabel = (() => {
    if (!absZ && absZ !== 0) return 'Reading';
    if (absZ <= 1.0) return 'Normal';
    if (absZ <= 2.0) return 'Mild';
    if (absZ <= 3.0) return 'Moderate';
    if (absZ <= 5.0) return 'Severe';
    return 'Very Severe';
  })();

  const handleClose = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onClose();
  }, [onClose]);

  const handleBackdropClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);

  return (
    <div
      className="glass-backdrop"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={`${t(lang, 'biomarkerDetails')}: ${info.title}`}
    >
      <div className="glass-card-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="glass-close-btn"
          onClick={handleClose}
          aria-label={t(lang, 'closeBiomarkerDetails')}
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        {/* Header Band */}
        <div className="modal-section-header"
             style={{ background: `rgba(${getDomainColor(domainCode)}, 0.10)`, color: '#003641', border: `1px solid rgba(${getDomainColor(domainCode)}, 0.25)` }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center"
               style={{ background: 'rgba(255,255,255,0.55)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.6)' }}>
            <Info size={16} strokeWidth={2} />
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{domainCode} · {domainName || info.category}</div>
            <div className="text-base font-black leading-tight">{info.title}</div>
          </div>
          <div className="ml-auto shrink-0">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black border opacity-90`} style={{ borderColor: severityColor, color: severityColor, backgroundColor: `${severityColor}15` }}>
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: severityColor }} />
              {severityLabel} |Z| {absZ?.toFixed(2) ?? '—'}
            </span>
          </div>
        </div>

        {/* Active value strip */}
        {currentValue !== undefined && currentValue !== null && (
          <div className="flex items-center justify-between gap-3 mb-4 p-3 rounded-2xl bg-[#faf8ff]/60 border border-white/70">
            <div>
              <div className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">{t(lang, 'currentValue')}</div>
              <div className="text-xl font-black text-on-surface font-mono">{currentValue} {info.unit}</div>
            </div>
            <div className="h-5 w-0.5 bg-[#c0c8cb]/40 self-stretch" />
            <div className="text-right">
              <div className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">{t(lang, 'referenceRange')}</div>
              <div className="text-sm font-mono font-bold text-on-surface">{info.refRange}</div>
            </div>
          </div>
        )}

        {/* Grade-5 Analogy Box */}
        <div className="p-4 rounded-2xl mb-4 border border-amber-100 bg-amber-50/50">
          <div className="flex items-start gap-2 mb-2">
            <Sparkles size={16} strokeWidth={2} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs font-black text-amber-900 uppercase tracking-wider">{t(lang, 'plainAnalogy')}</div>
          </div>
          <p className="text-sm text-amber-900/90 font-medium leading-relaxed italic">
            “{info.importance.grade5Analogy}”
          </p>
        </div>

        {/* Importance Section */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen size={16} strokeWidth={2} className="text-primary" />
            <h3 className="text-sm font-black text-on-surface uppercase tracking-wider letter-spacing-tight">{t(lang, 'whyMarkerMatters')}</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 text-sm leading-relaxed text-on-surface-variant">
            <div className="flex gap-2">
              <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-black">1</span>
              <div>
                <div className="text-xs font-semibold text-on-surface uppercase tracking-wider mb-0.5">{t(lang, 'whatItMeasuresLabel')}</div>
                <p className="text-sm text-on-surface-variant leading-relaxed">{info.importance.whatItMeasures}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-black">2</span>
              <div>
                <div className="text-xs font-semibold text-on-surface uppercase tracking-wider mb-0.5">{t(lang, 'whyLegAgeLabel')}</div>
                <p className="text-sm text-on-surface-variant leading-relaxed">{info.importance.whyItMatters}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Physical Symptoms Section */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} strokeWidth={2} className="text-rose-600" />
            <h3 className="text-sm font-black text-on-surface uppercase tracking-wider letter-spacing-tight">{t(lang, 'physicalSymptomsLabel')}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.physicalSymptoms.map((symptom, idx) => (
              <span key={idx} className="px-2.5 py-1 rounded-lg border border-rose-100 bg-rose-50/60 text-rose-800 text-[11px] font-semibold whitespace-nowrap">
                • {symptom}
              </span>
            ))}
          </div>
        </div>

        {/* How to Improve Section */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 size={16} strokeWidth={2} className="text-emerald-600" />
            <h3 className="text-sm font-black text-on-surface uppercase tracking-wider letter-spacing-tight">{t(lang, 'recommendedActions')}</h3>
          </div>
          <div className="space-y-2">
            {info.howToImprove.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-[10px] font-black flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-sm text-on-surface-variant leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Baseline strip */}
        <div className="mt-5 pt-4 border-t border-white/80 rounded-2xl p-3.5 bg-white/50 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            <span>{t(lang, 'biomarkerIdLabel')}</span>
            <span>{t(lang, 'clinicalCategory')}</span>
            <span>{t(lang, 'lastRead')}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm font-mono font-bold text-on-surface">
            <span>{info.tag}</span>
            <span>{info.category}</span>
            <span>{t(lang, 'justNow')}</span>
          </div>
          <p className="mt-3 text-[10px] text-on-surface-variant/70 leading-relaxed">
            {t(lang, 'modalFooter')}
          </p>
        </div>
      </div>
    </div>
  );
}