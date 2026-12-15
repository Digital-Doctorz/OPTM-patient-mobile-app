import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { RefreshCw, CheckCircle2, Search, Filter, X, Activity } from 'lucide-react';
import { calculateModelResults, calculateZScore, SEVERITY_COLORS } from './calculator';
import { MODELS, getModelById } from './models';
import { t } from '../i18n';

function Icon({ name, size = 20, fill = 0, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: `'FILL' ${fill}, 'wght' 400, 'GRAD' 0, 'opsz' ${size}`, fontSize: size, lineHeight: 1 }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

/**
 * BioLegEditPanel — A dropdown edit panel that slides down below the BioLeg clock.
 * Lets the user manually adjust chronological age and biomarker slider values,
 * then apply changes to recalculate the biological age clock.
 * Persists all changes to localStorage via savePatientData.
 */
export function BioLegEditPanel({
  isOpen,
  onClose,
  data,
  onUpdateData,
  activeModel,
  lang = 'en',
}) {
  const [open, setOpen] = useState(isOpen);
  const [chronoAge, setChronoAge] = useState(data.chronoAge);
  const [biomarkerValues, setBiomarkerValues] = useState(() => {
    const map = {};
    (data.biomarkerValues || []).forEach((b) => { map[b.id] = Number(b.value); });
    return map;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDomain, setFilterDomain] = useState('ALL');
  const [savedToast, setSavedToast] = useState(false);
  const [modelId, setModelId] = useState(activeModel.id);

  // Whenever the panel opens or props change, re-sync internal state from data so values always display correctly
  useEffect(() => {
    if (!isOpen) return;
    setChronoAge(data.chronoAge);
    const map = {};
    (data.biomarkerValues || []).forEach((b) => { map[b.id] = Number(b.value); });
    setBiomarkerValues(map);
    setModelId(activeModel.id);
    setSearchQuery('');
    setFilterDomain('ALL');
    setSavedToast(false);
  }, [data, activeModel, isOpen]);

  const model = useMemo(() => getModelById(modelId), [modelId]);

  // Recalculate results whenever inputs change (live preview)
  const calcResult = useMemo(() => {
    if (!model) return null;
    return calculateModelResults(model, biomarkerValues, chronoAge, 1.0);
  }, [model, biomarkerValues, chronoAge]);

  const domains = useMemo(() => {
    if (!model) return [];
    return model.domains.map((dom) => {
      if (filterDomain !== 'ALL' && dom.code !== filterDomain) return null;
      const q = searchQuery.trim().toLowerCase();
      const filteredBms = dom.bms.filter((b) => {
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q) ||
          dom.code.toLowerCase().includes(q) ||
          dom.name.toLowerCase().includes(q)
        );
      });
      if (filteredBms.length === 0) return null;
      return { ...dom, bms: filteredBms };
    }).filter(Boolean);
  }, [model, filterDomain, searchQuery]);

  const handleClose = useCallback(() => {
    setOpen(false);
    onClose();
  }, [onClose]);

  const handleChronoChange = useCallback((val) => {
    const n = Math.max(18, Math.min(120, Number(val) || 18));
    setChronoAge(n);
  }, []);

  const handleBmChange = useCallback((bmId, val) => {
    setBiomarkerValues((prev) => ({ ...prev, [bmId]: val }));
  }, []);

  const handleApply = useCallback(() => {
    const nextBiomarkers = (data.biomarkerValues || []).map((b) => ({
      ...b,
      value: biomarkerValues[b.id] !== undefined ? biomarkerValues[b.id] : b.value,
    }));

    onUpdateData({
      chronoAge,
      biomarkerValues: nextBiomarkers,
      activeModelId: modelId, // sync the model selected in the edit panel
    });

    // The main App's auto-save effect will persist to localStorage
    // with the recalculated bioAge after the state update completes.

    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
    setTimeout(() => { setOpen(false); onClose(); }, 2200);
  }, [data, chronoAge, biomarkerValues, modelId, onUpdateData]);

  const handleResetDefaults = useCallback(() => {
    const modelDefaults = model ? model.domains.flatMap((d) => d.bms.map((b) => ({ id: b.id, value: b.presetMrBose }))) : [];
    const nextMap = {};
    modelDefaults.forEach((b) => { nextMap[b.id] = b.value; });
    setBiomarkerValues(nextMap);
    setChronoAge(data.chronoAge);
  }, [model, data.chronoAge]);

  const handleLoadBenchmark = useCallback(() => {
    if (!model) return;
    const nextMap = {};
    model.domains.forEach((d) => {
      d.bms.forEach((b) => { nextMap[b.id] = b.presetMrBose; });
    });
    setBiomarkerValues(nextMap);
    setChronoAge(65);
  }, [model]);

  const handleLoadHealthy = useCallback(() => {
    if (!model) return;
    const nextMap = {};
    model.domains.forEach((d) => {
      d.bms.forEach((b) => { nextMap[b.id] = b.mean; });
    });
    setBiomarkerValues(nextMap);
  }, [model]);

  const handleRandomize = useCallback(() => {
    if (!model) return;
    const nextMap = {};
    model.domains.forEach((d) => {
      d.bms.forEach((b) => {
        const span = b.hi - b.lo;
        const val = b.lo + Math.random() * span;
        const decimals = b.step < 0.1 ? 2 : b.step < 1 ? 1 : 0;
        nextMap[b.id] = +val.toFixed(decimals);
      });
    });
    setBiomarkerValues(nextMap);
  }, [model]);

  const handleModelChange = useCallback((nextId) => {
    setModelId(nextId);
    const target = getModelById(nextId);
    const nextMap = {};
    target.domains.forEach((d) => {
      d.bms.forEach((b) => { nextMap[b.id] = b.presetMrBose; });
    });
    setBiomarkerValues(nextMap);
    setFilterDomain('ALL');
    setSearchQuery('');
  }, []);

  if (!open) return null;

  const delta = calcResult ? calcResult.deltaAge : 0;
  const bioAge = calcResult ? calcResult.bioAge : chronoAge;
  const compositeScore = calcResult ? calcResult.compositeScore : 0;
  const severity = calcResult ? calcResult.severity : 'Normal';
  const hubColor = SEVERITY_COLORS[severity] || '#003641';

  return (
    <div
      className="fixed inset-0 z-[60] bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'editBioData')}
      onClick={handleClose}
    >
      {/* Backdrop — click outside to close */}
      <div className="absolute inset-0" onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }} />

      <div
        className="w-full max-w-md max-h-[92vh] rounded-3xl bg-surface-container-lowest backdrop-blur-2xl border border-outline-variant/20 shadow-2xl overflow-hidden flex flex-col animate-[fadeIn_0.4s_ease-out_forwards]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative p-5 bg-gradient-to-br from-primary via-primary-container to-secondary text-on-primary overflow-hidden">
          <div className="absolute -right-12 -top-12 w-32 h-32 rounded-full bg-on-primary/10 blur-3xl" />
          <div className="absolute -left-16 -bottom-16 w-40 h-40 rounded-full bg-on-primary/5 blur-2xl" />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-on-primary/15 flex items-center justify-center shadow-lg">
                <Icon name="edit" size={28} fill={1} className="text-secondary-fixed" />
              </div>
              <div>
                <h2 className="text-headline-lg-mobile text-on-primary leading-tight">{t(lang, 'editBioData')}</h2>
                <p className="text-body-sm text-on-primary/90">{t(lang, 'editBioDataSub')}</p>
              </div>
            </div>
            <button onClick={handleClose} className="w-10 h-10 rounded-full bg-on-primary/15 flex items-center justify-center text-on-primary hover:bg-on-primary/25 transition-all duration-200" aria-label={t(lang, 'closeEditPanel')}>
              <X size={20} fill={1} />
            </button>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 px-2">
            <span className="text-label-sm text-on-primary/80 flex items-center gap-1.5">
              <Icon name="today" size={14} fill={1} className="text-secondary-fixed" />
              {t(lang, 'chronologicalAge')}: {chronoAge} {t(lang, 'yrs')}
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${delta <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              {delta <= 0 ? `-${Math.abs(delta).toFixed(1)}` : `+${delta.toFixed(1)}`} yrs vs chrono
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Chronological Age Control */}
          <div className="glass-card rounded-2xl p-4 border border-outline-variant/30">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
                  <Icon name="today" size={18} fill={1} />
                </div>
                <div>
                  <p className="text-label-md text-on-surface font-medium">{t(lang, 'chronologicalAge')}</p>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Editable — updates BioLeg clock live</p>
                </div>
              </div>
              <span className={`text-headline-sm font-mono font-bold ${delta <= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{chronoAge.toFixed(0)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setChronoAge((p) => Math.max(18, p - 1))}
                className="w-8 h-8 rounded-lg bg-surface-container-low text-on-surface-variant flex items-center justify-center hover:bg-surface-container-low/80 transition-all"
                title="Decrease age"
              >
                −
              </button>
              <input
                type="number"
                min="18"
                max="120"
                value={chronoAge}
                onChange={(e) => handleChronoChange(e.target.value)}
                aria-label={t(lang, 'chronologicalAge')}
                className="w-16 text-center font-mono font-bold text-primary bg-surface-container-low border border-outline-variant/30 rounded-lg py-1.5 outline-none focus:ring-2 focus:ring-primary/20 text-[14px]"
              />
              <button
                type="button"
                onClick={() => setChronoAge((p) => Math.min(120, p + 1))}
                className="w-8 h-8 rounded-lg bg-surface-container-low text-on-surface-variant flex items-center justify-center hover:bg-surface-container-low/80 transition-all"
                title="Increase age"
              >
                +
              </button>
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider shrink-0">YRS</span>
            </div>
            <div className="mt-2">
              <input
                type="range"
                min="18"
                max="120"
                step="1"
                value={chronoAge}
                onChange={(e) => handleChronoChange(e.target.value)}
                aria-label={t(lang, 'chronologicalAge')}
                className="w-full slider-thumb cursor-pointer py-1 touch-pan-x accent-primary"
              />
            </div>
          </div>

          {/* Biomarker Sliders */}
          <div className="glass-card rounded-2xl p-4 border border-outline-variant/30">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-headline-md text-on-surface">{t(lang, 'biomarkerValues')}</h3>
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Adjust sliders to recalculate biological age</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleModelChange}
                  className="hidden sm:flex px-2.5 py-1 rounded-full text-[10px] font-bold border bg-surface-container-low text-on-surface-variant border-surface-variant hover:bg-surface-container-low/80 transition-all"
                >
                  <Icon name="swap_horiz" size={12} /> {modelId === 'cbmi' ? 'CBMI' : 'CBLAI'}
                </button>
                <button onClick={handleResetDefaults} className="px-2.5 py-1 rounded-full text-[10px] font-bold border bg-surface-container-low text-on-surface-variant border-surface-variant hover:bg-surface-container-low/80 transition-all">
                  {t(lang, 'resetToDefaults')}
                </button>
              </div>
            </div>

            {/* Search & Filter */}
            <div className="mb-3 bg-surface-container-low/50 p-2.5 rounded-xl border border-outline-variant/20">
              <div className="relative mb-2">
                <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t(lang, 'searchBiomarkers')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 bg-white text-xs font-bold text-on-surface border border-outline-variant/30 rounded-lg outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-on-surface-variant/50"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-black cursor-pointer">×</button>
                )}
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] scrollbar-thin">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3 text-slate-400" />
                </span>
                <button
                  onClick={() => setFilterDomain('ALL')}
                  className={`px-2 py-1 rounded-md text-[9px] font-black shrink-0 transition-all cursor-pointer ${
                    filterDomain === 'ALL' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-outline-variant/40 hover:bg-surface-container-low'
                  }`}
                >
                  {t(lang, 'filterAll')} ({model ? model.domains.reduce((acc, d) => acc + d.bms.length, 0) : 0})
                </button>
                {domains.map((d) => (
                  <button
                    key={d.code}
                    onClick={() => setFilterDomain(d.code)}
                    className={`px-2 py-1 rounded-md text-[9px] font-black shrink-0 transition-all cursor-pointer ${
                      filterDomain === d.code ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-outline-variant/40 hover:bg-surface-container-low'
                    }`}
                  >
                    {d.code} ({d.bms.length})
                  </button>
                ))}
              </div>
            </div>

            {/* Preset actions */}
            <div className="flex gap-2 mb-3">
              <button onClick={handleLoadBenchmark} className="flex-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5">
                <CheckCircle2 size={14} fill={1} /> {t(lang, 'loadBenchmark')}
              </button>
              <button onClick={handleLoadHealthy} className="flex-1 px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container-low/80 text-on-surface-variant text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5">
                {t(lang, 'loadHealthy')}
              </button>
              <button onClick={handleRandomize} className="flex-1 px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container-low/80 text-on-surface-variant text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5">
                <RefreshCw size={14} /> {t(lang, 'randomize')}
              </button>
            </div>

            {/* Sliders list */}
            <div className="space-y-2">
              {domains.length === 0 ? (
                <div className="p-4 text-center text-on-surface-variant bg-surface-container-low rounded-xl border border-dashed border-outline-variant/40 text-xs">
                  No biomarkers match your search. Click "×" to clear.
                </div>
              ) : (
                domains.map((dom) => {
                  const domRes = calcResult?.domainResults?.[dom.code];
                  const sev = domRes ? domRes.severity : 'Normal';
                  const dotColor = SEVERITY_COLORS[sev] || '#003641';
                  return (
                    <div key={dom.code} className="border-t border-outline-variant/30 pt-3 first:border-0">
                      <div className="flex items-center justify-between mb-2 cursor-pointer group">
                        <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                          {dom.code} · {dom.name}
                        </h4>
                        {domRes && (
                          <span className="text-[9px] font-mono font-bold text-slate-500 group-hover:text-on-surface">Score: {domRes.domainScore.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {dom.bms.map((b) => {
                          const currentVal = biomarkerValues[b.id] ?? b.presetMrBose;
                          const step = b.step || 1;
                          const decimals = b.step < 0.1 ? 2 : b.step < 1 ? 1 : 0;
                          const zScore = calculateZScore(currentVal, b.mean, b.sd, b.direction);
                          const absZ = Math.max(0, zScore);
                          const zColor = absZ <= 1.0 ? '#10b981' : absZ <= 2.0 ? '#f59e0b' : absZ <= 3.0 ? '#0ea5e9' : absZ <= 5.0 ? '#f97316' : '#dc2626';

                          return (
                            <div key={b.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-on-surface truncate" title={`${b.name} (${b.unit})`}>
                                    {b.name}
                                  </span>
                                  <span className={`text-[9px] font-mono font-bold text-white rounded-md px-1.5 py-0.5 shrink-0`} style={{ backgroundColor: zColor }}>
                                    |Z| {absZ.toFixed(2)}
                                  </span>
                                </div>
                                <p className="text-[9px] text-on-surface-variant/70 truncate max-w-[140px]">{b.unit} • Ref {b.refL}–{b.refU}</p>
                              </div>
                              <div className="flex items-center gap-2 w-full min-w-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Math.max(b.lo, +(currentVal - step).toFixed(decimals));
                                    handleBmChange(b.id, next);
                                  }}
                                  className="w-7 h-7 rounded-lg bg-white border border-outline-variant/40 active:bg-slate-100 text-slate-700 font-black text-xs flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                                  title="Decrease"
                                >
                                  −
                                </button>
                                <input
                                  type="range"
                                  min={b.lo}
                                  max={b.hi}
                                  step={b.step}
                                  value={currentVal}
                                  onChange={(e) => handleBmChange(b.id, +e.target.value)}
                                  aria-label={t(lang, 'biomarkerValue')}
                                  className="w-full slider-thumb cursor-pointer py-1 touch-pan-x accent-primary"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Math.min(b.hi, +(currentVal + step).toFixed(decimals));
                                    handleBmChange(b.id, next);
                                  }}
                                  className="w-7 h-7 rounded-lg bg-white border border-outline-variant/40 active:bg-slate-100 text-slate-700 font-black text-xs flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                                  title="Increase"
                                >
                                  +
                                </button>
                                <input
                                  type="number"
                                  step={b.step}
                                  value={currentVal}
                                  onChange={(e) => {
                                    const v = parseFloat(e.target.value);
                                    if (!isNaN(v)) handleBmChange(b.id, v);
                                  }}
                                  aria-label={t(lang, 'biomarkerValue')}
                                  className="w-16 text-right font-black text-xs text-primary bg-white border border-outline-variant/30 focus:ring-1 focus:ring-primary/30 rounded-lg px-1.5 py-1 outline-none transition-all"
                                />
                                <span className="text-[9px] font-bold text-slate-400 shrink-0 whitespace-nowrap">{b.unit}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Live preview strip */}
          <div className="p-3 rounded-xl border border-outline-variant/20 bg-surface-container-low/50">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Activity size={16} fill={1} className="text-primary shrink-0" />
                <span className="text-label-sm text-on-surface font-medium">Live BioLeg Clock Preview</span>
              </div>
              <span className={`text-headline-sm font-mono font-bold ${delta <= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{bioAge.toFixed(1)} {t(lang, 'yrs')}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, (compositeScore / 6) * 100))}%` }} />
            </div>
            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant mt-1">
              <span>Composite Score: {compositeScore.toFixed(2)}</span>
              <span className={`text-slate-700`}>{severity}</span>
              <span>{t(lang, 'chronologicalAge')}: {chronoAge} {t(lang, 'yrs')}</span>
            </div>
          </div>

          {savedToast && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-medium">
              <CheckCircle2 size={16} fill={1} />
              <span>{t(lang, 'changesSaved')}</span>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="border-t border-outline-variant/20 bg-surface-container-lowest/80 p-4 flex gap-2">
          <button onClick={handleClose} className="flex-1 py-2.5 rounded-xl bg-surface-container-low text-on-surface-variant text-label-md font-medium hover:bg-surface-container-low/80 transition-all">
            {t(lang, 'closeEditPanel')}
          </button>
          <button onClick={handleApply} className="flex-1 py-2.5 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-sm shadow-primary/25 hover:bg-primary/90 active:scale-[0.98] transition-all">
            <Icon name="check" size={16} fill={1} className="mr-1.5" />
            {t(lang, 'applyChanges')}
          </button>
        </div>
      </div>
    </div>
  );
}

