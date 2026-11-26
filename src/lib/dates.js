// Core date + cadence + color-state math for Last Done Tracker.
// Types are defined in src/types/index.ts

// ==== Constants ====
export const DAY_MS = 86_400_000  // 24 * 60 * 60 * 1000

// STATE enum — each value maps to a background+text color scheme below
export const STATE = {
  SCHEDULED: 'scheduled',
  FRESH: 'fresh',
  SOON: 'soon',
  DUE: 'due',
  OVERDUE: 'overdue',
  UNTIMED: 'untimed',
  DORMANT: 'dormant'
}

// ==== Utility functions ====

// rgb utility: converts [r,g,b] array to rgb() color value string
export function rgb(arr) {
  return `rgb(${arr[0]}, ${arr[1]}, ${arr[2]})`
}

// Human-readable relative time from a timestamp
export function relative(ts, fromTs) {
  const f = new Date(fromTs), t = new Date(ts)
  const d = Math.floor(Math.abs(t - f) / 86400000)
  if (d === 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d < 7) return `${d}d`
  if (t < f) return 'ago'
  return `${d}d from now`
}

// Preset cadence options (array: UI maps over it; label lookup via cadenceLabel)
export const CADENCE_PRESETS = [
  { label: 'No schedule', days: null },
  { label: 'Daily', days: 1 },
  { label: 'Every 2 days', days: 2 },
  { label: 'Weekly', days: 7 },
  { label: 'Every 2 weeks', days: 14 },
  { label: 'Monthly', days: 30 },
  { label: 'Every 3 months', days: 91 },
  { label: 'Every 6 months', days: 182 },
  { label: 'Yearly', days: 365 }
]

// ==== Demo data ====
export function seedData() {
  const now = Date.now()
  const me = { id: uuid('p'), name: 'Me', color: '#5b5bd6', initials: 'ME' }
  const partner = { id: uuid('p'), name: 'Alex', color: '#ec4899', initials: 'AL' }

  const cHome = { id: uuid('c'), name: 'Home', icon: 'home', parentId: null }
  const cPlants = { id: uuid('c'), name: 'Plants', icon: 'sprout', parentId: null }
  const cPets = { id: uuid('c'), name: 'Pets', icon: 'paw', parentId: null }
  const cHealth = { id: uuid('c'), name: 'Health', icon: 'health', parentId: null }
  const cCar = { id: uuid('c'), name: 'Car', icon: 'car', parentId: null }

  const categories = [cHome, cPlants, cPets, cHealth, cCar]
  const people = [me, partner]

  const mk = (name, icon, catId, cadenceDays, agoDays, personId, extra = {}) => ({
    id: uuid('ch'),
    name,
    icon,
    categoryId: catId,
    cadenceDays,
    personId: personId || null,
    season: null,
    note: '',
    archived: false,
    createdAt: now - 60 * DAY_MS,
    _seedAgoDays: agoDays,
    ...extra
  })

  const chores = [
    mk('Water the plants', 'droplets', cPlants.id, 3, 4, me.id),
    mk('Water the cactus', 'flower', cPlants.id, 21, 6, me.id),
    mk('Fertilise plants', 'leaf', cPlants.id, 30, 12, me.id),
    mk('Change the sheets', 'bed', cHome.id, 14, 10, partner.id),
    mk('Clean the bathroom', 'shower', cHome.id, 7, 8, me.id),
    mk('Vacuum', 'vacuum', cHome.id, 7, 2, partner.id),
    mk('Take out recycling', 'recycle', cHome.id, 7, 1, me.id),
    mk('Clean the litter box', 'cat', cPets.id, 2, 3, me.id),
    mk('Buy cat food', 'fish', cPets.id, 21, 15, partner.id),
    mk('Walk the dog', 'walk', cPets.id, 1, 0, me.id),
    mk('Dentist', 'health', cHealth.id, 182, 120, me.id),
    mk('Call Mom', 'phone', cHealth.id, 7, 9, me.id),
    mk('Refill prescription', 'pill', cHealth.id, 30, 26, me.id),
    mk('Change car oil', 'wrench', cCar.id, 182, 60, partner.id),
    mk('Check tyre pressure', 'car', cCar.id, 30, 40, me.id),
    mk('Salt the driveway', 'snow', cHome.id, 3, 5, me.id, { season: { start: 11, end: 2 } }),
    mk('Mow the lawn', 'sprout', cHome.id, 10, 7, partner.id, { season: { start: 4, end: 10 } })
  ]

  const completions = []
  for (const ch of chores) {
    const cadence = ch.cadenceDays || 7
    let last = now - ch._seedAgoDays * DAY_MS
    completions.push({ id: uuid('done'), choreId: ch.id, ts: last, note: '', personId: ch.personId })
    for (let k = 1; k <= 4; k++) {
      const t = last - k * cadence * DAY_MS - Math.random() * DAY_MS
      if (t > now - 400 * DAY_MS) completions.push({ id: uuid('done'), choreId: ch.id, ts: t, note: '', personId: ch.personId })
    }
    delete ch._seedAgoDays
  }

  return {
    version: 3,
    updatedAt: 0,
    people, categories, chores, completions,
    settings: { theme: 'system', activePersonId: null, notificationsEnabled: false, pushEnabled: false, reminderHour: 9, syncEnabled: false, syncCode: '', seededAt: now }
  }
}

