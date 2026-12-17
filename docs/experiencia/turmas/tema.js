;(() => {
  const key = 'ford-kall:turmas:tema'
  const system = matchMedia('(prefers-color-scheme: dark)')
  const choices = { dark: 'Escuro', light: 'Claro', system: 'Seguir o sistema' }
  let preference = 'dark'
  try {
    const saved = localStorage.getItem(key)
    if (Object.hasOwn(choices, saved)) preference = saved
  } catch {}
  const dark = () => (preference === 'system' ? system.matches : preference === 'dark')
  const label = () => (dark() ? 'Usar tema claro' : 'Usar tema escuro')
  const glyph =
    () => `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
    <path d="${dark() ? 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5' : 'M20.8 14A9.2 9.2 0 0 1 10 3.2A9.2 9.2 0 1 0 20.8 14Z'}"/></svg>`
  window.KallTheme = {
    button: () =>
      `<button type="button" class="icon theme-switch" title="${label()}" aria-label="${label()}">${glyph()}</button>`,
    select: () =>
      `<label>Tema<select data-theme-choice>${Object.entries(choices)
        .map(
          ([value, name]) =>
            `<option value="${value}" ${preference === value ? 'selected' : ''}>${name}</option>`,
        )
        .join('')}</select></label>`,
  }
  function apply() {
    const mode = dark() ? 'dark' : 'light'
    document.documentElement.dataset.theme = mode
    document.documentElement.style.colorScheme = mode
    document.querySelector('meta[name=theme-color]').content = dark() ? '#19191f' : '#fffefa'
    for (const b of document.querySelectorAll('.theme-switch')) {
      b.title = label()
      b.setAttribute('aria-label', b.title)
      b.innerHTML = glyph()
    }
    for (const select of document.querySelectorAll('[data-theme-choice]')) select.value = preference
    for (const img of document.querySelectorAll('[data-preview]'))
      img.src = dark() ? `previas/noite/${img.dataset.preview}.webp` : img.dataset.day
  }
  function choose(value) {
    preference = value
    try {
      localStorage.setItem(key, value)
    } catch {}
    apply()
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.theme-switch')) choose(dark() ? 'light' : 'dark')
  })
  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-theme-choice]')) choose(e.target.value)
  })
  window.addEventListener('storage', (e) => {
    if (e.key === key) {
      preference = Object.hasOwn(choices, e.newValue) ? e.newValue : 'dark'
      apply()
    }
  })
  system.addEventListener('change', () => {
    if (preference === 'system') apply()
  })
  apply()
  document.addEventListener('DOMContentLoaded', apply)
})()
