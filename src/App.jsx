import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { t, loadLanguage, saveLanguage, LANGS } from './i18n';
import { PaddleOCR } from '@paddleocr/paddleocr-js';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import { ClockGauge as BioLegClockGauge } from './bioleg/ClockGauge';
import { calculateModelResults as calcBioLeg, biomarkerValuesToMap } from './bioleg/calculator';
import { BioLegEditPanel } from './bioleg/BioLegEditPanel';
import AIReportModal from './AIReportModal';
import { CBMI_MODEL, CBLAI_MODEL, MODELS, defaultBiomarkersFromModel } from './bioleg/models';
import {
  loadPatientData,
  savePatientData,
  exportPatientData,
  importPatientData,
  clearPatientData,
  listPatients,
  onAuthState,
} from './firestoreStorage';
import { signIn, signUp, logOut } from './firebase';
import { savePatientData as saveLocalData } from './storage';
import { Icon } from './components/Icon';
import { InstallAppButton } from './components/InstallAppButton';

// Configure pdf.js worker for PDF page rendering
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const defaultBiomarkers = defaultBiomarkersFromModel(CBMI_MODEL);

function videoSrc(fileName) {
  return `${import.meta.env.BASE_URL}videos/${fileName}`;
}

function HowToApplyVideo({ video, hint }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const togglePlayback = async () => {
    const element = videoRef.current;
    if (!element) return;
    if (element.paused) {
      try {
        await element.play();
      } catch {
        setHasError(true);
      }
    } else {
      element.pause();
    }
  };

  return (
    <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
          <div className="relative aspect-[9/16] max-h-[520px] w-full overflow-hidden bg-black">
        <video
          ref={videoRef}
          src={video.src}
          className="absolute inset-0 h-full w-full object-contain"
          poster={video.thumbnail}
          playsInline
          preload="metadata"
          controls
          onPlay={() => { setIsPlaying(true); setHasError(false); }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onError={() => setHasError(true)}
        />
        {!isPlaying && (
          <>
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={video.title}
              className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors hover:bg-black/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-black/50 shadow-lg backdrop-blur-sm">
                <Icon name="play_arrow" size={32} fill={1} className="text-white" />
              </span>
            </button>
            <span className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded bg-black/60 px-2 py-0.5 text-xs font-bold text-white">
              {video.title}
            </span>
          </>
        )}
      </div>
      <div className="p-3">
        <p className="text-label-lg font-medium text-on-surface">{video.title}</p>
        <p className="mt-1 text-body-sm text-on-surface-variant" role={hasError ? 'alert' : undefined}>
          {hasError ? `${video.title} — video unavailable` : hint}
        </p>
      </div>
    </div>
  );
}

function pkgLimbsLabel(lang, pkg) {
  return pkg.limbs.toLowerCase().includes('four') ? t(lang, 'fourLimbs') : t(lang, 'twoLimbs');
}
function pkgDurationLabel(lang, pkg) {
  const d = parseInt(pkg.duration, 10);
  if (d === 7) return t(lang, 'days7');
  if (d === 15) return t(lang, 'days15');
  if (d === 30) return t(lang, 'days30');
  return pkg.duration;
}
function pkgLabel(lang, pkg) {
  return t(lang, 'pkg_twoLimbsDays', {
    grade: pkg.grade,
    limbs: pkgLimbsLabel(lang, pkg),
    duration: pkgDurationLabel(lang, pkg),
  });
}

const TREATMENT_PACKAGES = {
  'g1_2_two_7':   { label: 'Grade I & II - Two Limbs - 7 Days', grade: 'Grade I & II', limbs: 'Two Limbs (Upper/Lower)', duration: '7 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 3, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 7, type: 'Oral' },
  ]},
  'g1_2_two_15':  { label: 'Grade I & II - Two Limbs - 15 Days', grade: 'Grade I & II', limbs: 'Two Limbs (Upper/Lower)', duration: '15 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 6, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 15, type: 'Oral' },
  ]},
  'g1_2_two_30':  { label: 'Grade I & II - Two Limbs - 30 Days', grade: 'Grade I & II', limbs: 'Two Limbs (Upper/Lower)', duration: '30 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 11, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 4, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 30, type: 'Oral' },
  ]},
  'g1_2_four_7':  { label: 'Grade I & II - Four Limbs - 7 Days', grade: 'Grade I & II', limbs: 'Four Limbs (Upper & Lower)', duration: '7 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 4, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 7, type: 'Oral' },
  ]},
  'g1_2_four_15': { label: 'Grade I & II - Four Limbs - 15 Days', grade: 'Grade I & II', limbs: 'Four Limbs (Upper & Lower)', duration: '15 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 8, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 3, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 15, type: 'Oral' },
  ]},
  'g1_2_four_30': { label: 'Grade I & II - Four Limbs - 30 Days', grade: 'Grade I & II', limbs: 'Four Limbs (Upper & Lower)', duration: '30 Days', meds: [
    { name: 'PH2', dose: 'As prescribed', qty: 15, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 5, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 30, type: 'Oral' },
  ]},
  'g3_4_two_7':   { label: 'Grade III & IV - Two Limbs - 7 Days', grade: 'Grade III & IV', limbs: 'Two Limbs (Upper/Lower)', duration: '7 Days', meds: [
    { name: 'BHT', dose: 'As prescribed', qty: 3, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 7, type: 'Oral' },
  ]},
  'g3_4_two_15':  { label: 'Grade III & IV - Two Limbs - 15 Days', grade: 'Grade III & IV', limbs: 'Two Limbs (Upper/Lower)', duration: '15 Days', meds: [
    { name: 'BHT', dose: 'As prescribed', qty: 6, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 15, type: 'Oral' },
  ]},
  'g3_4_two_30':  { label: 'Grade III & IV - Two Limbs - 30 Days', grade: 'Grade III & IV', limbs: 'Two Limbs (Upper/Lower)', duration: '30 Days', meds: [
    { name: 'BHT', dose: 'As prescribed', qty: 11, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 4, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 30, type: 'Oral' },
  ]},
  'g3_4_four_7':  { label: 'Grade III & IV - Four Limbs - 7 Days', grade: 'Grade III & IV', limbs: 'Four Limbs (Upper & Lower)', duration: '7 Days', meds: [
    { name: 'JP', dose: 'As prescribed', qty: 4, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 7, type: 'Oral' },
  ]},
  'g3_4_four_15': { label: 'Grade III & IV - Four Limbs - 15 Days', grade: 'Grade III & IV', limbs: 'Four Limbs (Upper & Lower)', duration: '15 Days', meds: [
    { name: 'JP', dose: 'As prescribed', qty: 8, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 1, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 3, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 15, type: 'Oral' },
  ]},
  'g3_4_four_30': { label: 'Grade III & IV - Four Limbs - 30 Days', grade: 'Grade III & IV', limbs: 'Four Limbs (Upper & Lower)', duration: '30 Days', meds: [
    { name: 'JP', dose: 'As prescribed', qty: 15, type: 'Oral' },
    { name: 'Phyto Profex', dose: 'As prescribed', qty: 2, type: 'Oral' },
    { name: 'Nura Pan Flex', dose: 'As prescribed', qty: 5, type: 'Oral' },
    { name: 'Morn Blossing', dose: 'As prescribed', qty: 30, type: 'Oral' },
  ]},
};

function buildPackageMeds(packageId, existingMeds = []) {
  const pkg = TREATMENT_PACKAGES[packageId] || TREATMENT_PACKAGES['g1_2_two_15'];
  return pkg.meds.map((m, idx) => {
    const prev = existingMeds.find((e) => e.name === m.name && e.source === 'package');
    return {
      id: prev?.id || `pkg-${packageId}-${idx}`,
      name: m.name,
      dose: m.dose,
      qty: m.qty,
      time: prev?.time || 'As scheduled',
      taken: prev?.taken || false,
      type: m.type || 'Oral',
      source: 'package',
    };
  });
}

const DEFAULT_PACKAGE_ID = 'g1_2_two_15';

const defaultData = {
  patientName: 'Aarav Sharma',
  patientGender: 'Male',
  chronoAge: 42,
  patientId: 'OPTM-2024-0891',
  painScore: 3,
  recoveryDay: 14,
  exerciseCompleted: 2,
  exerciseTotal: 4,
  streak: 12,
  bioAge: 47.91,
  activeModelId: 'cbmi',
  biomarkerValues: defaultBiomarkers,
  treatmentPackageId: DEFAULT_PACKAGE_ID,
  medications: [...buildPackageMeds(DEFAULT_PACKAGE_ID)],
  exercises: [
    { id: 'e1', title: 'Isometric Quad Set', category: 'muscle', completed: true, duration: 30, sets: 3, reps: 10, hold: '5s', tip: 'Keep heel resting on mat' },
    { id: 'e2', title: 'Gentle Heel Slides', category: 'joint', completed: true, duration: 45, sets: 3, reps: 12, hold: '3s', tip: 'Avoid deep flexion >90°' },
    { id: 'e3', title: 'Seated Knee Pendulum', category: 'cartilage', completed: false, duration: 60, sets: 2, reps: null, hold: 'continuous', tip: 'Zero-load, smooth arc' },
    { id: 'e4', title: 'Supine Hamstring Stretch', category: 'flexibility', completed: false, duration: 40, sets: 3, reps: null, hold: '20s each side', tip: 'Stop if sharp nerve pain' },
  ],
  painHistory: [
    { day: 'Mon', pain: 5, rom: 42 },
    { day: 'Tue', pain: 4, rom: 48 },
    { day: 'Wed', pain: 4, rom: 54 },
    { day: 'Thu', pain: 3, rom: 60 },
    { day: 'Fri', pain: 3, rom: 64 },
    { day: 'Sat', pain: 2, rom: 70 },
    { day: 'Sun', pain: 2, rom: 74 },
  ],
  notes: '',
  dailyLog: {},
  lastCheckIn: null,
};

const categoryLabels = { muscle: 'Muscle', joint: 'Joint', cartilage: 'Cartilage', flexibility: 'Flexibility' };
const categoryColors = {
  muscle: { bg: 'bg-secondary-container/70', text: 'text-on-secondary-container' },
  joint: { bg: 'bg-primary-fixed/80', text: 'text-on-primary-fixed-variant' },
  cartilage: { bg: 'bg-surface-container-high', text: 'text-on-surface-variant' },
  flexibility: { bg: 'bg-secondary-container/70', text: 'text-on-secondary-container' },
};

function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

// --- Daily-entry helpers ---------------------------------------------------
// All daily tracking is keyed by a local calendar date ('YYYY-MM-DD') so a
// patient gets exactly one log entry per day and repeat saves overwrite
// (never duplicate) that day's entry.

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(key, deltaDays) {
  const [y, mo, da] = key.split('-').map(Number);
  const dt = new Date(y, mo - 1, da);
  dt.setDate(dt.getDate() + deltaDays);
  return todayKey(dt);
}

// Consecutive days with a dailyLog entry, ending today (or yesterday if
// today hasn't been logged yet). Derived purely from the log, so it can
// never drift from the actual recorded entries.
function computeStreak(dailyLog) {
  if (!dailyLog || typeof dailyLog !== 'object') return 0;
  const keys = Object.keys(dailyLog).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  if (keys.length === 0) return 0;
  let cursor = keys[keys.length - 1];
  const today = todayKey();
  if (cursor !== today && shiftDateKey(cursor, 1) !== today) return 0;
  let streak = 0;
  while (dailyLog[cursor]) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

// Recovery day = days elapsed since the first logged entry (min 1 once an
// entry exists). Falls back to the stored recoveryDay when no entries yet.
function computeRecoveryDay(dailyLog, fallback) {
  if (!dailyLog || typeof dailyLog !== 'object') return fallback;
  const keys = Object.keys(dailyLog).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  if (keys.length === 0) return fallback;
  const [y1, m1, d1] = keys[0].split('-').map(Number);
  const [y2, m2, d2] = todayKey().split('-').map(Number);
  const diff = Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
  return Math.max(1, diff + 1);
}

// Build today's dailyLog snapshot from the latest patient data. Called on
// every daily-relevant update (pain, notes, exercises, meds) so the stored
// entry always reflects the latest values for today, whichever control the
// patient used last. One entry per day — idempotent on repeat saves.
function buildDailyEntry(data) {
  const exercises = data.exercises || [];
  const meds = data.medications || [];
  const exDone = exercises.filter((e) => e.completed).length;
  const medsTaken = meds.filter((m) => m.taken).length;
  return {
    painScore: typeof data.painScore === 'number' ? data.painScore : null,
    notes: data.notes || '',
    exercisesDone: exDone,
    exercisesTotal: exercises.length,
    medsTaken,
    medsTotal: meds.length,
    bioAge: typeof data.bioAge === 'number' ? Math.round(data.bioAge * 10) / 10 : null,
    updatedAt: new Date().toISOString(),
  };
}

function withDailySnapshot(next) {
  const key = todayKey();
  const dailyLog = { ...(next.dailyLog && typeof next.dailyLog === 'object' ? next.dailyLog : {}) };
  dailyLog[key] = buildDailyEntry(next);
  next.dailyLog = dailyLog;
  next.lastCheckIn = key;
  next.streak = computeStreak(dailyLog);
  next.recoveryDay = computeRecoveryDay(dailyLog, next.recoveryDay);
  return next;
}

/**
 * Render a PDF file's pages to image data URLs for OCR processing.
 * PaddleOCR works on images, so PDFs must be rasterized first.
 * Returns an array of data URLs (one per page).
 */
async function renderPdfToImages(file, maxPages = 5, maxWidth = 1200) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = Math.min(pdf.numPages, maxPages);
  const images = [];
  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });
    // Scale down if too wide to keep OCR fast
    const scale = Math.min(1, maxWidth / viewport.width);
    const finalViewport = page.getViewport({ scale: viewport.scale * scale });
    const canvas = document.createElement('canvas');
    canvas.width = finalViewport.width;
    canvas.height = finalViewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: finalViewport }).promise;
    images.push(canvas.toDataURL('image/png'));
  }
  pdf.destroy();
  return images;
}

