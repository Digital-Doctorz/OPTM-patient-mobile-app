// OPTM Patient App — Local-first persistence layer
// Everything is auto-saved to the user's device (localStorage) so data
// survives refreshes, tab closes, and re-opens. No network required.

export const STORAGE_KEY = 'optm_patient_data_v1'
export const STORAGE_VERSION = '1.0.0'

export function loadPatientData(defaultData) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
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

function mergeDefaults(def, saved) {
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

export function savePatientData(data) {
  try {
    const payload = { ...data, _lastSaved: Date.now(), _version: STORAGE_VERSION }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch (e) {
    console.warn('[OPTM storage] Failed to save to localStorage', e)
    return false
  }
}

export function exportPatientData(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `OPTM-Patient-Data-${new Date().toISOString().slice(0, 10)}.json`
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

export function clearPatientData() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch (e) {
    console.warn('[OPTM storage] Failed to clear localStorage', e)
    return false
  }
}
