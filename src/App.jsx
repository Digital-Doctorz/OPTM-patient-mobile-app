import React, { useCallback, useMemo, useState, useEffect } from 'react';

import { ClockGauge as BioLegClockGauge } from './bioleg/ClockGauge';
import { calculateModelResults as calcBioLeg, biomarkerValuesToMap } from './bioleg/calculator';
import { BIOLEG_MODEL, defaultBiomarkersFromModel } from './bioleg/models';
import {
  loadPatientData,
  savePatientData,
  exportPatientData,
  importPatientData,
  clearPatientData,
} from './storage';

const defaultBiomarkers = defaultBiomarkersFromModel(BIOLEG_MODEL);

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
  biomarkerValues: defaultBiomarkers,
  treatmentPackageId: DEFAULT_PACKAGE_ID,
  medications: [...buildPackageMeds(DEFAULT_PACKAGE_ID)],
  manualMedications: [],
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

function BottomNav({ active, onSelect }) {
  const items = [
    { path: 'home', label: 'Home', icon: 'home' },
    { path: 'progress', label: 'Progress', icon: 'monitoring' },
    { path: 'care-plan', label: 'Care Plan', icon: 'assignment' },
    { path: 'meds', label: 'Meds', icon: 'medication' },
    { path: 'profile', label: 'Profile', icon: 'person' },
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
              <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function PageShell({ title, onBack, children, navActive, onSelectNav, rightSlot }) {
  return (
    <div className="fixed inset-0 z-10 bg-background overflow-y-auto overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/20 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <div className="max-w-md mx-auto h-16 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {onBack ? (
              <button className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-all duration-200" onClick={onBack} aria-label="Go back">
                <Icon name="arrow_back" size={20} />
              </button>
            ) : null}
            <span className="text-headline-md text-on-surface truncate">{title}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {rightSlot}
            <button className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all duration-200" aria-label="Notifications">
              <Icon name="notifications" size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-md mx-auto px-4 pt-4 pb-28 space-y-4">{children}</main>
      <BottomNav active={navActive} onSelect={onSelectNav} />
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

function MilestoneBadges({ streak = 12 }) {
  const badges = [
    { icon: 'celebration', title: '30-day streak', sub: 'Daily check-ins completed', status: 'Unlocked', locked: false },
    { icon: 'emoji_events', title: 'Pain-free morning', sub: 'Reported 0/10 stiffness', status: 'Unlocked', locked: false },
    { icon: 'local_fire_department', title: '60-day consistency', sub: 'Keep your streak going', status: `${Math.max(0, 60 - streak)} days left`, locked: streak < 60 },
    { icon: 'directions_walk', title: 'Full knee flexion', sub: 'Reach 135° ROM target', status: '17° to go', locked: true },
  ];
  return (
    <GlassCard className="p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-headline-md text-on-surface">Milestone Badges</h2>
          <p className="text-body-sm text-on-surface-variant mt-0.5">Celebrate your recovery consistency.</p>
        </div>
        <span className="text-label-sm text-secondary bg-secondary-container/50 px-2 py-1 rounded-full whitespace-nowrap">2 of 4 unlocked</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {badges.map((m) => (
          <div key={m.title} className={`rounded-xl p-3 border ${m.locked ? 'bg-surface-container-low/60 border-transparent' : 'bg-primary-fixed/35 border-primary-fixed/60'}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${m.locked ? 'bg-surface-container-high text-on-surface-variant' : 'bg-white/80 text-primary'}`}>
                <Icon name={m.icon} size={16} fill={m.locked ? 0 : 1} />
              </div>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.locked ? 'text-on-surface-variant bg-white/60' : 'text-primary bg-white/80'}`}>{m.status}</span>
            </div>
            <p className="text-label-lg text-on-surface leading-snug">{m.title}</p>
            <p className="text-body-sm text-on-surface-variant mt-1 leading-snug">{m.sub}</p>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function ReportUploadModal({ isOpen, onClose, onAnalyzeComplete }) {
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('idle');

  if (!isOpen) return null;

  const handleFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      setFileName(f.name);
      setStatus('idle');
    }
  };

  const runAnalyze = () => {
    if (!fileName) return;
    setStatus('analyzing');
    window.setTimeout(() => {
      setStatus('done');
      onAnalyzeComplete?.(fileName);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-on-surface/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest p-4 shadow-2xl border border-outline-variant/20 mb-20 sm:mb-0">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-headline-md text-on-surface">Upload Report</h3>
            <p className="text-body-sm text-on-surface-variant">Attach a lab/assessment report for review.</p>
          </div>
          <button className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center hover:bg-surface-container-high" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>

        <label className="block rounded-xl border border-dashed border-outline-variant bg-surface-container-low/60 p-4 text-center cursor-pointer hover:bg-surface-container-low transition-all duration-200">
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden" onChange={handleFile} />
          <div className="mx-auto w-11 h-11 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center mb-2">
            <Icon name="upload_file" size={20} />
          </div>
          <p className="text-label-lg text-on-surface">{fileName || 'Choose a report file'}</p>
          <p className="text-body-sm text-on-surface-variant mt-1">PDF or image. File stays on this device in this demo.</p>
        </label>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-label-sm text-on-surface-variant min-h-[18px]">
            {status === 'analyzing' ? 'Analyzing report…' : status === 'done' ? 'Report attached for clinician review.' : fileName ? 'Ready to analyze.' : 'No file selected.'}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-2 rounded-full text-on-surface-variant text-label-md hover:bg-surface-container">Close</button>
            <button onClick={runAnalyze} disabled={!fileName || status === 'analyzing'} className="px-4 py-2 rounded-full bg-primary text-on-primary text-label-md disabled:opacity-50 disabled:cursor-not-allowed">
              {status === 'analyzing' ? 'Analyzing…' : status === 'done' ? 'Done' : 'Analyze'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
function WelcomePage({ onGetStarted }) {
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
            Precision Musculoskeletal &amp; Pain Recovery
          </p>
        </div>
      </main>
      <footer className="relative z-10 w-full px-margin pb-space-xl pt-space-md flex flex-col items-center gap-space-md">
        <button
          onClick={onGetStarted}
          className="w-full max-w-sm min-h-[52px] rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg shadow-lg shadow-primary-container/20 hover:bg-primary active:scale-98 transition-all duration-200 flex items-center justify-center gap-space-sm"
        >
          <span>Get Started</span>
          <span className="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
        </button>
        <div className="inline-flex items-center gap-space-xs px-space-md py-space-xs rounded-full bg-surface-container-lowest/75 backdrop-blur-md border border-outline-variant/40 shadow-sm">
          <span className="material-symbols-outlined text-[14px] text-secondary" data-icon="verified_user" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant whitespace-nowrap">HIPAA-Secure • Clinic Connected</span>
        </div>
      </footer>
    </div>
  );
}
function DashboardPage({ data, navTo }) {
  const medsTakenCount = data.medications.filter((m) => m.taken).length;
  const medsTotal = data.medications.length;
  const exerciseCompleted = data.exercises.filter((e) => e.completed).length;
  const exerciseProgress = Math.round((exerciseCompleted / Math.max(data.exerciseTotal, 1)) * 100);
  const bio = useMemo(() => calcBioLeg(BIOLEG_MODEL, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge]);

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
            <span className="text-[11px] font-semibold tracking-wide text-teal-950/80">OPTM Healthcare</span>
          </div>
          <button onClick={() => navTo('profile')} className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-slate-700 hover:text-teal-700 transition-all duration-200" aria-label="Open profile">
            <Icon name="person" size={20} />
          </button>
        </div>
        <p className="text-[13px] font-medium text-slate-500">Good morning</p>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 mt-1">
          Hello, {data.patientName.split(' ')[0]} <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-[13px] text-slate-500 mt-1">Your recovery plan is on track today.</p>
      </header>

      <main className="relative z-10 max-w-md mx-auto px-4 space-y-4 mt-2 pb-28">
        <section className="grid grid-cols-3 gap-2">
          <button onClick={() => navTo('progress')} className="glass-card rounded-2xl p-3 text-left hover:bg-white/90 transition-all duration-200 active:scale-[0.99]">
            <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mb-2"><Icon name="sentiment_satisfied" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">{data.painScore}/10</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">Pain score</p>
          </button>
          <button onClick={() => navTo('meds')} className="glass-card rounded-2xl p-3 text-left hover:bg-white/90 transition-all duration-200 active:scale-[0.99]">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2"><Icon name="medication" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">{medsTakenCount}/{medsTotal}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">Meds taken</p>
          </button>
          <div className="glass-card rounded-2xl p-3 text-left">
            <div className="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mb-2"><Icon name="local_fire_department" size={18} /></div>
            <p className="text-[19px] font-bold text-slate-900 leading-none">Day {data.recoveryDay}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">Recovery</p>
          </div>
        </section>

        <section className="relative rounded-[24px] p-5 text-white overflow-hidden shadow-[0_16px_34px_-10px_rgba(13,74,84,0.5)] bg-gradient-to-br from-[#0D4A54] to-[#147A82]">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 blur-xl" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-white/90 text-[12px] font-medium">
                <Icon name="track_changes" size={16} fill={1} />
                <span>Today's mobility goal</span>
              </div>
              <h2 className="text-[22px] font-bold tracking-tight leading-snug">Daily exercise progress</h2>
              <p className="text-[13px] text-white/85">{exerciseCompleted} of {data.exerciseTotal} exercises complete</p>
            </div>
            <button onClick={() => navTo('care-plan')} className="w-11 h-11 rounded-full bg-white text-[#0D4A54] flex items-center justify-center shadow-md hover:scale-[1.03] active:scale-95 transition-transform shrink-0" aria-label="Open care plan">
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
                  <p className="text-label-lg text-on-surface">BioLeg Health Clock</p>
                  <p className="text-body-sm text-on-surface-variant truncate">Biological vs chronological age</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-headline-md text-primary">{bio.bioAge} yrs</p>
                <p className={`text-[11px] mt-0.5 ${bio.deltaAge <= 0 ? 'text-secondary' : 'text-tertiary'}`}>
                  {bio.deltaAge <= 0 ? 'On track / younger' : `+${bio.deltaAge} yrs gap`}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-surface-container-low overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(10, (data.chronoAge / Math.max(bio.bioAge, 1)) * 70))}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-secondary font-medium inline-flex items-center gap-1">View full clock <Icon name="chevron_right" size={14} /></p>
          </button>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">Care &amp; schedule</h2>
            <button onClick={() => navTo('progress')} className="inline-flex items-center text-[12px] font-semibold text-slate-500 hover:text-teal-700 transition-all duration-200">
              View progress <Icon name="chevron_right" size={16} />
            </button>
          </div>
          <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <Icon name="calendar_today" size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[14px] font-semibold text-slate-900">Tomorrow, 10:30 AM</p>
                  <span className="text-[10px] font-semibold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-full">In 22 hrs</span>
                </div>
                <p className="text-[12px] text-slate-500 truncate">Dr. Ananya Sharma • In-clinic orthopedic PT</p>
              </div>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img alt="Dr. Ananya Sharma" className="w-10 h-10 rounded-full object-cover ring-2 ring-white shrink-0" src="https://images.unsplash.com/photo-1559839734-2d71e8288e59?w=100&q=70&auto=format&fit=crop" />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-slate-900 truncate">Dr. Ananya Sharma</p>
                <p className="text-[12px] text-slate-500 truncate">Primary care lead • Orthopedic rehab</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100 flex items-center justify-center transition-all duration-200" aria-label="Message doctor"><Icon name="chat" size={18} /></button>
              <button className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100 flex items-center justify-center transition-all duration-200" aria-label="Call doctor"><Icon name="call" size={18} /></button>
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">Recent activity</h2>
            <button onClick={() => navTo('progress')} className="inline-flex items-center text-[12px] font-semibold text-slate-500 hover:text-teal-700 transition-all duration-200">
              See all <Icon name="chevron_right" size={16} />
            </button>
          </div>
          <div className="space-y-2">
            {[
              { icon: 'check', iconBg: 'bg-emerald-600 text-white', title: 'Completed knee mobility set', subtitle: '2h ago • 15 mins, minimal stiffness' },
              { icon: 'medication', iconBg: 'bg-teal-100 text-teal-700', title: 'Afternoon medication logged', subtitle: '4h ago • Gabapentin reminder acknowledged' },
              { icon: 'edit_note', iconBg: 'bg-cyan-100 text-cyan-700', title: 'Morning pain check-in', subtitle: `Today • Pain score ${data.painScore}/10` },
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

      <BottomNav active="home" onSelect={navTo} />
    </div>
  );
}

function ProgressPage({ data, navTo, onUpdateData }) {
  const results = useMemo(() => calcBioLeg(BIOLEG_MODEL, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [range, setRange] = useState('7d');
  const [painVal, setPainVal] = useState(data.painScore);
  const [note, setNote] = useState(data.notes || '');
  const [saved, setSaved] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  const rangeConfig = {
    '7d': { avgPain: 2.4, romGain: '+14°' },
    '30d': { avgPain: 3.1, romGain: '+22°' },
    '90d': { avgPain: 4.2, romGain: '+31°' },
  };
  const stats = rangeConfig[range];

  const painMeta = useMemo(() => {
    const v = Number(painVal);
    if (v === 0) return { label: 'None', badge: 'bg-secondary-container text-on-secondary-container' };
    if (v <= 2) return { label: 'Mild', badge: 'bg-secondary-container text-on-secondary-container' };
    if (v <= 6) return { label: 'Moderate', badge: 'bg-primary-fixed text-on-primary-fixed-variant' };
    return { label: 'Severe', badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant' };
  }, [painVal]);

  const chartPoints = data.painHistory || [];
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

  const saveCheckin = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextHistory = [...chartPoints];
    const existing = nextHistory.find((p) => p.id === today);
    if (existing) {
      existing.pain = Number(painVal);
      existing.rom = Math.min(135, Math.max(40, 70 + Math.floor((10 - Number(painVal)) * 6)));
    } else {
      nextHistory.push({ id: today, day: new Date().toLocaleDateString(undefined, { weekday: 'short' }), pain: Number(painVal), rom: Math.min(135, Math.max(40, 70 + Math.floor((10 - Number(painVal)) * 6))) });
    }
    onUpdateData({
      painScore: Number(painVal),
      painHistory: nextHistory,
      notes: note,
      lastCheckIn: today,
      streak: data.streak + 1,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const handleScan = () => {
    setScanMessage('Scanner demo: use Upload Report to attach a file on this device.');
    window.setTimeout(() => setScanMessage(''), 2600);
  };

  return (
    <PageShell title="Progress" onBack={() => navTo('home')} navActive="progress" onSelectNav={navTo}>
      <MilestoneBadges streak={data.streak} />

      <GlassCard className="p-4 space-y-4">
        <div className="space-y-3 min-[400px]:space-y-0 min-[400px]:flex min-[400px]:items-start min-[400px]:justify-between min-[400px]:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center text-primary shadow-sm shrink-0">
              <Icon name="timer" size={24} fill={1} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-lg text-on-surface leading-tight">BioLeg Health Clock</h3>
              <p className="text-xs text-on-surface-variant">Biological leg age vs chronological age</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0 min-[400px]:flex-col min-[400px]:items-end min-[400px]:shrink-0">
            <span className="text-2xl font-bold text-primary whitespace-nowrap">{results.bioAge} yrs</span>
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${results.deltaAge <= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'}`}>
              {results.deltaAge > 0 ? `+${results.deltaAge}` : results.deltaAge} yrs vs chronological
            </span>
          </div>
        </div>

        <div className="w-full max-w-[400px] mx-auto">
          <BioLegClockGauge model={BIOLEG_MODEL} calcResult={results} />
        </div>

        <div className="grid grid-cols-3 gap-1.5 min-[360px]:gap-2">
          <div className="rounded-xl bg-surface-container-low px-1.5 py-2.5 min-[360px]:px-2.5 text-center min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-on-surface-variant font-semibold leading-tight">Chronological age</p>
            <p className="text-headline-md text-on-surface mt-1 whitespace-nowrap">{data.chronoAge} yrs</p>
          </div>
          <div className="rounded-xl bg-surface-container-low px-1.5 py-2.5 min-[360px]:px-2.5 text-center min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-on-surface-variant font-semibold leading-tight">Biological leg age</p>
            <p className="text-headline-md text-primary mt-1 whitespace-nowrap">{results.bioAge} yrs</p>
          </div>
          <div className="rounded-xl bg-surface-container-low px-1.5 py-2.5 min-[360px]:px-2.5 text-center min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-on-surface-variant font-semibold leading-tight">Age gap</p>
            <p className={`text-headline-md mt-1 whitespace-nowrap ${results.deltaAge <= 0 ? 'text-secondary' : 'text-tertiary'}`}>{results.deltaAge > 0 ? '+' : ''}{results.deltaAge} yrs</p>
          </div>
        </div>

        <div className={`p-3 rounded-xl border flex items-start gap-3 ${results.deltaAge <= 0 ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-tertiary-fixed/50 border-tertiary/15 text-on-tertiary-fixed-variant'}`}>
          <Icon name="auto_awesome" size={20} fill={1} className={results.deltaAge <= 0 ? 'text-emerald-600' : 'text-tertiary'} />
          <div className="text-xs leading-relaxed">
            {results.deltaAge <= 0
              ? "Your biological leg age is on track with your chronological age. Keep following your recovery plan."
              : `Your biological leg age is ${Math.abs(results.deltaAge).toFixed(1)} years above your chronological age. Consistent rehab can help close this gap.`}
          </div>
        </div>
      </GlassCard>

      <section className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-full shadow-sm">
          {Object.keys(rangeConfig).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 rounded-full text-label-md transition-all duration-200 ${range === r ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>
              {r}
            </button>
          ))}
        </div>
        <span className="text-label-sm text-secondary bg-secondary-container/50 px-2 py-1 rounded-full inline-flex items-center gap-1 whitespace-nowrap">
          <Icon name="trending_down" size={14} fill={1} /> Improving
        </span>
      </section>

      <section className="grid grid-cols-3 gap-1.5 min-[360px]:gap-2">
        <StatPill icon="healing" iconClass="bg-tertiary-fixed text-on-tertiary-fixed-variant" value={stats.avgPain} label="Avg pain" />
        <StatPill icon="accessibility_new" iconClass="bg-primary-fixed text-on-primary-fixed-variant" value={stats.romGain} label="ROM gain" />
        <StatPill icon="local_fire_department" iconClass="bg-secondary-container text-on-secondary-container" value={`${data.streak}d`} label="Day streak" />
      </section>

      <GlassCard className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 mb-3">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface">Pain &amp; mobility trend</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Lower pain paired with steady mobility gains.</p>
          </div>
          <div className="flex items-center gap-3 text-[12px] font-medium text-on-surface-variant shrink-0">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-tertiary" />Pain</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-secondary" />ROM</span>
          </div>
        </div>
        <div className="rounded-xl bg-surface-container-low/60 p-2">
          <svg className="w-full h-40" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Pain and range of motion chart">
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
              <g key={p.day}>
                <circle cx={xFor(i)} cy={yRom(p.rom)} r="3.5" fill="#006b5f" stroke="#fff" strokeWidth="1.5" />
                <circle cx={xFor(i)} cy={yPain(p.pain)} r="3.5" fill="#69001c" stroke="#fff" strokeWidth="1.5" />
              </g>
            ))}
          </svg>
          <div className="flex flex-wrap justify-between gap-x-1 px-1 pt-1 text-label-sm text-on-surface-variant">
            {chartPoints.map((p) => <span key={p.day}>{p.day}</span>)}
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface">Log today's pain</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Slide to record how you feel right now.</p>
          </div>
          <div className={`px-2.5 py-1 rounded-full text-label-md whitespace-nowrap ${painMeta.badge}`}>{painVal} • {painMeta.label}</div>
        </div>
        <div className="relative pt-1">
          <div className="w-full h-2 rounded-full bg-gradient-to-r from-secondary via-primary-fixed-dim to-error" />
          <input type="range" min="0" max="10" value={painVal} onChange={(e) => setPainVal(Number(e.target.value))} className="absolute inset-x-0 top-0 w-full h-6 opacity-0 cursor-pointer" aria-label="Pain score" />
          <div className="pointer-events-none absolute top-[-5px] w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-primary shadow-md flex items-center justify-center text-[10px] font-bold text-on-surface" style={{ left: `calc(${(painVal / 10) * 100}% - 12px)` }}>
            {painVal}
          </div>
        </div>
        <div className="flex justify-between text-label-sm text-on-surface-variant">
          <span>0 No pain</span><span>5 Moderate</span><span>10 Severe</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
          <span className={`text-label-sm text-secondary transition-opacity duration-200 ${saved ? 'opacity-100' : 'opacity-0'}`}>Saved to your care log</span>
          <button onClick={saveCheckin} className="px-4 py-2 rounded-full bg-primary text-on-primary text-label-md active-scale transition-transform whitespace-nowrap">Save check-in</button>
        </div>
      </GlassCard>

      <GlassCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface">Recovery notes</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Capture what helped or felt difficult today.</p>
          </div>
          <span className="text-label-sm text-on-surface-variant">Private</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Less stiffness', 'Slept well', 'Warm-up helped', 'Swelling reduced'].map((tag) => (
            <button key={tag} onClick={() => setNote((n) => (n.includes(tag) ? n : `${n} ${tag}.`))} className={`px-2.5 py-1 rounded-full text-label-sm transition-all duration-200 ${note.includes(tag) ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-low text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container'}`}>
              {tag}
            </button>
          ))}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="How did your muscles and joints respond today?" rows={3} className="w-full rounded-xl bg-surface-container-low p-3 text-body-md text-on-surface placeholder:text-on-surface-variant/70 outline-none focus:ring-2 focus:ring-primary/20" />
      </GlassCard>

      {showUploadModal && <ReportUploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} onAnalyzeComplete={() => {}} />}
    </PageShell>
  );
}

