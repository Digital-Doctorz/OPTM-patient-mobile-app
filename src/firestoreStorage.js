// OPTM Patient App — Firestore-backed persistence
//
// Mirrors the storage.js API (loadPatientData / savePatientData / ...) but
// persists each patient's data to Firestore under users/{uid}/patients/{patientId},
// so every patient's information lives in their own document. Falls back to
// localStorage (storage.js) when no user is signed in, so the app keeps
// working offline / before sign-in.
//
// Import this module instead of storage.js anywhere Firebase persistence is
// wanted. App seeds it from Firebase auth state on mount.

import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  query,
  getDocs,
} from 'firebase/firestore';

import {
  loadPatientData as loadLocal,
  savePatientData as saveLocal,
  exportPatientData as exportLocal,
  importPatientData as importLocal,
  clearPatientData as clearLocal,
  listPatients as listLocalPatients,
} from './storage';
import { auth, db } from './firebase';
import { onAuthState as firebaseOnAuthState } from './firebase';

const COLLECTION = 'users';
const PATIENTS_SUB = 'patients';

// Current user, or null when Firebase is unconfigured / signed out.
function currentUser() {
  return auth?.currentUser ?? null;
}

// Firestore rejects `undefined` field values — deep-strip them before writing.
function stripUndefined(value) {
  if (Array.isArray(value)) return value.map(stripUndefined);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out;
  }
  return value;
}

// Derive a Firestore-safe document id from a patient name.
function patientDocId(patientName) {
  return String(patientName || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 64);
}

// Strip Firestore-only metadata before returning data to the app.
function clean(data) {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map(clean);
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === '_firestore' || key === '_uid') continue;
    out[key] = clean(value);
  }
  return out;
}

// Deep-merge saved (Firestore) data over defaults, like storage.js does.
function mergeDefaults(def, saved) {
  const out = { ...saved };
  for (const key of Object.keys(def)) {
    if (!(key in out)) {
      out[key] = def[key];
    } else if (
      typeof def[key] === 'object' &&
      def[key] !== null &&
      !Array.isArray(def[key]) &&
      typeof out[key] === 'object' &&
      out[key] !== null &&
      !Array.isArray(out[key])
    ) {
      out[key] = mergeDefaults(def[key], out[key]);
    }
  }
  return out;
}

// Patient document path for the current user + patient name.
function patientDocRef(userUid, patientName) {
  return doc(db, COLLECTION, userUid, PATIENTS_SUB, patientDocId(patientName));
}

// List all patients stored for the current Firebase user.
async function listFirestorePatients(userUid) {
  try {
    const q = query(collection(db, COLLECTION, userUid, PATIENTS_SUB));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...clean(d.data()) }));
  } catch (e) {
    console.warn('[Firestore] list patients failed', e);
    return [];
  }
}

// Load patient data for the current user (Firestore if signed in, else localStorage).
export async function loadPatientData(defaultData, patientName = 'default') {
  const user = currentUser();
  if (!user) return loadLocal(defaultData, patientName);
  try {
    const snap = await getDoc(patientDocRef(user.uid, patientName));
    if (snap.exists()) {
      const firestoreData = clean(snap.data());
      // Merge with defaults so newly-added fields never come back undefined.
      return mergeDefaults(defaultData, firestoreData);
    }
    // No Firestore doc yet: seed from localStorage if present, else defaults.
    const local = loadLocal(defaultData, patientName);
    if (Object.keys(local).length > 0) {
      await savePatientData(local, patientName);
      return local;
    }
    return defaultData;
  } catch (e) {
    console.warn('[Firestore] load failed, falling back to localStorage', e);
    return loadLocal(defaultData, patientName);
  }
}

// Save patient data (Firestore if signed in, else localStorage).
// Returns 'cloud+local' when Firestore accepted the write (signed in),
// 'local' when only the device copy succeeded, and throws when even the
// local write fails — callers use this to show honest sync status.
export async function savePatientData(data, patientName = 'default') {
  const user = currentUser();
  const payload = stripUndefined({ ...data, _lastSaved: Date.now(), _uid: user?.uid ?? null });
  if (user) {
    try {
      // Full replace (no merge) so removed fields/entries never resurrect.
      await setDoc(patientDocRef(user.uid, patientName), payload);
      saveLocal(payload, patientName); // also keep a local copy for offline
      return 'cloud+local';
    } catch (e) {
      console.warn('[Firestore] save failed, writing local only', e);
      if (saveLocal(payload, patientName)) return 'local';
      throw e;
    }
  }
  if (saveLocal(payload, patientName)) return 'local';
  throw new Error('Local save failed');
}

// Export current patient's data (Firestore if signed in, else localStorage).
export async function exportPatientData(data, patientName = 'default') {
  const user = currentUser();
  if (user) {
    try {
      const snap = await getDoc(patientDocRef(user.uid, patientName));
      const firestoreData = snap.exists() ? clean(snap.data()) : data;
      const blob = new Blob([JSON.stringify(firestoreData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safe = String(patientName || 'patient').replace(/[^a-z0-9_-]/gi, '_');
      a.download = `OPTM-Patient-Data-${safe}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return true;
    } catch (e) {
      console.warn('[Firestore] export failed, exporting local data', e);
    }
  }
  return exportLocal(data, patientName);
}

// Import patient data from a file (writes to Firestore if signed in).
export async function importPatientData(file, patientName = 'default') {
  const parsed = await importLocal(file);
  const user = currentUser();
  if (user) {
    try {
      await setDoc(patientDocRef(user.uid, patientName), { ...parsed, _uid: user.uid, _lastSaved: Date.now() }, { merge: true });
    } catch (e) {
      console.warn('[Firestore] import write failed', e);
    }
  }
  saveLocal(parsed, patientName);
  return parsed;
}

// Clear patient data (Firestore if signed in, else localStorage).
export async function clearPatientData(patientName = 'default') {
  const user = currentUser();
  if (user) {
    try {
      // Delete the patient document entirely, then remove the local copy.
      await deleteDoc(patientDocRef(user.uid, patientName));
    } catch (e) {
      console.warn('[Firestore] clear failed', e);
    }
  }
  return clearLocal(patientName);
}

// List all patients (Firestore if signed in, else localStorage).
export async function listPatients() {
  const user = currentUser();
  if (user) {
    try {
      return await listFirestorePatients(user.uid);
    } catch (e) {
      console.warn('[Firestore] list failed, falling back to localStorage', e);
      return listLocalPatients();
    }
  }
  return listLocalPatients();
}

// Re-export Firebase's auth-state listener so callers (App.jsx) can subscribe
// to sign-in/sign-out and load each user's patients/{patientName} document accordingly.
export const onAuthState = firebaseOnAuthState;

export { COLLECTION, PATIENTS_SUB, patientDocId };
