// OPTM Patient App — Local-first persistence layer
// Everything is auto-saved to the user's device (localStorage) so data
// survives refreshes, tab closes, and re-opens. No network required.
//
// Each patient's data is stored under its own localStorage key so multiple
// patients can coexist on the same device without overwriting each other.

export const STORAGE_PREFIX = 'optm_patient_data_v1_'
export const STORAGE_VERSION = '1.0.0'

// Build the per-patient storage key. Falls back to 'default' if no name given.
export function patientStorageKey(patientName = 'default') {
  const safe = String(patientName || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 64)
  return `${STORAGE_PREFIX}${safe}`
}

// List every patient name that has stored data on this device.
// Returns the real patient names stored inside each record (falling back
// to the sanitized storage key only when a record has no name), so the
// Profile switcher shows readable names like "Aarav Sharma".
export function listPatients() {
  try {
    const names = new Set()
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(STORAGE_PREFIX)) {
        let name = key.slice(STORAGE_PREFIX.length)
        try {
          const parsed = JSON.parse(localStorage.getItem(key) || '{}')
          if (parsed && typeof parsed.patientName === 'string' && parsed.patientName.trim()) {
            name = parsed.patientName
          }
        } catch { /* keep key-derived name */ }
        names.add(name)
      }
    }
    return Array.from(names)
  } catch (e) {
    console.warn('[OPTM storage] Failed to list patients', e)
    return []
  }
}

export function loadPatientData(defaultData, patientName = 'default') {
  try {
    const raw = localStorage.getItem(patientStorageKey(patientName))
    if (!raw) return defaultData
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaultData
    }
    // Deep-merge defaults so newly-added fields never come back undefined
    return mergeDefaults(defaultData, parsed)
  } catch (e) {
    console.warn('[OPTM storage] Failed to load from localStorage', e)
    return defaultData
  }
}

// Deep-merge saved data over defaults so newly-added fields never come
// back undefined. Shared by storage.js and firestoreStorage.js (the only
// copy — do not re-implement it there).
export function mergeDefaults(def, saved) {
  const out = { ...saved }
  for (const key of Object.keys(def)) {
    if (!(key in out)) {
      out[key] = def[key]
    } else if (
      typeof def[key] === 'object' &&
      def[key] !== null &&
      !Array.isArray(def[key]) &&
      typeof out[key] === 'object' &&
      out[key] !== null &&
      !Array.isArray(out[key])
    ) {
      out[key] = mergeDefaults(def[key], out[key])
    }
  }
  return out
}

export function savePatientData(data, patientName = 'default') {
  try {
    const payload = { ...data, _lastSaved: Date.now(), _version: STORAGE_VERSION }
    localStorage.setItem(patientStorageKey(patientName), JSON.stringify(payload))
    return true
  } catch (e) {
    console.warn('[OPTM storage] Failed to save to localStorage', e)
    return false
  }
}

export function exportPatientData(data, patientName = 'default') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safe = String(patientName || 'patient').replace(/[^a-z0-9_-]/gi, '_')
  a.download = `OPTM-Patient-Data-${safe}-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function importPatientData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        resolve(JSON.parse(e.target.result))
      } catch (err) {
        reject(new Error('Invalid backup file'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

export function clearPatientData(patientName = 'default') {
  try {
    localStorage.removeItem(patientStorageKey(patientName))
    return true
  } catch (e) {
    console.warn('[OPTM storage] Failed to clear localStorage', e)
    return false
  }
}