function CarePlanPage({ data, onUpdateData, navTo }) {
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
    <PageShell title="Care Plan" onBack={() => navTo('home')} navActive="care-plan" onSelectNav={navTo}>
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-secondary p-4 text-on-primary shadow-[0_14px_30px_-10px_rgba(0,54,65,0.55)]">
        <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-secondary-fixed/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 left-1/3 h-28 w-28 rounded-full bg-primary-fixed/15 blur-xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-primary-fixed/95 mb-1">
              <Icon name="track_changes" size={16} fill={1} className="text-secondary-fixed" />
              <span className="text-label-md text-primary-fixed">Today's mobility goal</span>
            </div>
            <h2 className="text-headline-lg-mobile text-on-primary">Keep going</h2>
            <p className="text-body-sm text-primary-fixed/90 mt-1">You've completed {completedCount} of {data.exerciseTotal} prescribed exercises.</p>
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
        <StatPill icon="check_circle" iconClass="bg-secondary-container text-on-secondary-container" value={completedCount} label="Done today" />
        <StatPill icon="timer" iconClass="bg-primary-fixed text-on-primary-fixed-variant" value="18m" label="Active time" />
        <StatPill icon="local_fire_department" iconClass="bg-tertiary-fixed text-on-tertiary-fixed-variant" value={data.streak} label="Day streak" />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-headline-md text-on-surface">Prescribed routine</h3>
          <span className="text-label-sm text-secondary bg-secondary-container/40 px-2 py-1 rounded-full">Phase 2 • Week 3</span>
        </div>
        <div className="relative -mx-1 px-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['all', 'muscle', 'joint', 'cartilage', 'flexibility'].map((cat) => {
              const active = filter === cat;
              return (
                <button key={cat} onClick={() => setFilter(cat)} className={`shrink-0 rounded-full px-4 py-2 text-label-md whitespace-nowrap transition-all duration-200 ${active ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'}`}>
                  {cat === 'all' ? 'All' : categoryLabels[cat]}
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
                      <span className={`inline-block rounded-full px-2 py-0.5 text-label-sm ${style.bg} ${style.text}`}>{categoryLabels[ex.category]}</span>
                      <h4 className="mt-1.5 text-label-lg text-on-surface leading-snug">{ex.title}</h4>
                    </div>
                    <button className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${isDone ? 'bg-secondary text-on-secondary shadow-sm' : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container'}`} onClick={() => toggleExercise(ex.id)} aria-label={isDone ? `Mark ${ex.title} incomplete` : `Mark ${ex.title} complete`} aria-pressed={isDone}>
                      <Icon name={isDone ? 'check' : 'radio_button_unchecked'} size={18} fill={isDone ? 1 : 0} />
                    </button>
                  </div>
                  <p className="text-body-sm text-on-surface-variant mt-1">{ex.sets} sets • {ex.reps ? `${ex.reps} reps • ` : ''}{ex.hold} hold</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                <div className="flex items-center gap-1.5 rounded-full bg-tertiary-fixed/40 px-2.5 py-1 text-on-tertiary-fixed-variant min-w-0">
                  <Icon name="info" size={14} />
                  <span className="text-label-sm truncate">{ex.tip}</span>
                </div>
                <span className={`text-label-sm px-2 py-1 rounded-full ${isDone ? 'text-secondary bg-secondary-container/40' : 'text-on-surface-variant bg-surface-container-low'}`}>{isDone ? 'Completed' : 'Pending'}</span>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass-card rounded-2xl p-6 text-center">
            <p className="text-label-lg text-on-surface">No exercises in this category</p>
            <p className="text-body-sm text-on-surface-variant mt-1">Try another filter to see your routine.</p>
          </div>
        )}
      </section>
    </PageShell>
  );
}