function LanguageSwitcher({ lang, onChange, labelKey = 'chooseLanguage' }) {
  return (
    <div className="w-full max-w-sm">
      <p className="text-label-sm text-on-surface-variant mb-2 text-center font-medium">{t(lang, labelKey)}</p>
      <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-container-low border border-outline-variant/30" role="group" aria-label={t(lang, labelKey)}>
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => onChange(l.code)}
            aria-pressed={lang === l.code}
            className={`py-2 rounded-full text-label-md transition-all duration-200 ${lang === l.code ? 'bg-primary text-on-primary font-semibold shadow-sm' : 'text-on-surface-variant hover:text-on-surface font-medium'}`}
          >{l.label}</button>
        ))}
      </div>
    </div>
  );
}

function BottomNav({ active, onSelect, lang = 'en' }) {
  const items = [
    { path: 'home', label: t(lang, 'nav_home'), icon: 'home' },
    { path: 'progress', label: t(lang, 'nav_progress'), icon: 'monitoring' },
    { path: 'care-plan', label: t(lang, 'nav_care'), icon: 'assignment' },
    { path: 'meds', label: t(lang, 'nav_meds'), icon: 'medication' },
    { path: 'profile', label: t(lang, 'nav_profile'), icon: 'person' },
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 pointer-events-none">
      <div className="max-w-md mx-auto glass-pill rounded-[28px] px-2 h-16 grid grid-cols-5 items-center pointer-events-auto">
        {items.map((item) => {
          const isActive = active === item.path;
          return (
            <button
              key={item.path}
              onClick={() => onSelect(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 transition-all duration-200 min-h-[44px] ${isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low/80 rounded-full'}`}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon name={item.icon} size={22} fill={isActive ? 1 : 0} />
              <span className={`text-[10px] leading-tight text-center px-0.5 ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function PageShell({ title, onBack, children, navActive, onSelectNav, rightSlot, lang = 'en' }) {
  return (
    <div className="fixed inset-0 z-10 bg-background overflow-y-auto overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/20 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <div className="max-w-md mx-auto h-16 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {onBack ? (
              <button className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-all duration-200" onClick={onBack} aria-label={t(lang, 'goBack')}>
                <Icon name="arrow_back" size={20} />
              </button>
            ) : null}
            <span className="text-headline-md text-on-surface truncate">{title}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {rightSlot}
            <button className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all duration-200" aria-label={t(lang, 'notifications')}>
              <Icon name="notifications" size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-md mx-auto px-4 pt-4 pb-28 space-y-4">{children}</main>
      <BottomNav active={navActive} onSelect={onSelectNav} lang={lang} />
    </div>
  );
}

function GlassCard({ children, className = '' }) {
  return <div className={`glass-card rounded-2xl ${className}`}>{children}</div>;
}

function StatPill({ icon, iconClass, value, label }) {
  return (
    <div className="glass-card rounded-2xl p-3 flex flex-col gap-2 min-w-0">
      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${iconClass}`}>
        <Icon name={icon} size={18} fill={1} />
      </div>
      <div className="min-w-0">
        <p className="text-[20px] font-bold leading-none text-on-surface">{value}</p>
        <p className="text-[11px] font-medium text-on-surface-variant mt-1 truncate">{label}</p>
      </div>
    </div>
  );
}

function MilestoneBadges({ streak = 12, lang = 'en' }) {
  const streakProgress = Math.min(100, Math.max(0, (streak / 30) * 100));
  const badges = [
    { icon: 'celebration', title: t(lang, 'mb1Title'), sub: t(lang, 'mb1Sub'), meta: t(lang, 'unlocked'), locked: false, accent: 'gold', bar: 100 },
    { icon: 'emoji_events', title: t(lang, 'mb2Title'), sub: t(lang, 'mb2Sub'), meta: t(lang, 'unlocked'), locked: false, accent: 'rose', bar: 100 },
    { icon: 'local_fire_department', title: t(lang, 'mb3Title'), sub: t(lang, 'mb3Sub'), meta: t(lang, 'daysLeft', { n: Math.max(0, 60 - streak) }), locked: streak < 60, accent: 'ember', bar: Math.min(100, Math.round((streak / 60) * 100)) },
    { icon: 'directions_walk', title: t(lang, 'mb4Title'), sub: t(lang, 'mb4Sub'), meta: t(lang, 'degToGo'), locked: true, accent: 'sky', bar: 87 },
  ];
  const unlocked = badges.filter((b) => !b.locked).length;
  const accents = {
    gold: 'from-amber-300 via-amber-400 to-yellow-500 text-amber-950 shadow-amber-500/30',
    rose: 'from-rose-300 via-rose-400 to-pink-500 text-white shadow-rose-500/30',
    ember: 'from-orange-400 via-orange-500 to-red-500 text-white shadow-orange-500/30',
    sky: 'from-sky-300 via-cyan-400 to-teal-500 text-white shadow-cyan-500/30',
  };
  const ringColors = {
    gold: { track: '#fde68a', fill: '#f59e0b' },
    rose: { track: '#fecdd3', fill: '#f43f5e' },
    ember: { track: '#fed7aa', fill: '#f97316' },
    sky: { track: '#bae6fd', fill: '#0ea5e9' },
  };
  return (
    <GlassCard className="relative overflow-hidden p-4">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br from-secondary-container/50 to-primary-fixed/40 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-gradient-to-tr from-amber-200/50 to-rose-200/40 blur-2xl" />
      <div className="relative space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface">{t(lang, 'milestones')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'milestonesSub')}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-on-primary shadow-sm">
            <Icon name="emoji_events" size={14} fill={1} />
            {t(lang, 'unlockedCount', { n: unlocked })}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {badges.map((m) => {
            const R = 17;
            const C = 2 * Math.PI * R;
            const off = C - (C * m.bar) / 100;
            return (
              <div
                key={m.title}
                aria-label={`${m.title}: ${m.meta}`}
                className={`relative overflow-hidden rounded-2xl p-3 transition-transform duration-200 ${m.locked ? 'border border-outline-variant/25 bg-surface-container-low/70' : 'badge-shine border border-white/70 bg-gradient-to-br from-white/85 to-primary-fixed/30 shadow-[0_6px_18px_-6px_rgba(13,74,84,0.25)] active:scale-[0.98]'}`}
              >
                <div className="relative mb-2.5 flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
                  <div className="relative h-11 w-11 shrink-0">
                    <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90" aria-hidden="true">
                      <circle cx="22" cy="22" r={R} fill="none" stroke={ringColors[m.accent].track} strokeWidth="3.5" />
                      <circle cx="22" cy="22" r={R} fill="none" stroke={ringColors[m.accent].fill} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={off.toFixed(1)} />
                    </svg>
                    <div className={`absolute inset-[5px] flex items-center justify-center rounded-full bg-gradient-to-br shadow-md ${m.locked ? 'from-surface-container-high to-surface-container text-on-surface-variant grayscale' : `${accents[m.accent]} trophy-float`}`}>
                      <Icon name={m.icon} size={18} fill={m.locked ? 0 : 1} />
                    </div>
                    {!m.locked && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-secondary text-white shadow-sm" aria-hidden="true">
                        <Icon name="check" size={11} fill={1} />
                      </span>
                    )}
                  </div>
                  <span className={`inline-flex min-w-0 max-w-full items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold leading-tight ${m.locked ? 'bg-white/70 text-on-surface-variant' : 'bg-secondary-container/70 text-on-secondary-container'}`}>
                    {!m.locked && <Icon name="lock_open" size={11} fill={1} className="shrink-0" />}
                    <span className="min-w-0 break-words">{m.meta}</span>
                  </span>
                </div>
                <p className={`text-label-lg leading-snug ${m.locked ? 'text-on-surface-variant' : 'text-on-surface'}`}>{m.title}</p>
                <p className="mt-1 text-body-sm leading-snug text-on-surface-variant">{m.sub}</p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-container-high/70" role="progressbar" aria-valuenow={m.bar} aria-valuemin={0} aria-valuemax={100} aria-label={m.title}>
                  <div className={`h-full rounded-full transition-all duration-500 ${m.locked ? 'bg-outline-variant' : 'bg-gradient-to-r from-secondary to-primary-fixed-dim'}`} style={{ width: `${m.bar}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-white/60 bg-white/60 p-3 shadow-sm backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-md shadow-orange-500/30">
                <Icon name="local_fire_department" size={16} fill={1} />
              </span>
              <span className="truncate text-label-lg text-on-surface">{t(lang, 'mb1Title')}</span>
            </span>
            <span className="shrink-0 text-[11px] font-bold text-on-secondary-container">{streak}/30</span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-container-high" role="progressbar" aria-valuenow={Math.round(streakProgress)} aria-valuemin={0} aria-valuemax={100} aria-label={t(lang, 'mb1Title')}>
            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 transition-all duration-700" style={{ width: `${streakProgress}%` }} />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// Lab report biomarker name -> model biomarker ID mapping (covers both CBMI and CBLAI)
const BIOMARKER_ALIASES = {
  // Inflammatory
  'hs-crp': 'hscrp', 'hscrp': 'hscrp', 'high sensitivity crp': 'hscrp', 'c-reactive protein': 'hscrp',
  'il-6': 'il6', 'il6': 'il6', 'interleukin-6': 'il6',
  'nlr': 'nlr', 'neutrophil lymphocyte ratio': 'nlr',
  // Muscle-Cartilage
  'ck-mm': 'ckmm', 'ckmm': 'ckmm', 'creatine kinase': 'ckmm',
  'aldolase a': 'aldoa', 'aldoa': 'aldoa',
  'igf-1': 'igf1', 'igf1': 'igf1',
  'myostatin': 'myostatin',
  'ctx-ii': 'ctx2', 'ctx2': 'ctx2',
  // Bone Turnover
  'pth': 'pth', 'parathyroid hormone': 'pth',
  'ca/p': 'cap', 'calcium phosphorus ratio': 'cap', 'cap': 'cap',
  'vitamin d': 'vitd', 'vit d': 'vitd', '25-oh vitamin d': 'vitd', '25-oh-d': 'vitd', 'vitd': 'vitd',
  'osteocalcin': 'osteo', 'osteo': 'osteo',
  'pinp': 'pinp', 'procollagen type i n-terminal propeptide': 'pinp',
  // Cardiometabolic
  'hba1c': 'hba1c', 'hemoglobin a1c': 'hba1c', 'a1c': 'hba1c',
  'total cholesterol': 'tc', 'tc': 'tc',
  'ldl': 'ldl', 'ldl-c': 'ldl', 'ldl cholesterol': 'ldl',
  'hdl': 'hdl', 'hdl-c': 'hdl', 'hdl cholesterol': 'hdl',
  // Neurovascular
  'bdnf': 'bdnf', 'brain derived neurotrophic factor': 'bdnf',
  'vegf': 'vegf', 'vascular endothelial growth factor': 'vegf',
  'nox': 'nox', 'nitric oxide': 'nox', 'nitrate': 'nox',
  // CBLAI specific
  'mda': 'mda_7', 'malondialdehyde': 'mda_7',
  'mmp-9': 'mmp9_7', 'mmp9': 'mmp9_7', 'matrix metalloproteinase-9': 'mmp9_7',
  'tgf-beta1': 'tgfb1_7', 'tgfb1': 'tgfb1_7', 'transforming growth factor beta 1': 'tgfb1_7',
  'substance p': 'sp_7', 'sp': 'sp_7',
  'comp': 'comp_7', 'cartilage oligomeric matrix protein': 'comp_7',
  'creatinine': 'creat_7', 'creat': 'creat_7',
  'bun': 'bun_7', 'blood urea nitrogen': 'bun_7',
  'egfr': 'egfr_7', 'estimated gfr': 'egfr_7', 'gfr': 'egfr_7',
};

// Extract biomarker-like values from a text string (simulated OCR output)
// Tries alias-based matching first, then falls back to extracting all numbers
// from the OCR text and mapping them to model biomarker IDs by order.
function extractBiomarkersFromText(text) {
  const extracted = {};
  const lower = text.toLowerCase();

  // Primary: alias-based matching (e.g., "hs-CRP 1.2 mg/L")
  Object.keys(BIOMARKER_ALIASES).forEach((alias) => {
    const bmId = BIOMARKER_ALIASES[alias];
    if (extracted[bmId]) return; // already found
    // Match the alias name (case-insensitive) followed by optional whitespace and digits
    const pattern = new RegExp(`${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\n]*\\d+(\\.\\d+)?`, 'i');
    const match = lower.match(pattern);
    if (match) {
      extracted[bmId] = parseFloat(match[0].replace(/\\D/g, ''));
    }
  });

  // Fallback: if no alias-based matches found, extract all numbers from the text
  // and map them to biomarker IDs by order (for the active model's biomarker sequence).
  if (Object.keys(extracted).length === 0) {
    const numberMatches = text.match(/(\d+\.?\d*)/g);
    if (numberMatches && numberMatches.length > 0) {
      const model = MODELS.find((m) => m.id === activeModelId) || CBMI_MODEL;
      const bmIds = model.domains.flatMap((d) => d.bms).map((b) => b.id);
      numberMatches.slice(0, bmIds.length).forEach((numStr, idx) => {
        const val = parseFloat(numStr);
        if (!isNaN(val)) {
          extracted[bmIds[idx]] = val;
        }
      });
    }
  }

  return extracted;
}

function ReportUploadModal({ isOpen, onClose, onExtractedValues, lang = 'en', model }) {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('idle'); // idle | scanning | reviewing | applied
  const [extracted, setExtracted] = useState({});
  const [rawOcrText, setRawOcrText] = useState('');
  const [preview, setPreview] = useState([]); // [{id, label, value, unit, matched}]
  const [scanProgress, setScanProgress] = useState(0);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setFile(f);
    setFileName(f.name);
    setStatus('idle');
    setExtracted({});
    setPreview([]);
    setScanProgress(0);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f) return;
    setFile(f);
    setFileName(f.name);
    setStatus('idle');
    setExtracted({});
    setPreview([]);
    setScanProgress(0);
  };

  // PaddleOCR engine instance (lazy-initialized on first scan)
  const [ocrEngine, setOcrEngine] = useState(null);

  const getOcrEngine = useCallback(async () => {
    if (ocrEngine) return ocrEngine;
    const engine = await PaddleOCR.create({
      lang: 'en',
      ocrVersion: 'PP-OCRv5',
      ortOptions: { backend: 'auto' },
    });
    setOcrEngine(engine);
    return engine;
  }, [ocrEngine]);

  const handleScan = async () => {
    if (!file) return;
    setStatus('scanning');
    setExtracted({});
    setPreview([]);
    setScanProgress(0);
    try {
      const engine = await getOcrEngine();

      // Animated progress during engine load + OCR
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress = Math.min(progress + 8, 90);
        setScanProgress(progress);
      }, 200);

      let ocrText = '';
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      if (isPdf) {
        // Rasterize PDF pages to images, then OCR each page
        const images = await renderPdfToImages(file);
        const allItems = [];
        for (let i = 0; i < images.length; i++) {
          setScanProgress(Math.min(30 + Math.round((i / Math.max(images.length, 1)) * 60), 95));
          const imgBlob = await fetch(images[i]).then((r) => r.blob());
          const imgFile = new File([imgBlob], `page-${i + 1}.png`, { type: 'image/png' });
          const [result] = await engine.predict(imgFile);
          const items = result?.items || [];
          allItems.push(...items);
          // Small yield so UI stays responsive
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        ocrText = allItems.map((it) => it.text).join('\n');
      } else {
        const [result] = await engine.predict(file);
        const items = result?.items || [];
        ocrText = items.map((it) => it.text).join('\n');
      }

      clearInterval(progressInterval);
      setScanProgress(100);

      const extracted = extractBiomarkersFromText(ocrText);
      setExtracted(extracted);
      setPreview(
        Object.entries(extracted).map(([id, value]) => {
          const bm = model && model.domains
            ? model.domains.flatMap((d) => d.bms).find((b) => b.id === id)
            : null;
          return {
            id,
            label: bm ? bm.tag || bm.name : id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            value,
            unit: bm ? bm.unit : '',
            matched: true,
          };
        })
      );
      // Also expose raw OCR text for transparency
      setRawOcrText(ocrText);
      setStatus('reviewing');
    } catch (err) {
      console.error('[PaddleOCR] scan failed', err);
      setStatus('idle');
      setScanProgress(0);
      alert(t(lang, 'ocrFailed') || 'OCR scan failed. Please try again.');
    }
  };

  const handleApply = () => {
    if (onExtractedValues && Object.keys(extracted).length > 0) {
      onExtractedValues(extracted);
    }
    setStatus('applied');
    setTimeout(() => onClose(), 800);
  };

  const handleReset = () => {
    setFile(null);
    setFileName('');
    setStatus('idle');
    setExtracted({});
    setRawOcrText('');
    setPreview([]);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-on-surface/50 backdrop-blur-[4px] flex items-center justify-center p-4 sm:p-8"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Animated backdrop blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -left-1/4 w-96 h-96 rounded-full bg-primary-fixed/20 blur-[120px] animate-pulse-slow" />
        <div className="absolute -bottom-1/4 -right-1/4 w-80 h-80 rounded-full bg-secondary-fixed/20 blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-lg rounded-[32px] bg-surface-container-lowest p-6 sm:p-8 shadow-2xl border border-outline-variant/30 backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-300 ease-out">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Icon name="upload_file" size={22} />
            </div>
            <div className="ml-3">
              <h3 className="text-headline-md text-on-surface font-bold tracking-tight">{t(lang, 'uploadReport')}</h3>
              <p className="text-body-sm text-on-surface-variant">{t(lang, 'uploadReportSub')}</p>
            </div>
          </div>
          <button className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center hover:bg-surface-container-low/80 transition-all active:scale-90" onClick={onClose} aria-label={t(lang, 'close')}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Progress stepper */}
        <div className="flex items-center justify-between mb-6 px-1">
          {[1, 2, 3, 4].map((step) => (
            <div key={step} className="flex flex-col items-center gap-1.5 min-w-[48px]">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-300 shrink-0 ${
                status === 'idle' && step === 1 ? 'bg-primary text-on-primary shadow-lg shadow-primary/40' :
                status === 'scanning' && step === 2 ? 'bg-primary text-on-primary shadow-lg shadow-primary/40' :
                status === 'reviewing' && step === 3 ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/40' :
                status === 'applied' && step === 4 ? 'bg-secondary text-on-secondary shadow-lg shadow-secondary/40' :
                'bg-surface-container-low text-on-surface-variant border border-surface-variant'
              }`}>
                {status === 'scanning' && step === 2 && scanProgress > 0 ? scanProgress : step}
              </div>
              <span className={`text-[10px] font-medium transition-colors duration-300 ${
                status >= { idle: 1, scanning: 2, reviewing: 3, applied: 4 }[step] ? 'text-on-surface' : 'text-on-surface-variant'
              }`}>{step === 1 ? 'Upload' : step === 2 ? 'Scan' : step === 3 ? 'Review' : 'Done'}</span>
            </div>
          ))}
        </div>

        {/* Step 1: Upload */}
        {status === 'idle' && (
          <div className="space-y-4 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out">
            <div
              className="relative group rounded-[20px] border-2 border-dashed border-outline-variant bg-surface-container-low/40 p-8 sm:p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-surface-container-low/70 transition-all duration-200"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && e.target.click()}
            >
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" capture="environment" className="hidden" onChange={handleFileChange} aria-label={t(lang, 'chooseFile')} />
              <div className="absolute inset-0 rounded-[18px] bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="relative z-10 flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center shadow-lg shadow-primary/30 transition-all group-hover:scale-110 group-hover:shadow-primary/50">
                  <Icon name="upload_file" size={28} fill={1} />
                </div>
                <p className="text-label-lg text-on-surface font-medium">{fileName || t(lang, 'chooseFile')}</p>
                <p className="text-body-sm text-on-surface-variant leading-relaxed">{t(lang, 'fileHint')}</p>
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-on-surface-variant font-medium">
                <span className="px-2 py-1 rounded bg-outline-variant/10">{t(lang, 'supportedFormats')}</span>
              </div>
            </div>
            <button onClick={handleReset} className="w-full py-3 rounded-xl bg-transparent border border-surface-variant text-on-surface-variant font-medium text-sm hover:bg-surface-container-low transition-all active:scale-95">
              {t(lang, 'changeFile')}
            </button>
          </div>
        )}

        {/* Step 2: Scanning */}
        {status === 'scanning' && (
          <div className="flex flex-col items-center gap-4 text-center relative z-10 animate-in zoom-in duration-300 ease-out">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" stroke="#e5e7eb" strokeWidth="8" fill="none" />
                <circle cx="50" cy="50" r="42" stroke="url(#scanGradient)" strokeWidth="8" fill="none" strokeDasharray="264" strokeDashoffset={`calc(264 - ${scanProgress * 2.64})`} strokeLinecap="round" />
                <defs>
                  <linearGradient id="scanGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#22c55e" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[14px] font-black text-primary">{scanProgress}</span>
                <span className="text-[10px] font-bold text-primary/60">%</span>
              </div>
              <Icon name="search" size={20} className="absolute inset-0 flex items-center justify-center opacity-0 animate-[bounce_2s_infinite] text-primary-fixed fill-primary-fixed" style={{ animationDelay: '1s' }} />
            </div>
            <div className="space-y-1">
              <p className="text-label-lg text-on-surface font-medium">{t(lang, 'scanningReport')}</p>
              <p className="text-body-sm text-on-surface-variant">{t(lang, 'extractingBiomarkers')}</p>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden mt-2">
              <div className={`h-full rounded-full bg-gradient-to-r from-primary via-secondary to-primary-fixed transition-all duration-300 w-[${scanProgress}%]`} />
            </div>
          </div>
        )}

        {/* Step 3: Review extracted values */}
        {status === 'reviewing' && (
          <div className="space-y-4 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out">
            <div>
              <h4 className="text-label-lg text-on-surface font-bold mb-1">{t(lang, 'extractedValues')}</h4>
              <p className="text-body-sm text-on-surface-variant">{t(lang, 'reviewBeforeApply')}</p>
            </div>
            <div className="max-h-[260px] overflow-y-auto pr-1 space-y-2">
              {preview.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-outline-variant/10 flex items-center justify-center text-outline-variant mb-3">
                    <Icon name="highlight_off" size={24} />
                  </div>
                  <p className="text-body-sm text-on-surface-variant">{t(lang, 'noBiomarkersFound')}</p>
                </div>
              ) : (
                preview.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/20 hover:bg-surface-container-low/80 transition-all cursor-pointer group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:scale-110 transition-transform">
                        <Icon name="check" size={16} fill={1} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-label-sm text-on-surface font-medium truncate leading-none">{item.label}</p>
                        <p className="text-[11px] text-on-surface-variant">{item.id}</p>
                      </div>
                    </div>
                    <div className="text-right min-w-[64px]">
                      <p className="text-headline-md text-on-surface font-mono font-bold">{item.value}</p>
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">{item.unit || 'value'}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button onClick={handleReset} className="flex-1 py-3 rounded-xl bg-transparent border border-surface-variant text-on-surface-variant font-medium text-sm hover:bg-surface-container-low transition-all active:scale-95">
                {t(lang, 'rescan')}
              </button>
              <button onClick={handleApply} className="flex-1 py-3 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-lg shadow-primary/30 hover:bg-primary/90 hover:shadow-primary/50 transition-all active:scale-95">
                {t(lang, 'applyToSliders')}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Applied */}
        {status === 'applied' && (
          <div className="flex flex-col items-center justify-center gap-3 text-center py-4 relative z-10 animate-in zoom-in duration-300 ease-out">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/20 animate-[bounce_0.6s_ease-in-out_infinite]">
              <Icon name="check_circle" size={36} fill={1} />
            </div>
            <div className="space-y-1">
              <h4 className="text-label-lg text-on-surface font-bold">{t(lang, 'valuesApplied')}</h4>
              <p className="text-body-sm text-on-surface-variant">{t(lang, 'bioAgeRecalculated')}</p>
            </div>
            <button onClick={onClose} className="w-full py-3 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-lg shadow-primary/30 hover:bg-primary/90 hover:shadow-primary/50 transition-all active:scale-95">
              {t(lang, 'doneBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
function WelcomePage({ onGetStarted, lang = 'en', onChangeLang }) {
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col justify-between relative overflow-hidden selection:bg-secondary-container selection:text-on-secondary-container">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-primary-fixed/40 blur-3xl"></div>
        <div className="absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-secondary-container/30 blur-3xl"></div>
        <div className="absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-surface-container-high/60 blur-3xl"></div>
      </div>
      <div className="h-12 w-full shrink-0"></div>
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-margin text-center">
        <div className="emblem-3d-stage relative flex items-center justify-center mb-space-xl max-w-full">
          <div className="aura-glow absolute w-40 h-40 min-[400px]:w-48 min-[400px]:h-48 rounded-full bg-gradient-to-tr from-secondary-container/70 via-primary-fixed/60 to-secondary-fixed/50 blur-2xl" />
          <div className="orbit-ring absolute w-36 h-36 min-[400px]:w-40 min-[400px]:h-40 rounded-full border border-secondary/20 border-dashed"></div>
          <div className="emblem-3d-card relative w-32 h-32 rounded-full bg-surface-container-lowest/85 backdrop-blur-xl border border-surface-container-lowest shadow-xl flex items-center justify-center p-space-lg">
            <div className="absolute inset-1 rounded-full bg-gradient-to-b from-surface-container-lowest/90 to-surface-container-low/40 pointer-events-none"></div>
            <img alt="OPTM Health Care Logo" className="relative z-10 w-20 h-20 object-contain drop-shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfTlmgrgaaeDvFW2KM6X-0RWfufuZyv2SQXhCy6fpoJyA5lPCY66bqP1wAeBB7hHRJqNxoU9zd7Z4tEXaDOc4LFfMugLGvMOGmoRN83wVROnGFeJwzX6sTJBa4am4RiM8Vp_5yOAKcs8lfURW0-07xTQus4OXfdVxUjVIYxt-DOmNuVeZ2vHNzuG0z7CHgbyv7yDBb5y-HrPmt9UHnL82RmRpivZkOQLrXup8S8R77zllfUv5P1OOI" />
          </div>
        </div>
        <div className="w-full max-w-xs mx-auto space-y-space-sm min-w-0">
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary tracking-tight break-words">OPTM Health Care</h1>
          <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed break-words">
            {t(lang, 'welcomeTagline')}
          </p>
        </div>
      </main>
      <footer className="relative z-10 w-full px-margin pb-space-xl pt-space-md flex flex-col items-center gap-space-md">
        {onChangeLang && <LanguageSwitcher lang={lang} onChange={onChangeLang} />}
        <button
          onClick={onGetStarted}
          className="w-full max-w-sm min-h-[52px] rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg shadow-lg shadow-primary-container/20 hover:bg-primary active:scale-98 transition-all duration-200 flex items-center justify-center gap-space-sm"
        >
          <span>{t(lang, 'getStarted')}</span>
          <span className="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
        </button>
        <div className="inline-flex items-center gap-space-xs px-space-md py-space-xs rounded-full bg-surface-container-lowest/75 backdrop-blur-md border border-outline-variant/40 shadow-sm">
          <span className="material-symbols-outlined text-[14px] text-secondary" data-icon="verified_user" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant whitespace-nowrap">{t(lang, 'hipaa')}</span>
        </div>
      </footer>
    </div>
  );
}
function DashboardPage({ data, navTo, lang = 'en', activeModel, handleModelChange, handleScan }) {
  const medsTakenCount = data.medications.filter((m) => m.taken).length;
  const medsTotal = data.medications.length;
  const exerciseCompleted = data.exercises.filter((e) => e.completed).length;
  const exerciseProgress = Math.round((exerciseCompleted / Math.max(data.exerciseTotal, 1)) * 100);
  const bio = useMemo(() => calcBioLeg(activeModel, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge, activeModel]);

  return (
    <div className="fixed inset-0 z-10 bg-background overflow-y-auto overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="absolute top-72 -left-20 w-64 h-64 rounded-full bg-emerald-200/25 blur-3xl" />
      </div>
      <header className="relative z-10 max-w-md mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <div className="flex items-center justify-between mb-4">
          <div className="inline-flex items-center gap-1.5 bg-white/75 backdrop-blur-md border border-white/80 px-2.5 py-1 rounded-full shadow-sm">
            <span className="w-2 h-2 rounded-full bg-teal-600" />
            <span className="text-[11px] font-semibold tracking-wide text-teal-950/80">{t(lang, 'optmHealthcare')}</span>
          </div>
          <div className="flex items-center gap-2">
            <InstallAppButton lang={lang} />
            <button
              onClick={handleScan}
              className="p-1.5 rounded-full bg-surface-container-low text-on-surface-variant border border-surface-variant hover:bg-surface-container-low/80 transition-all"
              title="Scan Lab Report"
            >
              <Icon name="upload_file" size={16} />
            </button>
          </div>
          <button onClick={() => navTo('profile')} className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-slate-700 hover:text-teal-700 transition-all duration-200" aria-label={t(lang, 'openProfile')}>
            <Icon name="person" size={20} />
          </button>
        </div>
        <p className="text-[13px] font-medium text-slate-500">{t(lang, 'goodMorning')}</p>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 mt-1">
          {t(lang, 'hello', { name: data.patientName.split(' ')[0] })} <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-[13px] text-slate-500 mt-1">{t(lang, 'recoveryOnTrack')}</p>
      </header>

      <main className="relative z-10 max-w-md mx-auto px-4 space-y-4 mt-2 pb-28">
        <section className="grid grid-cols-3 gap-2">
          <button onClick={() => navTo('progress')} className="glass-card rounded-2xl p-3 text-left hover:bg-white/90 transition-all duration-200 active:scale-[0.99]">
            <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mb-2"><Icon name="sentiment_satisfied" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">{data.painScore}/10</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">{t(lang, 'painScore')}</p>
          </button>
          <button onClick={() => navTo('meds')} className="glass-card rounded-2xl p-3 text-left hover:bg-white/90 transition-all duration-200 active:scale-[0.99]">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2"><Icon name="medication" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">{medsTakenCount}/{medsTotal}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">{t(lang, 'medsTaken')}</p>
          </button>
          <div className="glass-card rounded-2xl p-3 text-left">
            <div className="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mb-2"><Icon name="local_fire_department" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">{t(lang, 'dayN', { n: data.recoveryDay })}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">{t(lang, 'recoveryDayLabel')}</p>
          </div>
        </section>

        <section className="relative rounded-[24px] p-5 text-white overflow-hidden shadow-[0_16px_34px_-10px_rgba(13,74,84,0.5)] bg-gradient-to-br from-[#0D4A54] to-[#147A82]">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 blur-xl" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-white/90 text-[12px] font-medium">
                <Icon name="track_changes" size={16} fill={1} />
                <span>{t(lang, 'todaysMobilityGoal')}</span>
              </div>
              <h2 className="text-[22px] font-bold tracking-tight leading-snug">{t(lang, 'dailyExerciseProgress')}</h2>
              <p className="text-[13px] text-white/85">{t(lang, 'exercisesComplete', { done: exerciseCompleted, total: data.exerciseTotal })}</p>
            </div>
            <button onClick={() => navTo('care-plan')} className="w-11 h-11 rounded-full bg-white text-[#0D4A54] flex items-center justify-center shadow-md hover:scale-[1.03] active:scale-95 transition-transform shrink-0" aria-label={t(lang, 'openCarePlan')}>
              <Icon name="chevron_right" size={24} fill={1} />
            </button>
          </div>
          <div className="relative z-10 mt-4 flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full bg-white/25 overflow-hidden">
              <div className="h-full rounded-full bg-[#6df5e1] transition-all duration-700" style={{ width: `${exerciseProgress}%` }} />
            </div>
            <span className="text-[12px] font-semibold text-white/95 shrink-0">{exerciseProgress}%</span>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-4">
          <button onClick={() => navTo('progress')} className="w-full text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
                  <Icon name="timer" size={18} fill={1} />
                </div>
                <div className="min-w-0">
                  <p className="text-label-lg text-on-surface">{t(lang, 'biolegClock')}</p>
                  <p className="text-body-sm text-on-surface-variant truncate">{t(lang, 'bioVsChronoSub')}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-headline-md text-primary">{bio.bioAge} {t(lang, 'yrs')}</p>
                <p className={`text-[11px] mt-0.5 ${bio.deltaAge <= 0 ? 'text-secondary' : 'text-tertiary'}`}>
                  {bio.deltaAge <= 0 ? t(lang, 'onTrackYounger') : t(lang, 'yrsGap', { n: bio.deltaAge })}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-surface-container-low overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(10, (data.chronoAge / Math.max(bio.bioAge, 1)) * 70))}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-secondary font-medium inline-flex items-center gap-1">{t(lang, 'viewFullClock')} <Icon name="chevron_right" size={14} /></p>
          </button>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">{t(lang, 'careSchedule')}</h2>
            <button onClick={() => navTo('progress')} className="inline-flex items-center text-[12px] font-semibold text-slate-500 hover:text-teal-700 transition-all duration-200">
              {t(lang, 'viewProgress')} <Icon name="chevron_right" size={16} />
            </button>
          </div>
          <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <Icon name="calendar_today" size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[14px] font-semibold text-slate-900">{t(lang, 'tomorrow1030')}</p>
                  <span className="text-[10px] font-semibold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-full">{t(lang, 'in22hrs')}</span>
                </div>
                <p className="text-[12px] text-slate-500 truncate">{t(lang, 'doctorSub')}</p>
              </div>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img alt="Dr. Ananya Sharma" className="w-10 h-10 rounded-full object-cover ring-2 ring-white shrink-0" src="https://images.unsplash.com/photo-1559839734-2d71e8288e59?w=100&q=70&auto=format&fit=crop" />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-slate-900 truncate">Dr. Ananya Sharma</p>
                <p className="text-[12px] text-slate-500 truncate">{t(lang, 'doctorRole')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100 flex items-center justify-center transition-all duration-200" aria-label={t(lang, 'messageDoctor')}><Icon name="chat" size={18} /></button>
              <button className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100 flex items-center justify-center transition-all duration-200" aria-label={t(lang, 'callDoctor')}><Icon name="call" size={18} /></button>
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">{t(lang, 'recentActivity')}</h2>
            <button onClick={() => navTo('progress')} className="inline-flex items-center text-[12px] font-semibold text-slate-500 hover:text-teal-700 transition-all duration-200">
              {t(lang, 'seeAll')} <Icon name="chevron_right" size={16} />
            </button>
          </div>
          <div className="space-y-2">
            {[
              { icon: 'check', iconBg: 'bg-emerald-600 text-white', title: t(lang, 'act1Title'), subtitle: t(lang, 'act1Sub') },
              { icon: 'medication', iconBg: 'bg-teal-100 text-teal-700', title: t(lang, 'act2Title'), subtitle: t(lang, 'act2Sub') },
              { icon: 'edit_note', iconBg: 'bg-cyan-100 text-cyan-700', title: t(lang, 'act3Title'), subtitle: t(lang, 'act3Sub', { n: data.painScore }) },
            ].map((item) => (
              <div key={item.title} className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-full ${item.iconBg} flex items-center justify-center shrink-0`}>
                    <Icon name={item.icon} size={18} fill={1} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[12px] text-slate-500 truncate">{item.subtitle}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <BottomNav active="home" onSelect={navTo} lang={lang} />
    </div>
  );
}

function ProgressPage({ data, navTo, onUpdateData, lang = 'en', activeModel, handleModelChange, showUploadModal, setShowUploadModal }) {
  const results = useMemo(() => calcBioLeg(activeModel, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge, activeModel]);
  const [range, setRange] = useState('7d');
  const [painVal, setPainVal] = useState(data.painScore);
  const [note, setNote] = useState(data.notes || '');
  const [saved, setSaved] = useState(false);
  const [showEditPanel, setShowEditPanel] = useState(false);

  // Range stats are computed from the patient's own dailyLog entries
  // (keyed by calendar date), never hardcoded. With no entries in range,
  // fall back to the currently displayed pain score.
  const rangeConfig = useMemo(() => {
    const days = { '7d': 7, '30d': 30, '90d': 90 }[range] || 7;
    const log = data.dailyLog && typeof data.dailyLog === 'object' ? data.dailyLog : {};
    const cutoff = shiftDateKey(todayKey(), -(days - 1));
    const entries = Object.entries(log)
      .filter(([k, v]) => k >= cutoff && v && typeof v.painScore === 'number')
      .sort(([a], [b]) => (a < b ? -1 : 1));
    if (entries.length === 0) {
      return { avgPain: (typeof data.painScore === 'number' ? data.painScore : 0).toFixed(1), romGain: '—°', loggedDays: 0 };
    }
    const avg = entries.reduce((s, [, v]) => s + v.painScore, 0) / entries.length;
    // ROM is derived per entry exactly as the check-in derives it, so the
    // gain is the change between the first and last logged day in range.
    const romOf = (pain) => Math.min(135, Math.max(40, 70 + Math.floor((10 - pain) * 6)));
    const gain = romOf(entries[entries.length - 1][1].painScore) - romOf(entries[0][1].painScore);
    return {
      avgPain: avg.toFixed(1),
      romGain: `${gain >= 0 ? '+' : ''}${gain}°`,
      loggedDays: entries.length,
    };
  }, [range, data.dailyLog, data.painScore]);

  const painMeta = useMemo(() => {
    const v = Number(painVal);
    if (v === 0) return { label: t(lang, 'painNone'), badge: 'bg-secondary-container text-on-secondary-container' };
    if (v <= 2) return { label: t(lang, 'painMild'), badge: 'bg-secondary-container text-on-secondary-container' };
    if (v <= 6) return { label: t(lang, 'painModerate'), badge: 'bg-primary-fixed text-on-primary-fixed-variant' };
    return { label: t(lang, 'painSevere'), badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant' };
  }, [painVal, lang]);

  // Chart reads the most recent 14 daily entries (from painHistory, keyed
  // by date `id`) sorted chronologically — never the oldest entries, and
  // never duplicate weekday keys.
  const chartPoints = useMemo(() => {
    const history = Array.isArray(data.painHistory) ? data.painHistory : [];
    const withIds = history.map((p, i) => ({
      ...p,
      id: p.id || `seed-${i}`,
      dayKey: p.id && /^\d{4}-\d{2}-\d{2}$/.test(p.id) ? p.id : `seed-${i}`,
    }));
    const real = withIds.filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.dayKey)).sort((a, b) => (a.dayKey < b.dayKey ? -1 : 1));
    const last14 = real.slice(-14);
    if (last14.length > 0) return last14;
    return withIds.slice(-14);
  }, [data.painHistory]);
  const width = 320;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const xFor = (i) => padX + (i * innerW) / Math.max(chartPoints.length - 1, 1);
  const yPain = (v) => padY + (1 - v / 10) * innerH;
  const yRom = (v) => padY + (1 - v / 100) * innerH;
  const painPath = chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yPain(p.pain).toFixed(1)}`).join(' ');
  const romPath = chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yRom(p.rom).toFixed(1)}`).join(' ');
  const romArea = `${romPath} L ${xFor(chartPoints.length - 1).toFixed(1)} ${(height - padY).toFixed(1)} L ${xFor(0).toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  // Keep the slider and notes box in sync with persisted data (patient
  // switch, reload) instead of freezing their first-render values.
  useEffect(() => { setPainVal(data.painScore ?? 0); }, [data.painScore]);
  useEffect(() => { setNote(data.notes || ''); }, [data.notes]);

  // Notes auto-save (debounced): typing persists to data immediately, so a
  // note is never lost just because "Save check-in" wasn't tapped.
  const noteDebounceRef = useRef(null);
  const handleNoteChange = (value) => {
    setNote(value);
    if (noteDebounceRef.current) clearTimeout(noteDebounceRef.current);
    noteDebounceRef.current = setTimeout(() => {
      onUpdateData({ notes: value });
    }, 600);
  };
  useEffect(() => () => { if (noteDebounceRef.current) clearTimeout(noteDebounceRef.current); }, []);

  const saveCheckin = () => {
    const today = todayKey();
    // Build from the full stored history (not the chart's last-14 view) so
    // older entries are never dropped, and dedupe by today's date id.
    const fullHistory = Array.isArray(data.painHistory) ? data.painHistory : [];
    const rom = Math.min(135, Math.max(40, 70 + Math.floor((10 - Number(painVal)) * 6)));
    const nextHistory = [...fullHistory];
    const existingIdx = nextHistory.findIndex((p) => p.id === today);
    if (existingIdx >= 0) {
      nextHistory[existingIdx] = { ...nextHistory[existingIdx], pain: Number(painVal), rom };
    } else {
      nextHistory.push({ id: today, day: new Date().toLocaleDateString(undefined, { weekday: 'short' }), pain: Number(painVal), rom });
    }
    // One entry per day; streak/recoveryDay are recomputed from dailyLog
    // inside onUpdateData, so repeat saves today never inflate the streak.
    onUpdateData({
      painScore: Number(painVal),
      painHistory: nextHistory,
      notes: note,
      lastCheckIn: today,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const handleScan = () => {
    setShowUploadModal(true);
  };

  return (
    <PageShell lang={lang} title={t(lang, 'page_progress')} onBack={() => navTo('home')} navActive="progress" onSelectNav={navTo}>
      <MilestoneBadges streak={data.streak} lang={lang} />

      {/* BioLeg Clock Section — stunning glass clock with prominent scan at bottom */}
      <section className="relative overflow-hidden rounded-[30px] p-5 bg-gradient-to-br from-surface-container-low to-white shadow-[0_20px_40px_-12px_rgba(0,54,65,0.25)] border border-surface-variant/50 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
        {/* Decorative glow blobs */}
        <div className="absolute -top-24 -right-16 w-64 h-64 rounded-full bg-primary-fixed/40 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/3 left-12 w-48 h-48 rounded-full bg-secondary-fixed/30 blur-[80px] pointer-events-none" />
        <div className="absolute top-1/4 left-8 w-32 h-32 rounded-full bg-tertiary-fixed/40 blur-[60px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center gap-4 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 w-full px-2 mb-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary shadow-sm shrink-0">
                <Icon name="timer" size={22} fill={1} />
              </div>
              <div className="min-w-0">
                <h3 className="text-headline-md text-on-surface font-bold leading-tight">{t(lang, 'biolegClock')}</h3>
                <p className="text-[11px] text-on-surface-variant font-medium">{t(lang, 'bioClockSubtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleModelChange('cbmi')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all duration-200 border ${activeModel.id === 'cbmi' ? 'bg-primary text-on-primary shadow-xs shadow-primary/40' : 'bg-surface-container-low text-on-surface-variant border-surface-variant hover:bg-surface-container-low/80'}`}
              >
                CBMI
              </button>
              <button
                onClick={() => handleModelChange('cblai')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all duration-200 border ${activeModel.id === 'cblai' ? 'bg-primary text-on-primary shadow-xs shadow-primary/40' : 'bg-surface-container-low text-on-surface-variant border-surface-variant hover:bg-surface-container-low/80'}`}
              >
                CBLAI
              </button>
            </div>
          </div>

          {/* Live bio-age readout strip */}
          <div className="flex items-center justify-between gap-4 min-[400px]:flex-col min-[400px]:items-center min-[400px]:gap-3 w-full px-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary shadow-sm shrink-0">
                <Icon name="timer" size={22} fill={1} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">{t(lang, 'bioLegAge')}</p>
                <span className="text-3xl font-black text-primary whitespace-nowrap">{results.bioAge.toFixed(1)} {t(lang, 'yrs')}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${results.deltaAge <= 0 ? 'bg-emerald-50 border border-emerald-100 text-emerald-700 shadow-sm shadow-emerald-500/30' : 'bg-tertiary-fixed border border-tertiary/30 text-on-tertiary-fixed-variant shadow-sm'}`}>
                {results.deltaAge > 0 ? t(lang, 'yrsVsChrono', { n: `+${results.deltaAge.toFixed(1)}` }) : t(lang, 'yrsVsChrono', { n: results.deltaAge.toFixed(1) })}
              </span>
            </div>
          </div>

          {/* The BioLeg Clock Gauge */}
          <div className="w-full max-w-[460px] mx-auto mt-2">
            <BioLegClockGauge lang={lang} model={activeModel} calcResult={results} />
          </div>

          {/* Key metric chips under the clock */}
          <div className="grid grid-cols-3 gap-2 w-full px-2 min-[360px]:gap-2.5">
            <div className="rounded-2xl bg-white/60 backdrop-blur-sm border border-surface-variant/30 px-2 py-2.5 text-center min-w-0 shadow-sm">
              <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold leading-tight">{t(lang, 'chronoAge')}</p>
              <p className="text-headline-md text-on-surface mt-1 whitespace-nowrap font-bold">{data.chronoAge} {t(lang, 'yrs')}</p>
            </div>
            <div className="rounded-2xl bg-white/60 backdrop-blur-sm border border-surface-variant/30 px-2 py-2.5 text-center min-w-0 shadow-sm">
              <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold leading-tight">{t(lang, 'bioLegAge')}</p>
              <p className="text-headline-md text-primary mt-1 whitespace-nowrap font-bold">{results.bioAge.toFixed(1)} {t(lang, 'yrs')}</p>
            </div>
            <div className="rounded-2xl bg-white/60 backdrop-blur-sm border border-surface-variant/30 px-2 py-2.5 text-center min-w-0 shadow-sm">
              <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold leading-tight">{t(lang, 'ageGap')}</p>
              <p className={`text-headline-md mt-1 whitespace-nowrap font-bold ${results.deltaAge <= 0 ? 'text-secondary' : 'text-tertiary'}`}>{results.deltaAge > 0 ? '+' : ''}{results.deltaAge.toFixed(1)} {t(lang, 'yrs')}</p>
            </div>
          </div>

          {/* Interpretation note */}
          <div className={`w-full p-3.5 rounded-2xl border flex items-start gap-3 mt-2 px-2 ${results.deltaAge <= 0 ? 'bg-emerald-50/60 border-emerald-100 text-emerald-800 shadow-sm shadow-emerald-500/20' : 'bg-tertiary-fixed/60 border-tertiary/30 text-on-tertiary-fixed-variant shadow-sm'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${results.deltaAge <= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-tertiary/20 text-tertiary'}`}>
              <Icon name="auto_awesome" size={18} fill={1} />
            </div>
            <div className="text-xs leading-relaxed min-w-0">
              {results.deltaAge <= 0
                ? t(lang, 'clockOk')
                : t(lang, 'clockGap', { n: Math.abs(results.deltaAge).toFixed(1) })}
            </div>
          </div>

          {/* Scan lab report button — bottom of clock */}
          <button
            onClick={handleScan}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-[24px] bg-gradient-to-br from-primary to-secondary text-on-primary font-bold text-label-lg shadow-xl shadow-primary/35 hover:from-secondary hover:to-primary hover:shadow-primary/50 active:scale-[0.97] transition-all duration-300 border border-white/30 backdrop-blur-sm"
            title="Scan Lab Report"
          >
            <div className="flex items-center justify-center gap-1">
              <Icon name="upload_file" size={20} fill={1} />
              <span>{t(lang, 'scanNow')}</span>
            </div>
            <span className="text-[12px] opacity-90">{t(lang, 'autoApplyBio')}</span>
          </button>
        </div>
      </section>

      {/* Primary Edit Bio Data button — directly below the BioLeg clock */}
      <div className="relative flex justify-center mb-3">
        <div className="absolute -inset-0.5 rounded-[25px] bg-gradient-to-br from-primary via-secondary to-tertiary opacity-30 blur-[8px] pointer-events-none transition-opacity duration-300 group-hover:opacity-60" />
        <button
          onClick={() => setShowEditPanel(true)}
          className="relative z-10 w-full max-w-sm inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-[24px] bg-gradient-to-br from-tertiary via-primary to-secondary text-on-primary font-bold text-label-lg shadow-xl shadow-tertiary/30 group hover:from-primary hover:via-secondary hover:to-tertiary hover:shadow-tertiary/50 active:scale-[0.97] transition-all duration-300 border border-white/30 backdrop-blur-sm"
        >
          <div className="flex items-center justify-center gap-1">
            <Icon name="edit" size={20} fill={1} />
            <span>{t(lang, 'editBioData')}</span>
          </div>
        </button>
      </div>

      {/* Quick actions row: scan report + load benchmark */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <button
          onClick={handleScan}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-[20px] bg-white/70 backdrop-blur-sm border border-surface-variant/40 text-on-surface-variant font-medium shadow-md hover:bg-surface-container-low hover:shadow-lg transition-all duration-300 active:scale-95"
          title="Scan Lab Report"
        >
          <Icon name="upload_file" size={17} fill={1} />
          <span>{t(lang, 'uploadReport')}</span>
        </button>
        <button
          onClick={() => {
            setShowEditPanel(true);
          }}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-[20px] bg-white/70 backdrop-blur-sm border border-surface-variant/40 text-on-surface-variant font-medium shadow-md hover:bg-surface-container-low hover:shadow-lg transition-all duration-300 active:scale-95"
          title="Load benchmark case"
        >
          <Icon name="flag" size={17} fill={1} />
          <span>{t(lang, 'loadBenchmark')}</span>
        </button>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-full shadow-sm">
          {['7d', '30d', '90d'].map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 rounded-full text-label-md transition-all duration-200 ${range === r ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>
              {r}
            </button>
          ))}
        </div>
        <span className="text-label-sm text-secondary bg-secondary-container/50 px-2 py-1 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
          <Icon name="trending_down" size={14} fill={1} /> {t(lang, 'improving')}
        </span>
      </section>

      <section className="grid grid-cols-3 gap-1.5 min-[360px]:gap-2">
        <StatPill icon="healing" iconClass="bg-tertiary-fixed text-on-tertiary-fixed-variant" value={rangeConfig.avgPain} label={t(lang, 'avgPain')} />
        <StatPill icon="accessibility_new" iconClass="bg-primary-fixed text-on-primary-fixed-variant" value={rangeConfig.romGain} label={t(lang, 'romGain')} />
        <StatPill icon="local_fire_department" iconClass="bg-secondary-container text-on-secondary-container" value={t(lang, 'streakDays', { n: data.streak })} label={t(lang, 'dayStreak')} />
      </section>

      <GlassCard className="p-4 space-y-3 relative overflow-hidden rounded-[24px] border border-surface-variant/40 bg-white/70 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
        <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-secondary-fixed/20 blur-[60px] pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 mb-3">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface font-bold">{t(lang, 'painMobilityTrend')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'trendSub')}</p>
          </div>
          <div className="flex items-center gap-3 text-[12px] font-medium text-on-surface-variant shrink-0">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-tertiary" />{t(lang, 'legendPain')}</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-secondary" />{t(lang, 'legendRom')}</span>
          </div>
        </div>
        <div className="relative z-10 rounded-2xl bg-white/50 p-2 border border-surface-variant/20 shadow-sm">
          <svg className="w-full h-40" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t(lang, 'painChartLabel')}>
            <defs>
              <linearGradient id="romFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#006b5f" stopOpacity="0.20" />
                <stop offset="100%" stopColor="#006b5f" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map((i) => {
              const y = padY + (i * innerH) / 3;
              return <line key={i} x1={padX} x2={width - padX} y1={y} y2={y} stroke="#c0c8cb" strokeDasharray="3 3" strokeOpacity="0.45" />;
            })}
            <path d={romArea} fill="url(#romFill)" />
            <path d={romPath} fill="none" stroke="#006b5f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d={painPath} fill="none" stroke="#69001c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 4" />
            {chartPoints.map((p, i) => (
              <g key={p.id}>
                <circle cx={xFor(i)} cy={yRom(p.rom)} r="3.5" fill="#006b5f" stroke="#fff" strokeWidth="1.5" />
                <circle cx={xFor(i)} cy={yPain(p.pain)} r="3.5" fill="#69001c" stroke="#fff" strokeWidth="1.5" />
              </g>
            ))}
          </svg>
          <div className="flex flex-wrap justify-between gap-x-1 px-1 pt-1 text-label-sm text-on-surface-variant">
            {chartPoints.map((p) => (
              <span key={p.id} className="whitespace-nowrap">{p.id && /^\d{4}-\d{2}-\d{2}$/.test(p.id) ? p.id.slice(5) : t(lang, `day_${p.day}`) !== `day_${p.day}` ? t(lang, `day_${p.day}`) : p.day}</span>
            ))}
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-4 space-y-3 relative overflow-hidden rounded-[24px] border border-surface-variant/40 bg-white/70 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out delay-100">
        <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-primary-fixed/20 blur-[60px] pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface font-bold">{t(lang, 'logTodaysPain')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'logPainSub')}</p>
          </div>
          <div className={`px-2.5 py-1 rounded-full text-label-md whitespace-nowrap ${painMeta.badge}`}>{painVal} • {painMeta.label}</div>
        </div>
        <div className="relative z-10 pt-1">
          <div className="w-full h-2 rounded-full bg-gradient-to-r from-secondary via-primary-fixed-dim to-error" />
          <input type="range" min="0" max="10" value={painVal} onChange={(e) => setPainVal(Number(e.target.value))} className="absolute inset-x-0 top-0 w-full h-6 opacity-0 cursor-pointer" aria-label={t(lang, 'painScoreLabel')} />
          <div className="pointer-events-none absolute top-[-5px] w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-primary shadow-md flex items-center justify-center text-[10px] font-bold text-on-surface" style={{ left: `calc(${(painVal / 10) * 100}% - 12px)` }}>
            {painVal}
          </div>
        </div>
        <div className="flex justify-between text-label-sm text-on-surface-variant">
          <span>{t(lang, 'painScale0')}</span><span>{t(lang, 'painScale5')}</span><span>{t(lang, 'painScale10')}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
          <span className={`text-label-sm text-secondary transition-opacity duration-200 ${saved ? 'opacity-100' : 'opacity-0'}`}>{t(lang, 'savedToLog')}</span>
          <button onClick={saveCheckin} className="px-4 py-2 rounded-[16px] bg-primary text-on-primary text-label-md font-medium shadow-sm hover:bg-primary/90 active:scale-95 transition-all">{t(lang, 'saveCheckin')}</button>
        </div>
      </GlassCard>

      <GlassCard className="p-4 space-y-3 relative overflow-hidden rounded-[24px] border border-surface-variant/40 bg-white/70 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out delay-200">
        <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-tertiary-fixed-dim/20 blur-[60px] pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface font-bold">{t(lang, 'recoveryNotes')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'notesSub')}</p>
          </div>
          <span className="text-label-sm text-on-surface-variant shrink-0">{t(lang, 'privateNote')}</span>
        </div>
        <div className="relative z-10 flex flex-wrap gap-1.5">
          {['noteTag1', 'noteTag2', 'noteTag3', 'noteTag4'].map((tagKey) => {
            const tag = t(lang, tagKey);
            return (
              <button key={tagKey} onClick={() => handleNoteChange(note.includes(tag) ? note : `${note} ${tag}.`)} className={`px-2.5 py-1 rounded-full text-label-sm transition-all duration-200 ${note.includes(tag) ? 'bg-secondary-container text-on-secondary-container shadow-sm' : 'bg-white/60 border border-surface-variant/40 text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container hover:shadow-sm'}`}>
                {tag}
              </button>
            );
          })}
        </div>
        <textarea value={note} onChange={(e) => handleNoteChange(e.target.value)} placeholder={t(lang, 'notesPlaceholder')} aria-label={t(lang, 'recoveryNotes')} rows={3} className="w-full rounded-[20px] bg-white/60 border border-surface-variant/30 p-3 text-body-md text-on-surface placeholder:text-on-surface-variant/70 outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
      </GlassCard>

      {/* BioLeg Edit Data Panel — dropdown below the clock */}
      {showEditPanel && (
        <BioLegEditPanel
          isOpen={showEditPanel}
          onClose={() => setShowEditPanel(false)}
          data={data}
          onUpdateData={onUpdateData}
          activeModel={activeModel}
          lang={lang}
        />
      )}
    </PageShell>
  );
}

function CarePlanPage({ data, onUpdateData, navTo, lang = 'en', activeModel, handleModelChange }) {
  const [filter, setFilter] = useState('all');

  const toggleExercise = (id) => {
    const next = data.exercises.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e));
    const completedCount = next.filter((e) => e.completed).length;
    onUpdateData({ exercises: next, exerciseCompleted: completedCount });
  };

  const filtered = data.exercises.filter((e) => filter === 'all' || e.category === filter);
  const completedCount = data.exercises.filter((e) => e.completed).length;
  const progressPct = Math.round((completedCount / Math.max(data.exerciseTotal, 1)) * 100);

  return (
    <PageShell lang={lang} title={t(lang, 'page_care')} onBack={() => navTo('home')} navActive="care-plan" onSelectNav={navTo}>
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-secondary p-4 text-on-primary shadow-[0_14px_30px_-10px_rgba(0,54,65,0.55)]">
        <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-secondary-fixed/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 left-1/3 h-28 w-28 rounded-full bg-primary-fixed/15 blur-xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-primary-fixed/95 mb-1">
              <Icon name="track_changes" size={16} fill={1} className="text-secondary-fixed" />
              <span className="text-label-md text-primary-fixed">{t(lang, 'todaysMobilityGoal')}</span>
            </div>
            <h2 className="text-headline-lg-mobile text-on-primary">{t(lang, 'keepGoing')}</h2>
            <p className="text-body-sm text-primary-fixed/90 mt-1">{t(lang, 'careCompleted', { done: completedCount, total: data.exerciseTotal })}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Icon name="fitness_center" size={22} />
          </div>
        </div>
        <div className="relative z-10 mt-4 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-on-primary/20">
            <div className="h-full rounded-full bg-secondary-fixed transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="text-label-md text-on-primary">{progressPct}%</span>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2">
        <StatPill icon="check_circle" iconClass="bg-secondary-container text-on-secondary-container" value={completedCount} label={t(lang, 'doneToday')} />
        <StatPill icon="timer" iconClass="bg-primary-fixed text-on-primary-fixed-variant" value="18m" label={t(lang, 'activeTime')} />
        <StatPill icon="local_fire_department" iconClass="bg-tertiary-fixed text-on-tertiary-fixed-variant" value={t(lang, 'streakDays', { n: data.streak })} label={t(lang, 'dayStreak')} />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-headline-md text-on-surface">{t(lang, 'prescribedRoutine')}</h3>
          <span className="text-label-sm text-secondary bg-secondary-container/40 px-2 py-1 rounded-full whitespace-nowrap shrink-0">{t(lang, 'phaseWeek')}</span>
        </div>
        <div className="relative -mx-1 px-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['all', 'muscle', 'joint', 'cartilage', 'flexibility'].map((cat) => {
              const active = filter === cat;
              return (
                <button key={cat} onClick={() => setFilter(cat)} className={`shrink-0 rounded-full px-4 py-2 text-label-md whitespace-nowrap transition-all duration-200 ${active ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'}`}>
                  {t(lang, `cat_${cat}`)}
                </button>
              );
            })}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent" aria-hidden="true" />
        </div>
      </section>

      <section className="space-y-3">
        {filtered.map((ex) => {
          const style = categoryColors[ex.category];
          const isDone = ex.completed;
          const exKey = ex.id === 'e1' || ex.id === 'e2' || ex.id === 'e3' || ex.id === 'e4' ? ex.id : null;
          const exTitle = t(lang, `${exKey}_title`);
          const exTip = t(lang, `${exKey}_tip`);
          return (
            <article key={ex.id} className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-container">
                  <img className="h-full w-full object-cover" src="https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=300&q=70&auto=format&fit=crop" alt="" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
                  <span className="absolute bottom-1.5 right-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">0:{String(ex.duration).padStart(2, '0')}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-label-sm ${style.bg} ${style.text}`}>{t(lang, `cat_${ex.category}`)}</span>
                      <h4 className="mt-1.5 text-label-lg text-on-surface leading-snug">{exTitle}</h4>
                    </div>
                    <button className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${isDone ? 'bg-secondary text-on-secondary shadow-sm' : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container'}`} onClick={() => toggleExercise(ex.id)} aria-label={isDone ? t(lang, 'markIncomplete', { title: exTitle }) : t(lang, 'markComplete', { title: exTitle })} aria-pressed={isDone}>
                      <Icon name={isDone ? 'check' : 'radio_button_unchecked'} size={18} fill={isDone ? 1 : 0} />
                    </button>
                  </div>
                  <p className="text-body-sm text-on-surface-variant mt-1">
                    {ex.reps
                      ? t(lang, 'setsHold', { sets: ex.sets, reps: t(lang, 'repsPart', { n: ex.reps }), hold: ex.hold })
                      : t(lang, 'setsHoldNoReps', { sets: ex.sets, hold: ex.hold })}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                <div className="flex items-center gap-1.5 rounded-full bg-tertiary-fixed/40 px-2.5 py-1 text-on-tertiary-fixed-variant min-w-0 max-w-full">
                  <Icon name="info" size={14} className="shrink-0" />
                  <span className="text-label-sm leading-tight">{exTip}</span>
                </div>
                <span className={`text-label-sm px-2 py-1 rounded-full whitespace-nowrap ${isDone ? 'text-secondary bg-secondary-container/40' : 'text-on-surface-variant bg-surface-container-low'}`}>{isDone ? t(lang, 'completed') : t(lang, 'pending')}</span>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass-card rounded-2xl p-6 text-center">
            <p className="text-label-lg text-on-surface">{t(lang, 'noExercises')}</p>
            <p className="text-body-sm text-on-surface-variant mt-1">{t(lang, 'noExercisesSub')}</p>
          </div>
        )}
      </section>
    </PageShell>
  );
}

function MedsPage({ data, onUpdateData, navTo, lang = 'en', activeModel, handleModelChange }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMed, setNewMed] = useState({ name: '', dose: '', time: '', qty: '' });

  const pkgId = data.treatmentPackageId || DEFAULT_PACKAGE_ID;
  const pkg = TREATMENT_PACKAGES[pkgId] || TREATMENT_PACKAGES[DEFAULT_PACKAGE_ID];
  const packageMeds = (data.medications || []).filter((m) => m.source === 'package');
  const manualMeds = (data.medications || []).filter((m) => m.source !== 'package');
  const allMeds = [...packageMeds, ...manualMeds];

  const toggleMed = (id) => {
    onUpdateData({ medications: allMeds.map((m) => (m.id === id ? { ...m, taken: !m.taken } : m)) });
  };

  const removeManualMed = (id) => {
    onUpdateData({ medications: allMeds.filter((m) => !(m.id === id && m.source !== 'package')) });
  };

  const addMedication = (e) => {
    e.preventDefault();
    if (!newMed.name.trim()) return;
    const med = {
      id: `manual-${Date.now()}`,
      name: newMed.name.trim(),
      dose: newMed.dose.trim() || t(lang, 'asPrescribed'),
      time: newMed.time.trim() || t(lang, 'asScheduled'),
      qty: newMed.qty ? Number(newMed.qty) : null,
      taken: false,
      type: 'Oral',
      source: 'manual',
    };
    onUpdateData({ medications: [...allMeds, med] });
    setNewMed({ name: '', dose: '', time: '', qty: '' });
    setShowAddModal(false);
  };

  const changePackage = (nextId) => {
    const nextPkgMeds = buildPackageMeds(nextId, packageMeds);
    onUpdateData({ treatmentPackageId: nextId, medications: [...nextPkgMeds, ...manualMeds] });
  };

  const medsTakenCount = allMeds.filter((m) => m.taken).length;
  const total = Math.max(allMeds.length, 1);
  const adherence = Math.round((medsTakenCount / total) * 100);
  const dueCount = allMeds.filter((m) => !m.taken).length;

  const renderMedRow = (med, allowRemove) => {
    const isTaken = med.taken;
    return (
      <div key={med.id} className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 shrink-0 ${isTaken ? 'bg-secondary text-on-secondary' : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container'}`} onClick={() => toggleMed(med.id)} aria-label={isTaken ? t(lang, 'markNotTaken', { name: med.name }) : t(lang, 'markTaken', { name: med.name })} aria-pressed={isTaken}>
            <Icon name={isTaken ? 'check' : 'radio_button_unchecked'} size={18} fill={isTaken ? 1 : 0} />
          </button>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${med.type === 'Topical' ? 'bg-secondary-container text-on-secondary-container' : 'bg-primary-fixed text-on-primary-fixed'}`}>
            <Icon name={med.type === 'Topical' ? 'healing' : 'pill'} size={20} fill={1} />
          </div>
          <div className="min-w-0">
            <p className={`text-label-lg truncate ${isTaken ? 'text-on-surface-variant line-through decoration-outline-variant' : 'text-on-surface'}`}>{med.name}</p>
            <p className="text-body-sm text-on-surface-variant truncate">
              {med.dose}{med.qty ? t(lang, 'qtyPart', { n: med.qty }) : ''} • {med.time}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-2.5 py-1 rounded-full text-label-sm whitespace-nowrap ${isTaken ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-high text-on-surface-variant'}`}>{isTaken ? t(lang, 'taken') : t(lang, 'due')}</span>
          {allowRemove && (
            <button onClick={() => removeManualMed(med.id)} className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-tertiary flex items-center justify-center" aria-label={t(lang, 'removeMed', { name: med.name })}>
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <PageShell lang={lang} title={t(lang, 'page_meds')} onBack={() => navTo('home')} navActive="meds" onSelectNav={navTo}>
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-secondary text-on-primary p-4 shadow-[0_14px_30px_-10px_rgba(0,54,65,0.55)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 opacity-90">
              <Icon name="verified" size={18} fill={1} />
              <span className="text-label-md uppercase tracking-wider">{t(lang, 'adherence')}</span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-headline-xl">{adherence}%</span>
              <span className="text-body-sm opacity-90">{adherence >= 90 ? t(lang, 'greatConsistency') : t(lang, 'keepBuildingHabit')}</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-full bg-on-primary/15 backdrop-blur-md flex items-center justify-center shrink-0">
            <Icon name="trending_up" size={22} />
          </div>
        </div>
        <div className="mt-4">
          <div className="w-full h-2.5 rounded-full bg-on-primary/20 overflow-hidden">
            <div className="h-full rounded-full bg-secondary-fixed transition-all duration-500" style={{ width: `${adherence}%` }} />
          </div>
          <div className="flex items-center justify-between text-label-sm opacity-85 mt-1.5">
            <span>{t(lang, 'dosesTaken', { done: medsTakenCount, total: allMeds.length })}</span>
            <span>{t(lang, 'goal90')}</span>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-label-sm text-primary uppercase tracking-wider">{t(lang, 'treatmentPackage')}</p>
            <h2 className="text-headline-md text-on-surface mt-1">{t(lang, 'yourPackage')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'packageDesc')}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
            <Icon name="inventory_2" size={20} fill={1} />
          </div>
        </div>
        <label className="block">
          <span className="text-label-md text-on-surface-variant">{t(lang, 'selectedPackage')}</span>
          <select value={pkgId} onChange={(e) => changePackage(e.target.value)} aria-label={t(lang, 'selectedPackage')} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20">
            {Object.entries(TREATMENT_PACKAGES).map(([id, p]) => (
              <option key={id} value={id}>{pkgLabel(lang, p)}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-label-sm">{pkg.grade}</span>
          <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-label-sm">{pkgLimbsLabel(lang, pkg)}</span>
          <span className="px-2.5 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container text-label-sm">{pkgDurationLabel(lang, pkg)}</span>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2">
        <StatPill icon="medication" iconClass="bg-primary-fixed text-on-primary-fixed" value={allMeds.length} label={t(lang, 'activeMeds')} />
        <StatPill icon="inventory" iconClass="bg-secondary-container text-on-secondary-container" value={packageMeds.length} label={t(lang, 'inPackage')} />
        <StatPill icon="schedule" iconClass="bg-surface-container-high text-on-surface" value={dueCount} label={t(lang, 'dueToday')} />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">{t(lang, 'packageMedicines')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'packageMedicinesSub')}</p>
          </div>
        </div>
        <div className="space-y-2">
          {packageMeds.map((med) => renderMedRow(med, false))}
          {packageMeds.length === 0 && (
            <div className="glass-card rounded-2xl p-4 text-center">
              <p className="text-label-lg text-on-surface">{t(lang, 'noPackageMeds')}</p>
              <p className="text-body-sm text-on-surface-variant mt-1">{t(lang, 'noPackageMedsSub')}</p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">{t(lang, 'additionalMedicines')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'additionalSub')}</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary text-on-primary text-label-md shadow-sm active-scale transition-transform">
            <Icon name="add" size={16} />
            <span>{t(lang, 'addBtn')}</span>
          </button>
        </div>
        <div className="space-y-2">
          {manualMeds.map((med) => renderMedRow(med, true))}
          {manualMeds.length === 0 && (
            <div className="glass-card rounded-2xl p-4 text-center border border-dashed border-outline-variant/40">
              <p className="text-label-lg text-on-surface">{t(lang, 'noAdditional')}</p>
              <p className="text-body-sm text-on-surface-variant mt-1">{t(lang, 'noAdditionalSub')}</p>
            </div>
          )}
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed-variant shrink-0">
            <Icon name="info" size={20} />
          </div>
          <div>
            <p className="text-label-lg text-on-surface">{t(lang, 'medReminderTitle')}</p>
            <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">{t(lang, 'medReminderBody')}</p>
          </div>
        </div>
      </section>

      {showAddModal && (
        <div className="fixed inset-0 z-[60] bg-on-surface/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest p-4 shadow-2xl border border-outline-variant/20 mb-20 sm:mb-0">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-headline-md text-on-surface">{t(lang, 'addMedicine')}</h3>
                <p className="text-body-sm text-on-surface-variant">{t(lang, 'addMedicineSub')}</p>
              </div>
              <button className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center hover:bg-surface-container-high" onClick={() => setShowAddModal(false)} aria-label={t(lang, 'close')}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <form onSubmit={addMedication} className="space-y-3">
              <label className="block">
                <span className="text-label-md text-on-surface-variant">{t(lang, 'medicineName')}</span>
                <input value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="e.g. Phyto Crystal" aria-label={t(lang, 'medicineName')} required />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-label-md text-on-surface-variant">{t(lang, 'dosageInstruction')}</span>
                  <input value={newMed.dose} onChange={(e) => setNewMed({ ...newMed, dose: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder={t(lang, 'asPrescribed')} aria-label={t(lang, 'dosageInstruction')} />
                </label>
                <label className="block">
                  <span className="text-label-md text-on-surface-variant">{t(lang, 'qtyOptional')}</span>
                  <input value={newMed.qty} onChange={(e) => setNewMed({ ...newMed, qty: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="1" inputMode="numeric" aria-label={t(lang, 'qtyOptional')} />
                </label>
              </div>
              <label className="block">
                <span className="text-label-md text-on-surface-variant">{t(lang, 'timeLabel')}</span>
                <input value={newMed.time} onChange={(e) => setNewMed({ ...newMed, time: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="8:00 AM" aria-label={t(lang, 'timeLabel')} />
              </label>
              <button className="w-full py-3 rounded-full bg-primary text-on-primary text-label-lg shadow-sm active-scale transition-transform" type="submit">{t(lang, 'saveMedicine')}</button>
            </form>
          </div>
        </div>
      )}

      {/* Video Library — how to apply medicine */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">{t(lang, 'howToApply')}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{t(lang, 'howToApplySub')}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
            <Icon name="play_circle" size={20} fill={1} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              id: 'knee-relief',
              title: t(lang, 'vid1Title'),
              src: videoSrc('knee-relief.mp4'),
              thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=70&auto=format&fit=crop',
            },
            {
              id: 'leg-massage',
              title: t(lang, 'vid2Title'),
              src: videoSrc('leg-massage.mp4'),
              thumbnail: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=70&auto=format&fit=crop',
            },
          ].map((video) => (
            <HowToApplyVideo key={video.id} video={video} hint={t(lang, 'tapPlayPause')} />
          ))}
        </div>
        <div className="rounded-xl bg-secondary-container/50 p-3 border border-secondary-container/30">
          <div className="flex items-center gap-2">
            <Icon name="info" size={16} fill={1} className="text-on-secondary-container" />
            <span className="text-[11px] text-on-secondary-container">{t(lang, 'videosOffline')}</span>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

// Safety net: a render error in one page (e.g. Profile) must never blank
// the whole app. Shows a recoverable fallback with a way back home.
class PageErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error) {
    console.warn('[OPTM] Page render failed', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-10 bg-background overflow-y-auto">
          <div className="max-w-md mx-auto px-4 pt-10">
            <div className="glass-card rounded-2xl p-6 text-center space-y-3">
              <p className="text-headline-md text-on-surface font-bold">Something went wrong on this screen</p>
              <p className="text-body-sm text-on-surface-variant">Your saved data is safe on this device. Go back home and try again.</p>
              <button
                onClick={() => { this.setState({ hasError: false }); this.props.onReset?.(); }}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-sm hover:bg-primary/90 active:scale-95 transition-all"
              >
                Back to home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ProfilePage({ data, navTo, onUpdateData, lang = 'en', onChangeLang, activeModel, handleModelChange, setShowAIReportModal, user, onSignOut, patientName, setPatientName, patients = [], syncStatus = 'idle' }) {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  // Draft for the patient-name field. Typing edits the draft only; the
  // patient actually switches (and data reloads) on Switch / quick-select,
  // so every keystroke does not trigger a reload mid-typing.
  const [nameDraft, setNameDraft] = useState(patientName);
  useEffect(() => { setNameDraft(patientName); }, [patientName]);

  const bio = useMemo(() => calcBioLeg(activeModel, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge, activeModel]);
  // Safe display name for sync messages — anonymous/partial users may lack email.
  const userName = (user?.email?.split('@')[0]) || user?.displayName || 'your account';

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMessage('');
    try {
      if (authMode === 'signup') {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
      setAuthMessage(authMode === 'signup' ? 'Account created — welcome!' : 'Signed in.');
    } catch (err) {
      setAuthMessage(err?.message || 'Authentication failed. Try again.');
    } finally {
      setAuthLoading(false);
    }
  };


  return (
    <PageShell lang={lang} title={t(lang, 'page_profile')} onBack={() => navTo('home')} navActive="profile" onSelectNav={navTo}>
      <section className="relative overflow-hidden rounded-3xl shadow-lg shadow-primary/20">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-container to-secondary" />
        <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-on-primary/10 blur-2xl" />
        <div className="absolute -left-12 -bottom-12 w-44 h-44 rounded-full bg-on-primary/5 blur-2xl" />
        <div className="relative z-10 px-5 pt-6 pb-5 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-on-primary/30 shadow-xl bg-on-primary/15">
            <img className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1544025162-d76694265947?w=200&q=70&auto=format&fit=crop" alt={t(lang, 'page_profile')} />
          </div>
          <h2 className="mt-3 text-headline-md text-on-primary font-semibold">{data.patientName}</h2>
          <p className="text-body-sm text-on-primary/85 mt-0.5">{t(lang, 'patientRole')}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-on-primary/15 text-on-primary max-w-full">
            <Icon name="verified" size={14} fill={1} className="shrink-0" />
            <span className="text-label-sm leading-tight">{t(lang, 'activePlan')}</span>
          </div>
          {user ? (
            <p className="text-xs text-on-primary/60 mt-2 px-2 py-1 rounded-full bg-on-primary/10">
              {syncStatus === 'error'
                ? t(lang, 'syncError')
                : syncStatus === 'saving'
                  ? t(lang, 'syncSaving')
                  : syncStatus === 'saved'
                    ? t(lang, 'dataSynced', { name: userName })
                    : t(lang, 'dataSyncedIdle', { name: userName })}
            </p>
          ) : (
            <p className="text-xs text-on-primary/60 mt-2 px-2 py-1 rounded-full bg-on-primary/10">
              {t(lang, 'dataStoredLocal')}
            </p>
          )}
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        <h3 className="text-headline-md text-on-surface">{t(lang, 'patients')}</h3>
        <p className="text-body-sm text-on-surface-variant">{t(lang, 'patientsSub')}</p>
        <div className="flex items-center gap-2">
          <input
            autoCapitalize="words"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && nameDraft.trim() && nameDraft.trim() !== patientName) setPatientName(nameDraft.trim()); }}
            className="flex-1 px-3 py-2 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20"
            placeholder={t(lang, 'patientNamePlaceholder')}
            aria-label={t(lang, 'patientNamePlaceholder')}
          />
          <button
            onClick={() => setPatientName(nameDraft.trim() || defaultData.patientName)}
            disabled={!nameDraft.trim() || nameDraft.trim() === patientName}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-sm hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
          >
            {nameDraft.trim() === patientName ? t(lang, 'currentPatient') : t(lang, 'switchPatient')}
          </button>
        </div>
        {patients.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {patients
              .filter((name) => name !== patientName)
              .slice(0, 6)
              .map((name) => (
                <button
                  key={name}
                  onClick={() => setPatientName(name)}
                  className="px-3 py-2 rounded-xl text-body-sm font-medium text-on-surface-variant border border-outline-variant/40 hover:bg-surface-container-low/80 hover:text-on-surface transition-all"
                >
                  {name}
                </button>
              ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-3 gap-2.5">
        {[
          { icon: 'timer', label: t(lang, 'bioLegAge'), value: t(lang, 'bioAgeYears', { n: bio.bioAge }) },
          { icon: 'monitoring', label: t(lang, 'currentPain'), value: `${data.painScore}/10` },
          { icon: 'local_fire_department', label: t(lang, 'dayStreak'), value: t(lang, 'dayStreakDays', { n: data.streak }) },
        ].map((tile) => (
          <div key={tile.label} className="glass-card rounded-2xl p-3 flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-full bg-primary-container/30 flex items-center justify-center text-primary shrink-0">
              <Icon name={tile.icon} size={18} fill={1} />
            </div>
            <span className="mt-2 text-body-md font-semibold text-on-surface leading-tight">{tile.value}</span>
            <span className="mt-0.5 text-label-sm text-on-surface-variant leading-tight">{tile.label}</span>
          </div>
        ))}
      </section>

      <section className="glass-card rounded-2xl p-2">
        {[
          { icon: 'badge', label: t(lang, 'patientId'), value: data.patientId },
          { icon: 'person', label: t(lang, 'gender'), value: (
            <select
              value={data.patientGender || ''}
              onChange={(e) => onUpdateData?.({ patientGender: e.target.value || null })}
              aria-label={t(lang, 'gender')}
              className="px-2 py-1 rounded-lg bg-surface-container-low text-on-surface text-body-sm outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">{t(lang, 'genderUnspecified')}</option>
              <option value="Male">{t(lang, 'genderMale')}</option>
              <option value="Female">{t(lang, 'genderFemale')}</option>
              <option value="Other">{t(lang, 'genderOther')}</option>
            </select>
          ) },
          { icon: 'calendar_today', label: t(lang, 'chronoAge'), value: t(lang, 'chronoAgeYears', { n: data.chronoAge }) },
          { icon: 'local_fire_department', label: t(lang, 'recoveryDay'), value: t(lang, 'dayN', { n: data.recoveryDay }) },
          { icon: 'description', label: t(lang, 'dataStored'), value: !user ? t(lang, 'dataStoredLocal') : syncStatus === 'error' ? t(lang, 'syncError') : syncStatus === 'saving' ? t(lang, 'syncSaving') : syncStatus === 'saved' ? t(lang, 'dataSynced', { name: userName }) : t(lang, 'dataSyncedIdle', { name: userName }) },
        ].map((row, idx, arr) => (
          <div key={row.label} className={`flex items-center justify-between gap-3 px-3 py-2.5 ${idx < arr.length - 1 ? 'border-b border-outline-variant/20' : ''}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                <Icon name={row.icon} size={18} fill={1} />
              </div>
              <span className="text-label-lg text-on-surface leading-tight">{row.label}</span>
            </div>
            <span className="text-body-sm text-on-surface-variant text-right shrink-0">{row.value}</span>
          </div>
        ))}
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-1">
        <h3 className="text-headline-md text-on-surface">{t(lang, 'languageSettings')}</h3>
        <p className="text-body-sm text-on-surface-variant">{t(lang, 'languageSub')}</p>
        <div className="pt-2">
          {onChangeLang ? <LanguageSwitcher lang={lang} onChange={onChangeLang} labelKey="languageSettings" /> : null}
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        <h3 className="text-headline-md text-on-surface">{t(lang, 'yourData')}</h3>
        <p className="text-body-sm text-on-surface-variant mt-1">{t(lang, 'yourDataSub')}</p>
        <input type="file" accept=".json" className="hidden" id="import-file" aria-label={t(lang, 'importBackup')} onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          importPatientData(f, patientName).then((parsed) => {
            onUpdateData?.(parsed);
          });
        }} />
        <div className="grid grid-cols-1 gap-2">
          <button
            onClick={() => setShowAIReportModal(true)}
            className="py-3.5 rounded-2xl bg-gradient-to-r from-primary to-secondary text-on-primary text-body-md font-semibold shadow-md shadow-primary/25 hover:opacity-95 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
          >
            <Icon name="auto_awesome" size={18} fill={1} />
            <span className="leading-tight">{t(lang, 'aiGenerateBtn')}</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => exportPatientData(data, patientName)} className="py-3 rounded-xl bg-surface-container-low text-on-surface text-label-md border border-outline-variant/30 hover:bg-surface-container-low/80 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-1.5">
              <Icon name="download" size={16} fill={1} />
              <span className="leading-tight">{t(lang, 'exportBackup')}</span>
            </button>
            <label htmlFor="import-file" className="py-3 rounded-xl bg-surface-container-low text-on-surface text-label-md border border-outline-variant/30 hover:bg-surface-container-low/80 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer">
              <Icon name="upload" size={16} /> <span className="leading-tight">{t(lang, 'importBackup')}</span>
            </label>
          </div>
        </div>
        <button onClick={() => { if (window.confirm(t(lang, 'resetConfirm'))) { clearPatientData(patientName); window.location.reload(); } }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-medium hover:bg-tertiary-fixed-dim transition-all duration-200 active:scale-[0.98]">
          <Icon name="delete" size={14} /> {t(lang, 'resetData')}
        </button>
      </section>

      <section className="glass-card rounded-2xl p-4">
        <h3 className="text-headline-md text-on-surface">{t(lang, 'careTeam')}</h3>
        <p className="text-body-sm text-on-surface-variant mt-1">{t(lang, 'careTeamBody')}</p>
      </section>

      {/* Account — Firebase Authentication (email/password) */}
      <section className="glass-card rounded-2xl p-4 space-y-3">
        <h3 className="text-headline-md text-on-surface">Account</h3>
        <p className="text-body-sm text-on-surface-variant mt-1">
          {user ? `Signed in as ${user.email}` : 'Sign in to sync your recovery data across devices.'}
        </p>

        {!user ? (
          <form onSubmit={handleAuth} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-label-md text-on-surface-variant block mb-1">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="you@example.com"
                  aria-label="Email"
                />
              </label>
              <label className="block">
                <span className="text-label-md text-on-surface-variant block mb-1">Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="••••••"
                  aria-label="Password"
                />
              </label>
            </div>
            {authMessage && (
              <p className={`text-label-sm text-center rounded-lg px-3 py-2 ${authLoading ? 'bg-surface-container-low text-on-surface-variant' : authMessage.startsWith('Account') || authMessage.startsWith('Signed') ? 'bg-emerald-50/60 border border-emerald-100 text-emerald-800' : 'bg-tertiary-fixed/60 border border-tertiary/30 text-on-tertiary-fixed-variant'}`}>
                {authMessage}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-primary text-on-primary text-label-md font-medium shadow-md hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {authLoading ? 'Working…' : authMode === 'signup' ? 'Create account' : 'Sign in'}
            </button>
            <p className="text-label-sm text-center text-on-surface-variant">
              {authMode === 'signup' ? 'Already have an account?' : 'New to OPTM?'}&nbsp;
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'signup' ? 'signin' : 'signup')}
                className="text-primary underline underline-offset-4 hover:text-primary/80 font-medium"
              >
                {authMode === 'signup' ? 'Sign in' : 'Create account'}
              </button>
            </p>
          </form>
        ) : (
          <button
            onClick={async () => {
              await onSignOut();
              setEmail('');
              setPassword('');
              setAuthMessage('');
            }}
            className="w-full py-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-medium hover:bg-tertiary-fixed-dim transition-all"
          >
            Sign out
          </button>
        )}
      </section>
    </PageShell>
  );
}

export default function App() {
  const [data, setData] = useState(defaultData);
  const [page, setPage] = useState('welcome');
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState('en');
  const [activeModelId, setActiveModelId] = useState('cbmi');
  const [patientName, setPatientName] = useState(defaultData.patientName);
  const [patients, setPatients] = useState([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showAIReportModal, setShowAIReportModal] = useState(false);
  const [showScanSuccess, setShowScanSuccess] = useState(false);
  const [user, setUser] = useState(null);
  // Real sync status, driven by the actual savePatientData() result:
  // 'idle' (nothing pending) | 'saving' (write in flight) | 'saved' (last
  // write succeeded locally + cloud when signed in) | 'error' (cloud write
  // failed — data is on this device only).
  const [syncStatus, setSyncStatus] = useState('idle');

  const activeModel = MODELS.find((m) => m.id === activeModelId) || CBMI_MODEL;

  // Load persisted data on mount, on sign-in/sign-out, and whenever the
  // active patient changes, so each patient's data comes from their own
  // users/{uid}/patients/{patientName} document in Firestore, falling back
  // to localStorage when no user is signed in.
  //
  // Note: `patientName` here is the *committed* patient (set by the
  // switcher in Profile). The name input edits a local draft, so typing
  // never reloads data mid-keystroke. The ref guard skips a reload when
  // auth re-fires for the same patient (e.g. token refresh).
  const loadedForRef = useRef(null);
  useEffect(() => {
    const loadForPatient = async (firebaseUser) => {
      const loadKey = `${firebaseUser?.uid ?? 'local'}:${patientName}`;
      if (loadedForRef.current === loadKey) return;
      loadedForRef.current = loadKey;
      const saved = await loadPatientData(defaultData, patientName);
      setData(saved);
      if (saved && saved.activeModelId) {
        setActiveModelId(saved.activeModelId);
      }
      setLang(loadLanguage());
      setHydrated(true);
      // Refresh the list of known patients so the patient switcher stays current.
      try {
        const all = await listPatients();
        setPatients(all.map((p) => (typeof p === 'string' ? p : p.patientName || p.id)).filter(Boolean));
      } catch { /* ignore list errors */ }
    };
    const unsubscribe = onAuthState(async (firebaseUser) => {
      setUser(firebaseUser);
      await loadForPatient(firebaseUser);
    });
    return () => unsubscribe();
  }, [patientName]);

  const onUpdateData = useCallback((updates) => {
    setData((prev) => {
      const next = { ...prev, ...updates };

      // Determine which model to use for calculation
      const modelForCalc = updates.activeModelId !== undefined
        ? (MODELS.find((m) => m.id === updates.activeModelId) || CBMI_MODEL)
        : activeModel;

      // If model changed, reset biomarker values to the new model's presets
      if (updates.activeModelId !== undefined && updates.activeModelId !== activeModelId) {
        const newDefaults = defaultBiomarkersFromModel(modelForCalc);
        next.biomarkerValues = newDefaults.map((b) => ({
          ...b,
          value: b.presetMrBose,
        }));
        // Apply the user's edited values on top of the new model's presets
        if (updates.biomarkerValues) {
          // updates.biomarkerValues is an array of {id, value} — convert to a lookup map
          const editMap = {};
          (updates.biomarkerValues || []).forEach((b) => { editMap[b.id] = b.value; });
          next.biomarkerValues = next.biomarkerValues.map((b) => {
            if (editMap[b.id] !== undefined) {
              return { ...b, value: editMap[b.id] };
            }
            return b;
          });
        }
      } else if (updates.exercises) {
        next.exerciseCompleted = updates.exercises.filter((e) => e.completed).length;
        next.exerciseTotal = updates.exercises.length;
      }
      if (typeof updates.painScore === 'number') {
        next.painScore = updates.painScore;
        next.biomarkerValues = (next.biomarkerValues || defaultBiomarkers).map((b) =>
          b.id === 'pain_index' ? { ...b, value: updates.painScore } : b
        );
      }
      const bio = calcBioLeg(modelForCalc, biomarkerValuesToMap(next.biomarkerValues || defaultBiomarkersFromModel(modelForCalc)), next.chronoAge || 42, 1.0);
      next.bioAge = bio.bioAge;
      // Daily snapshot: any daily-relevant change (pain, notes, exercises,
      // meds, or a maintenance update touching painHistory/biology driven by
      // today's tracking) also records/updates today's dailyLog entry, so
      // the day's progress is always stored under today's date.
      const isDailyUpdate =
        typeof updates.painScore === 'number' ||
        updates.notes !== undefined ||
        updates.exercises !== undefined ||
        updates.medications !== undefined ||
        updates.painHistory !== undefined ||
        updates.lastCheckIn !== undefined;
      if (isDailyUpdate) withDailySnapshot(next);
      return next;
    });
  }, [activeModel, activeModelId]);

  // Auto-save whenever data changes (debounced to avoid excessive
  // localStorage/Firestore writes during rapid slider edits, typing, etc.).
  // syncStatus reflects the actual savePatientData() result so Profile never
  // claim "synced" when the cloud write failed: savePatientData returns
  // 'cloud+local' when signed in and Firestore accepted the write, 'local'
  // when only localStorage succeeded, and throws on total failure.
  const saveDebounceRef = useRef(null);
  const saveSeqRef = useRef(0);
  useEffect(() => {
    if (!hydrated) return;
    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
    }
    setSyncStatus(user ? 'saving' : 'idle');
    const seq = ++saveSeqRef.current;
    saveDebounceRef.current = setTimeout(async () => {
      saveDebounceRef.current = null;
      try {
        const result = await savePatientData(data, patientName);
        // Ignore stale results if a newer save superseded this one.
        if (saveSeqRef.current !== seq) return;
        if (!user) setSyncStatus('idle');
        else setSyncStatus(result === 'cloud+local' ? 'saved' : 'error');
      } catch {
        if (saveSeqRef.current === seq) setSyncStatus('error');
      }
    }, 500);
    return () => {
      if (saveDebounceRef.current) {
        clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = null;
      }
    };
  }, [data, patientName, hydrated, user]);

  // Flush any pending save immediately on tab close / refresh so data is
  // never lost even when the user leaves before the debounce timer fires.
  // Uses localStorage synchronously on unload (Firestore can't be awaited
  // during unload), keeping the device copy current at minimum.
  useEffect(() => {
    const flushSave = () => {
      // storage.js save is synchronous, so it reliably completes on unload.
      try { saveLocalData(data, patientName); } catch { /* ignore */ }
    };
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('beforeunload', flushSave);
    };
  }, [data, patientName]);

  const onChangeLang = useCallback((next) => {
    setLang(next);
    saveLanguage(next);
    try { document.documentElement.lang = next === 'hi' ? 'hi' : next === 'bn' ? 'bn' : 'en'; } catch { /* ignore */ }
  }, []);

  const navTo = useCallback((p) => {
    setPage(p);
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  const handleModelChange = useCallback((modelId) => {
    setActiveModelId(modelId);
    const targetModel = MODELS.find((m) => m.id === modelId) || CBMI_MODEL;
    // Reset biomarker values to the new model's presets
    setData((prev) => {
      const updated = {
        ...prev,
        activeModelId: modelId,
        biomarkerValues: defaultBiomarkersFromModel(targetModel).map((b) => ({
          ...b,
          value: b.presetMrBose,
        })),
      };
      const bio = calcBioLeg(targetModel, biomarkerValuesToMap(updated.biomarkerValues), prev.chronoAge || 42, 1.0);
      updated.bioAge = bio.bioAge;
      return updated;
    });
  }, []);

  const handleScan = useCallback(() => {
    setShowUploadModal(true);
  }, []);

  const handleScanComplete = useCallback((extractedValues) => {
    setShowUploadModal(false);
    if (!extractedValues || Object.keys(extractedValues).length === 0) return;

    const nextBiomarkers = (data.biomarkerValues || []).map((b) => {
      let val = extractedValues[b.id];
      // Fallback: for CBLAI models (_7 suffix), try matching the base CBMI ID
      if (val === undefined && b.id.endsWith('_7')) {
        val = extractedValues[b.id.replace('_7', '')];
      }
      if (val !== undefined) {
        return { ...b, value: Number(val) };
      }
      return b;
    });

    onUpdateData({
      biomarkerValues: nextBiomarkers,
    });

    setShowScanSuccess(true);
    setTimeout(() => setShowScanSuccess(false), 4000);
  }, [data, onUpdateData]);

  if (!hydrated) {
    return (
      <div className="bg-surface text-on-surface min-h-screen antialiased flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary animate-pulse">
            <Icon name="healing" size={20} fill={1} />
          </div>
          <p className="text-label-md text-on-surface-variant">{t(lang, 'loading')}</p>
        </div>
      </div>
    );
  }

  // Wrap every page in the error boundary so a crash in any screen (e.g.
  // Profile) degrades to a recoverable fallback instead of a blank app.
  const pageContent = (() => {
    switch (page) {
      case 'welcome':
        return <WelcomePage lang={lang} onChangeLang={onChangeLang} onGetStarted={() => navTo('home')} />;
      case 'home':
        return (
          <DashboardPage
            data={data}
            navTo={navTo}
            lang={lang}
            activeModel={activeModel}
            handleModelChange={handleModelChange}
            handleScan={handleScan}
          />
        );
      case 'progress':
        return (
          <ProgressPage
            data={data}
            navTo={navTo}
            onUpdateData={onUpdateData}
            lang={lang}
            activeModel={activeModel}
            handleModelChange={handleModelChange}
            handleScan={handleScan}
            showUploadModal={showUploadModal}
            setShowUploadModal={setShowUploadModal}
          />
        );
      case 'care-plan':
        return <CarePlanPage data={data} onUpdateData={onUpdateData} navTo={navTo} lang={lang} activeModel={activeModel} handleModelChange={handleModelChange} />;
      case 'meds':
        return <MedsPage data={data} onUpdateData={onUpdateData} navTo={navTo} lang={lang} activeModel={activeModel} handleModelChange={handleModelChange} />;
      case 'profile':
        return (
          <ProfilePage
            data={data}
            navTo={navTo}
            onUpdateData={onUpdateData}
            lang={lang}
            onChangeLang={onChangeLang}
            activeModel={activeModel}
            handleModelChange={handleModelChange}
            setShowAIReportModal={setShowAIReportModal}
            user={user}
            onSignOut={() => logOut()}
            patientName={patientName}
            setPatientName={setPatientName}
            patients={patients}
            syncStatus={syncStatus}
          />
        );
      default:
        return null;
    }
  })();

  return (
    <div className="bg-surface text-on-surface min-h-screen antialiased selection:bg-secondary-container selection:text-on-secondary-container">
      <PageErrorBoundary key={page} onReset={() => navTo('home')}>
        {pageContent}
      </PageErrorBoundary>

      {/* Lab Report Scan Modal — accessible from Dashboard and Progress pages */}
      {showUploadModal && (
        <ReportUploadModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onExtractedValues={handleScanComplete}
          lang={lang}
          model={activeModel}
        />
      )}

      {/* AI Analysis Report Modal — accessible from Profile page */}
      {showAIReportModal && (
        <AIReportModal
          isOpen={showAIReportModal}
          onClose={() => setShowAIReportModal(false)}
          data={data}
          activeModel={activeModel}
          lang={lang}
          onDownloadPdf={() => {}}
        />
      )}

      {/* Scan success toast */}
      {showScanSuccess && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm animate-in slide-in-from-bottom-2 duration-200 shadow-2xl">
          <div className="px-4 py-3 rounded-2xl border flex items-center gap-3 backdrop-blur-md font-bold text-xs bg-emerald-900/95 text-emerald-300 border-emerald-500/40">
            <Icon name="check_circle" size={18} fill={1} className="text-emerald-400 shrink-0" />
            <span className="flex-1 text-slate-100">Lab report scanned — biomarker values applied and BioLeg clock recalculated.</span>
            <button
              onClick={() => setShowScanSuccess(false)}
              className="text-emerald-400 hover:text-white p-1 rounded-md cursor-pointer ml-1"
            >
              <Icon name="close" size={16} fill={1} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

