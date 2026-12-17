// Só os índices das ilustrações ficam salvos neste navegador.
;(() => {
  const animals = ['Cachorro', 'Gato', 'Urso', 'Coelho', 'Sapo', 'Pato', 'Lontra']
  const key = 'fordkall.turmas.avatares.v1'
  const isAnimal = (n) => Number.isInteger(n) && n >= 0 && n < animals.length
  const random = (length) => Math.floor(Math.random() * length)
  const shuffle = () => {
    const order = animals.map((_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = random(i + 1)
      const other = order[j]
      order[j] = order[i]
      order[i] = other
    }
    return order
  }
  const dice = `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <g transform="rotate(-13 16 16)">
      <rect x="4" y="4" width="24" height="24" rx="6"/>
      <path d="M10 10h.01M22 10h.01M16 16h.01M10 22h.01M22 22h.01" stroke-linecap="round" stroke-width="3.8"/>
    </g>
  </svg>`

  window.KallBichos = ({ me, names, pop, btn, ic, act, s }) => {
    let stored
    try {
      stored = JSON.parse(localStorage.getItem(key))
    } catch {
      // O navegador pode bloquear o armazenamento ao abrir o arquivo local.
    }
    const ids = stored?.order
    const valid =
      Array.isArray(ids) &&
      ids.length === animals.length &&
      ids.every(isAnimal) &&
      new Set(ids).size === animals.length
    const order = valid ? ids : shuffle()
    let current = isAnimal(stored?.current) ? stored.current : me
    let draft = current
    let temporary = false
    function save() {
      try {
        localStorage.setItem(key, JSON.stringify({ order, current }))
        temporary = false
      } catch {
        temporary = true
      }
    }
    if (!valid) save()

    const figure = (index, size, status = false, mine = false) => {
      const pos = [0, 33.33, 66.67, 100]
      const shape = index > me ? ' square' : mine && isAnimal(index) ? ' bicho-meu' : ''
      return `<span aria-hidden="true" class="portrait${shape}" style="--size:${size}px;background-position:${pos[index % 4]}% ${pos[Math.floor(index / 4)]}%">${status ? '<i></i>' : ''}</span>`
    }
    const portrait = (id, size = 36, status = false) =>
      figure(id === me ? current : (order[id] ?? id), size, status, id === me)

    function profile() {
      return `<div class="info bicho-perfil">
        ${portrait(me, 52)}
        <div class="name"><h3>${names[me]}</h3><small>${animals[current] || 'Foto de perfil'}</small></div>
        ${act('avatar', 'draw', 'Trocar avatar', 'soft')}
      </div>${temporary ? '<p role="status">O navegador bloqueou o salvamento. Seu avatar vale até recarregar a página.</p>' : ''}`
    }

    function panel() {
      const photo = draft === me
      const picks = animals.map((name, n) => {
        const selected = draft === n
        return btn(
          'bicho:' + n,
          figure(n, 54) + name + (selected ? `<i>${ic('check', 14)}</i>` : ''),
          'bicho-item',
          'Escolher ' + name.toLowerCase(),
          `aria-pressed="${selected}"`,
        )
      })
      return pop(
        `<div class="bicho-previa">
          ${figure(draft, 88, false, true)}
          <div>
            <div role="status"><small>Prévia</small><strong>${animals[draft] || 'Foto de exemplo'}</strong></div>
            ${act('bichoFoto', photo ? 'x' : 'photo', photo ? 'Remover foto' : 'Restaurar foto')}
          </div>
        </div>
        <div class="bicho-grade" role="group" aria-label="Escolha um bichinho">
          ${picks.join('')}
          ${btn('bichoSortear', `<span>${dice}</span>Sortear`, 'bicho-item bicho-sorteio', 'Sortear outro bichinho')}
        </div>
        <div class="bicho-fim">
          ${btn('bichoVoltar', 'Cancelar', 'soft')}
          ${btn('bichoSalvar', 'Salvar avatar', 'primary', '', current === draft ? 'disabled' : '')}
        </div>`,
        'Seu avatar',
      )
    }

    function run(op, n) {
      switch (op) {
        case 'avatar':
          draft = current
          s.dialog = 'avatar'
          break
        case 'bicho':
          if (isAnimal(n)) draft = n
          break
        case 'bichoFoto':
          draft = draft === me ? random(animals.length) : me
          break
        case 'bichoSortear': {
          const options = order.filter((id) => id !== draft && id !== current)
          draft = options[random(options.length)]
          break
        }
        case 'bichoSalvar':
          current = draft
          save()
          s.dialog = 'prefs'
          break
        case 'bichoVoltar':
          s.dialog = 'prefs'
          break
        default:
          return false
      }
      return true
    }
    return { portrait, panel, run, profile }
  }
})()