function MedsPage({ data, onUpdateData, navTo }) {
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
      dose: newMed.dose.trim() || 'As prescribed',
      time: newMed.time.trim() || 'As scheduled',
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
          <button className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 shrink-0 ${isTaken ? 'bg-secondary text-on-secondary' : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container'}`} onClick={() => toggleMed(med.id)} aria-label={isTaken ? `Mark ${med.name} as not taken` : `Mark ${med.name} as taken`} aria-pressed={isTaken}>
            <Icon name={isTaken ? 'check' : 'radio_button_unchecked'} size={18} fill={isTaken ? 1 : 0} />
          </button>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${med.type === 'Topical' ? 'bg-secondary-container text-on-secondary-container' : 'bg-primary-fixed text-on-primary-fixed'}`}>
            <Icon name={med.type === 'Topical' ? 'healing' : 'pill'} size={20} fill={1} />
          </div>
          <div className="min-w-0">
            <p className={`text-label-lg truncate ${isTaken ? 'text-on-surface-variant line-through decoration-outline-variant' : 'text-on-surface'}`}>{med.name}</p>
            <p className="text-body-sm text-on-surface-variant truncate">
              {med.dose}{med.qty ? ` • Qty ${med.qty}` : ''} • {med.time}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-2.5 py-1 rounded-full text-label-sm ${isTaken ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-high text-on-surface-variant'}`}>{isTaken ? 'Taken' : 'Due'}</span>
          {allowRemove && (
            <button onClick={() => removeManualMed(med.id)} className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface-variant hover:text-tertiary flex items-center justify-center" aria-label={`Remove ${med.name}`}>
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <PageShell title="Meds" onBack={() => navTo('home')} navActive="meds" onSelectNav={navTo}>
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-secondary text-on-primary p-4 shadow-[0_14px_30px_-10px_rgba(0,54,65,0.55)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 opacity-90">
              <Icon name="verified" size={18} fill={1} />
              <span className="text-label-md uppercase tracking-wider">Adherence</span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-headline-xl">{adherence}%</span>
              <span className="text-body-sm opacity-90">{adherence >= 90 ? 'Great consistency' : 'Keep building the habit'}</span>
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
            <span>{medsTakenCount} of {allMeds.length} doses taken</span>
            <span>Goal 90%</span>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-label-sm text-primary uppercase tracking-wider">Treatment package</p>
            <h2 className="text-headline-md text-on-surface mt-1">Your prescribed package</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Medicines shown below are based on the selected OPTM out-station package (rate card 2026).</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
            <Icon name="inventory_2" size={20} fill={1} />
          </div>
        </div>
        <label className="block">
          <span className="text-label-md text-on-surface-variant">Selected package</span>
          <select value={pkgId} onChange={(e) => changePackage(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20">
            {Object.entries(TREATMENT_PACKAGES).map(([id, p]) => (
              <option key={id} value={id}>{p.label}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-label-sm">{pkg.grade}</span>
          <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-label-sm">{pkg.limbs}</span>
          <span className="px-2.5 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container text-label-sm">{pkg.duration}</span>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2">
        <StatPill icon="medication" iconClass="bg-primary-fixed text-on-primary-fixed" value={allMeds.length} label="Active meds" />
        <StatPill icon="inventory" iconClass="bg-secondary-container text-on-secondary-container" value={packageMeds.length} label="In package" />
        <StatPill icon="schedule" iconClass="bg-surface-container-high text-on-surface" value={dueCount} label="Due today" />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">Package medicines</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Supplied as per your selected treatment protocol.</p>
          </div>
        </div>
        <div className="space-y-2">
          {packageMeds.map((med) => renderMedRow(med, false))}
          {packageMeds.length === 0 && (
            <div className="glass-card rounded-2xl p-4 text-center">
              <p className="text-label-lg text-on-surface">No package medicines</p>
              <p className="text-body-sm text-on-surface-variant mt-1">Select a package to see prescribed medicines.</p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">Additional medicines</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Add any extra medicines not included in the package.</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary text-on-primary text-label-md shadow-sm active-scale transition-transform">
            <Icon name="add" size={16} />
            <span>Add</span>
          </button>
        </div>
        <div className="space-y-2">
          {manualMeds.map((med) => renderMedRow(med, true))}
          {manualMeds.length === 0 && (
            <div className="glass-card rounded-2xl p-4 text-center border border-dashed border-outline-variant/40">
              <p className="text-label-lg text-on-surface">No additional medicines</p>
              <p className="text-body-sm text-on-surface-variant mt-1">Tap “Add” to include any extra medicine manually.</p>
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
            <p className="text-label-lg text-on-surface">Medication reminder</p>
            <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">Package medicines follow the OPTM out-station rate card (2026). Phyto Crystal is optional and can be added manually if prescribed. Follow your clinician's instructions.</p>
          </div>
        </div>
      </section>

      {showAddModal && (
        <div className="fixed inset-0 z-[60] bg-on-surface/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest p-4 shadow-2xl border border-outline-variant/20 mb-20 sm:mb-0">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-headline-md text-on-surface">Add medicine</h3>
                <p className="text-body-sm text-on-surface-variant">Add an extra medicine (not in package).</p>
              </div>
              <button className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center hover:bg-surface-container-high" onClick={() => setShowAddModal(false)} aria-label="Close">
                <Icon name="close" size={18} />
              </button>
            </div>
            <form onSubmit={addMedication} className="space-y-3">
              <label className="block">
                <span className="text-label-md text-on-surface-variant">Medicine name</span>
                <input value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="e.g. Phyto Crystal" required />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-label-md text-on-surface-variant">Dosage / instruction</span>
                  <input value={newMed.dose} onChange={(e) => setNewMed({ ...newMed, dose: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="As prescribed" />
                </label>
                <label className="block">
                  <span className="text-label-md text-on-surface-variant">Qty (optional)</span>
                  <input value={newMed.qty} onChange={(e) => setNewMed({ ...newMed, qty: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="1" inputMode="numeric" />
                </label>
              </div>
              <label className="block">
                <span className="text-label-md text-on-surface-variant">Time</span>
                <input value={newMed.time} onChange={(e) => setNewMed({ ...newMed, time: e.target.value })} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-body-md outline-none focus:ring-2 focus:ring-primary/20" placeholder="8:00 AM" />
              </label>
              <button className="w-full py-3 rounded-full bg-primary text-on-primary text-label-lg shadow-sm active-scale transition-transform" type="submit">Save medicine</button>
            </form>
          </div>
        </div>
      )}

      {/* Video Library — how to apply medicine */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-on-surface">How to apply your medicine</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">Short videos to help you apply treatments correctly.</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
            <Icon name="play_circle" size={20} fill={1} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              id: 'knee-relief',
              title: 'Knee Joint Relief Massage',
              src: '/videos/knee-relief.mp4',
              thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=70&auto=format&fit=crop',
            },
            {
              id: 'leg-massage',
              title: 'Leg Massage Technique',
              src: '/videos/leg-massage.mp4',
              thumbnail: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=70&auto=format&fit=crop',
            },
          ].map((video) => (
            <div key={video.id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
              <div className="relative aspect-video overflow-hidden bg-surface-container-low">
                <video
                  src={video.src}
                  className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300"
                  poster={video.thumbnail}
                  playsInline
                  muted
                  preload="metadata"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/20 transition-all duration-300 cursor-pointer group" onClick={(e) => {
                  e.preventDefault();
                  const v = e.currentTarget.parentElement.querySelector('video');
                  if (v) { v.paused ? v.play() : v.pause(); }
                }}>
                  <div className="w-14 h-14 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg border border-white/20">
                    <Icon name="play_arrow" size={32} fill={1} className="text-white" />
                  </div>
                </div>
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end p-2 pointer-events-none">
                  <span className="text-xs font-bold text-white bg-black/60 px-2 py-0.5 rounded text-center pointer-events-auto">
                    {video.title}
                  </span>
                </div>
              </div>
              <div className="p-3">
                <p className="text-label-lg text-on-surface font-medium">{video.title}</p>
                <p className="text-body-sm text-on-surface-variant mt-1">Tap to play / pause</p>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-secondary-container/50 p-3 border border-secondary-container/30">
          <div className="flex items-center gap-2">
            <Icon name="info" size={16} fill={1} className="text-on-secondary-container" />
            <span className="text-[11px] text-on-secondary-container">Videos are stored locally on your device and play offline.</span>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

function ProfilePage({ data, navTo }) {
  const bio = useMemo(() => calcBioLeg(BIOLEG_MODEL, biomarkerValuesToMap(data.biomarkerValues), data.chronoAge, 1.0), [data.biomarkerValues, data.chronoAge]);

  return (
    <PageShell title="Profile" onBack={() => navTo('home')} navActive="profile" onSelectNav={navTo}>
      <section className="glass-card rounded-2xl p-5 flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-white shadow-md bg-surface-container">
          <img className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1544025162-d76694265947?w=200&q=70&auto=format&fit=crop" alt="Patient profile" />
        </div>
        <h2 className="mt-3 text-headline-md text-on-surface">{data.patientName}</h2>
        <p className="text-body-sm text-on-surface-variant mt-0.5">Patient • OPTM Health Care</p>
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container">
          <Icon name="verified" size={14} fill={1} />
          <span className="text-label-sm">Active recovery plan</span>
        </div>
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        {[
          { icon: 'badge', label: 'Patient ID', value: data.patientId },
          { icon: 'calendar_today', label: 'Chronological age', value: `${data.chronoAge} years` },
          { icon: 'timer', label: 'Biological leg age', value: `${bio.bioAge} years` },
          { icon: 'local_fire_department', label: 'Recovery day', value: `Day ${data.recoveryDay}` },
          { icon: 'monitoring', label: 'Current pain score', value: `${data.painScore}/10` },
          { icon: 'local_fire_department', label: 'Day streak', value: `${data.streak} days` },
          { icon: 'description', label: 'Data stored', value: 'Local device' },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                <Icon name={row.icon} size={18} fill={1} />
              </div>
              <span className="text-label-lg text-on-surface truncate">{row.label}</span>
            </div>
            <span className="text-body-sm text-on-surface-variant text-right">{row.value}</span>
          </div>
        ))}
      </section>

      <section className="glass-card rounded-2xl p-4 space-y-3">
        <h3 className="text-headline-md text-on-surface">Your data</h3>
        <p className="text-body-sm text-on-surface-variant mt-1">Everything is saved automatically to your device. Export a backup or reset your data anytime.</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => exportPatientData(data)} className="py-2.5 rounded-xl bg-surface-container-low text-on-surface text-label-md border border-outline-variant/30 hover:bg-surface-container-low/80 transition-all duration-200">
            Export backup
          </button>
        </div>
        <input type="file" accept=".json" className="hidden" id="import-file" onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          importPatientData(f).then((parsed) => {
            onUpdateData?.(parsed);
          });
        }} />
        <label htmlFor="import-file" className="inline-flex items-center gap-1.5 py-2.5 rounded-xl bg-primary text-on-primary text-label-xs font-medium hover:bg-primary/90 transition-all duration-200 active:scale-[0.98]">
          <Icon name="upload" size={14} /> Import backup
        </label>
        <button onClick={() => { if (window.confirm('Reset all data? This cannot be undone.')) { clearPatientData(); window.location.reload(); } }} className="py-2.5 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-xs font-medium hover:bg-tertiary-fixed-dim transition-all duration-200 active:scale-[0.98]">
          <Icon name="delete" size={14} /> Reset data
        </button>
      </section>

      <section className="glass-card rounded-2xl p-4">
        <h3 className="text-headline-md text-on-surface">Care team</h3>
        <p className="text-body-sm text-on-surface-variant mt-1">Your plan is monitored by your OPTM orthopedic rehabilitation team. For urgent concerns, contact your clinic directly.</p>
      </section>
    </PageShell>
  );
}

export default function App() {
  const [data, setData] = useState(defaultData);
  const [page, setPage] = useState('welcome');
  const [hydrated, setHydrated] = useState(false);

  // Load persisted data from local device on mount
  useEffect(() => {
    const saved = loadPatientData(defaultData);
    setData(saved);
    setHydrated(true);
  }, []);

  const onUpdateData = useCallback((updates) => {
    setData((prev) => {
      const next = { ...prev, ...updates };
      if (updates.exercises) {
        next.exerciseCompleted = updates.exercises.filter((e) => e.completed).length;
        next.exerciseTotal = updates.exercises.length;
      }
      if (typeof updates.painScore === 'number') {
        next.painScore = updates.painScore;
        next.biomarkerValues = (next.biomarkerValues || defaultBiomarkers).map((b) =>
          b.id === 'pain_index' ? { ...b, value: updates.painScore } : b
        );
      }
      const bio = calcBioLeg(BIOLEG_MODEL, biomarkerValuesToMap(next.biomarkerValues || defaultBiomarkers), next.chronoAge || 42, 1.0);
      next.bioAge = bio.bioAge;
      return next;
    });
  }, []);

  // Auto-save to local device whenever data changes
  useEffect(() => {
    if (!hydrated) return;
    savePatientData(data);
  }, [data, hydrated]);

  const navTo = useCallback((p) => {
    setPage(p);
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  if (!hydrated) {
    return (
      <div className="bg-surface text-on-surface min-h-screen antialiased flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary animate-pulse">
            <Icon name="healing" size={20} fill={1} />
          </div>
          <p className="text-label-md text-on-surface-variant">Loading your care plan…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface text-on-surface min-h-screen antialiased selection:bg-secondary-container selection:text-on-secondary-container">
      {page === 'welcome' && <WelcomePage onGetStarted={() => navTo('home')} />}
      {page === 'home' && <DashboardPage data={data} navTo={navTo} />}
      {page === 'progress' && <ProgressPage data={data} navTo={navTo} onUpdateData={onUpdateData} />}
      {page === 'care-plan' && <CarePlanPage data={data} onUpdateData={onUpdateData} navTo={navTo} />}
      {page === 'meds' && <MedsPage data={data} onUpdateData={onUpdateData} navTo={navTo} />}
      {page === 'profile' && <ProfilePage data={data} navTo={navTo} />}
    </div>
  );
}

