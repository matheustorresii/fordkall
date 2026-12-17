import { useSyncExternalStore } from 'react'
import { Icon } from './Icon'

const labels = { dark: 'Escuro', light: 'Claro', system: 'Seguir o sistema' } as const
type Theme = keyof typeof labels
const key = 'ford-kall:theme'
const system = window.matchMedia('(prefers-color-scheme: dark)')
const valid = (v: unknown): Theme => (v === 'light' || v === 'system' ? v : 'dark')
let preference: Theme = 'dark'
try {
  preference = valid(localStorage.getItem(key))
} catch {}
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const mode = () => (preference === 'system' ? (system.matches ? 'dark' : 'light') : preference)
function apply() {
  const value = mode()
  document.documentElement.dataset.theme = value
  document.documentElement.style.colorScheme = value
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', value === 'dark' ? '#1b1b22' : '#fffefa')
  listeners.forEach((notify) => notify())
}
function choose(value: Theme) {
  preference = value
  try {
    localStorage.setItem(key, value)
  } catch {}
  apply()
}
system.addEventListener('change', apply)
window.addEventListener('storage', (e) => {
  if (e.key === key) {
    preference = valid(e.newValue)
    apply()
  }
})
apply()
export function ThemeButton() {
  const dark = useSyncExternalStore(subscribe, mode) === 'dark'
  const label = dark ? 'Usar tema claro' : 'Usar tema escuro'
  return (
    <button
      type="button"
      className="theme-button"
      aria-label={label}
      title={label}
      onClick={() => choose(dark ? 'light' : 'dark')}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  )
}
export function ThemePreference() {
  const selected = useSyncExternalStore(subscribe, () => preference)
  return (
    <label className="theme-preference">
      Tema do aplicativo
      <select value={selected} onChange={(e) => choose(valid(e.target.value))}>
        {Object.entries(labels).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}