// ==== UUID helper ====
export function uuid(prefix = '') {
  return `${prefix}-${Math.random().toString(36).substr(2, 9)}${Date.now().toString(36)}`
}

// ==== Date helpers ====
export function dayKey(ts) {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function dayOfWeek(ts) {
  return new Date(ts).getDay()
}

// ==== Progress & state ====

// Is the chore in season right now? Season months are 1-12 and may wrap past
// New Year (e.g. { start: 11, end: 2 } = Nov through Feb). No season = always.
export function inSeason(chore, nowTs) {
  const s = chore.season
  if (!s || !s.start || !s.end) return true
  const m = new Date(nowTs).getMonth() + 1
  return s.start <= s.end ? (m >= s.start && m <= s.end) : (m >= s.start || m <= s.end)
}

// Calculate progress fraction for a chore
// Returns 0 = just done, 1 = exactly due, >1 = overdue
export function progressFor(chore, lastDoneTs, nowTs) {
  if (!chore.cadenceDays || !lastDoneTs) return 1 // no schedule or never done -> "due at next cycle start"

  const elapsed = nowTs - lastDoneTs
  const expectedCycle = chore.cadenceDays * DAY_MS
  return elapsed / expectedCycle
}

// Determine the current state of a chore using STATE values above
export function stateOf(chore, lastDoneTs, nowTs) {
  if (!inSeason(chore, nowTs)) return STATE.DORMANT
  if (chore.startAt && nowTs < chore.startAt) return STATE.SCHEDULED
  if (!chore.cadenceDays) return STATE.UNTIMED
  if (!lastDoneTs) return STATE.DUE // scheduled but never done

  const prog = progressFor(chore, lastDoneTs, nowTs)
  if (prog < 0.75) return STATE.FRESH
  if (prog < 1) return STATE.SOON
  // "due" for the first day after the due moment, "overdue" after that
  if (nowTs - (lastDoneTs + chore.cadenceDays * DAY_MS) < DAY_MS) return STATE.DUE
  return STATE.OVERDUE
}

// Get human-readable label for cadence
export function cadenceLabel(cadenceDays) {
  if (!cadenceDays) return 'no schedule'
  const found = CADENCE_PRESETS.find(c => c.days === cadenceDays)
  if (found) return found.label
  if (cadenceDays % 365 === 0) return `Every ${cadenceDays / 365}y`
  if (cadenceDays % 30 === 0) return `Every ${cadenceDays / 30}mo`
  if (cadenceDays % 7 === 0) return `Every ${cadenceDays / 7}w`
  return `Every ${cadenceDays}d`
}

// Color mapping based on chore state
// Returns {bg, ring, text} as rgb arrays for Tailwind CSS var() usage
export function colorFor(state) {
  const schemes = {
    scheduled: { bg: [96, 102, 128], text: [255, 255, 255] },       // slate-700
    fresh: { bg: [34, 197, 94], text: [255, 255, 255] },            // emerald-500
    soon: { bg: [254, 215, 56], text: [255, 255, 255] },             // yellow-400 (actually amber)
    due: { bg: [236, 72, 153], text: [255, 255, 255] },              // pink-500
    overdue: { bg: [239, 68, 68], text: [255, 255, 255] },             // red-500
    untimed: { bg: [107, 114, 128], text: [255, 255, 255] },          // slate-600
    dormant: { bg: [75, 85, 99], text: [255, 255, 255] }               // slate-700 (darker)
  }
  return schemes[state] || schemes.untimed
}

// Full date string for display
export function fullDate(ts) {
  return new Date(ts).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// ==== Due date calculation ====

// Timestamp the chore is next due, or null when it has no schedule or has
// never been done. A chore with a future start date is due at its start.
export function dueFor(chore, lastDoneTs) {
  if (chore.startAt && (!lastDoneTs || lastDoneTs < chore.startAt) && Date.now() < chore.startAt) return chore.startAt
  if (!chore.cadenceDays || !lastDoneTs) return null
  return lastDoneTs + chore.cadenceDays * DAY_MS
}
