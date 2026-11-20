// Core data types for Last Done Tracker

// Color palette (matching Tailwind config CSS variables)
export type Color =
  | 'canvas'
  | 'surface'
  | 'inset'
  | 'ink'
  | 'muted'
  | 'faint'
  | 'line'
  | 'line-strong'
  | 'accent'
  | 'accent-soft'

// Person / assignee
export type Person = {
  id: string
  name: string
  color: string  // hex color like '#5b5bd6' or Tailwind color key
  initials?: string
}

// Category (tree structure - can have parent categories)
export type Category = {
  id: string
  name: string
  color: string
  parentId?: string | null
  children?: Category[]
}

// Chore choreography types
export type CadencePreset =
  | { label: 'No schedule'; days: null }
  | { label: 'Daily'; days: 1 }
  | { label: 'Every 2 days'; days: 2 }
  | { label: 'Weekly'; days: 7 }
  | { label: 'Every 2 weeks'; days: 14 }
  | { label: 'Monthly'; days: 30 }
  | { label: 'Every 3 months'; days: 91 }
  | { label: 'Every 6 months'; days: 182 }
  | { label: 'Yearly'; days: 365 }

export type Chore = {
  id: string
  name: string
  icon: string  // Lucide-react icon key (e.g. 'droplets', 'home')
  categoryId?: string | null
  cadenceDays?: number | null  // references CadencePreset.days, or custom value
  personId?: string | null  // references Person.id
  season?: { start: number; end: number } | null  // month numbers 1-12, supports wrap-around
  note?: string
  archived?: boolean
  startAt?: number  // Unix timestamp (ms), optional - if set, chore starts at that date
  createdAt?: number  // Unix timestamp (ms)
}

// Completion record
export type Completion = {
  id: string
  choreId: string
  ts: number  // Unix timestamp in ms
  note?: string
  personId?: string | null
}

// Store state shape
export type LastDoneMap = Record<string, number | null>  // choreId -> last done timestamp (ms) or null

// State enum from dates.js - used for UI coloring and labeling
export const STATE = {
  SCHEDULED: 'scheduled',
  FRESH: 'fresh',
  SOON: 'soon',
  DUE: 'due',
  OVERDUE: 'overdue',
  UNTIMED: 'untimed',
  DORMANT: 'dormant',
} as const

export type StateValue = typeof STATE[keyof typeof STATE]

// Progress is a fraction: 0 = just done, 1 = exactly due, >1 = overdue
export type Progress = number

// Color mapping returns {bg, ring, text} rgb arrays
export type ColorSet = {
  bg: [number, number, number]
  ring?: [number, number, number]
  text: [number, number, number]
}

// App-wide settings
export type Settings = {
  theme: 'system' | 'light' | 'dark'
  activePersonId?: string | null
  notificationsEnabled: boolean
  pushEnabled: boolean
  reminderHour: number  // hour of day (0-23) for overdue reminders
  syncEnabled: boolean
  syncCode: string  // 4-64 character code for device sync
  seededAt?: number  // when local data was generated/seeded
}

// Store context value
export type StoreContextValue = {
  state: {
    people: Person[]
    categories: Category[]
    chores: Chore[]
    completions: Completion[]
    settings: Settings
  }
  api: {
    addChore(chore: Omit<Chore, 'id'>): Promise<void>
    updateChore(id: string, payload: Partial<Chore>): Promise<void>
    deleteChore(id: string): Promise<void>
    complete(choreId: string, completion: { ts: number; note?: string; personId?: string }): Promise<void>
    clearChoreHistory(choreId: string): Promise<void>
    archiveChore(choreId: string): Promise<void>
    importData(data: unknown): Promise<void>
    exportData(): unknown
    setSettings(partial: Partial<Settings>): Promise<void>
  }
}