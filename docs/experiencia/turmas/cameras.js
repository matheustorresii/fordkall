;(() => {
  // Frames fictícios. A exibição da mesa fica separada do envio de vídeo da call.
  window.KallCameras = ({ s, c, me, remote, portrait, ic, btn, pop, inVoice }) => {
    let mode = 'normal'
    const hidden = new Set()
    const sizes = [
      ['off', 'Só avatares'],
      ['normal', 'Normal'],
      ['large', 'Grande'],
    ]
    const enabled = (id) => (id === me ? inVoice() && s.video : id >= 0 && id < me)
    const visible = (id) => mode !== 'off' && enabled(id) && !hidden.has(id)
    const photo = (id) =>
      `<span class="cam-photo" aria-hidden="true" style="background-position:${((id % 4) * 100) / 3}% ${Math.floor(id / 4) * 100}%"></span>`
    const avatar = (id, size) =>
      visible(id)
        ? `<span class="cam-inline" style="--cam-size:${size}px">${photo(id)}</span>`
        : portrait(id, size)
    function bubble(id, style = '') {
      const name = remote(id)
      const pinned = c().game.focusCam === id
      const speaker = c().game.players.find((p) => p !== me && enabled(p)) === id
      return btn(
        'focusCam:' + id,
        `${photo(id)}<b>${speaker ? ic('wave', 14) : ''}${name}</b>`,
        `cam-bubble ${style} ${speaker ? 'cam-speaker' : ''} ${pinned ? 'cam-zoom' : ''}`,
        `${pinned ? 'Reduzir' : 'Ampliar'} câmera de ${name}${speaker ? ' · falando' : ''}`,
        `aria-pressed="${pinned}"`,
      )
    }
    function seat(id, style = '') {
      if (visible(id)) return bubble(id, style)
      return `<span class="deal-seat ${style}">${portrait(id, 40)}<b>${remote(id)}</b></span>`
    }
    function control() {
      const count = c().game.players.filter(visible).length
      return btn(
        'tableCams',
        ic(count ? 'cam' : 'offcam', 18) + `<span>Câmeras</span>${count ? `<b>${count}</b>` : ''}`,
        'cam-tool',
        'Câmeras da mesa',
      )
    }
    function crew(id) {
      return visible(id) ? bubble(id) : `<div>${portrait(id, 49)}<strong>${remote(id)}</strong></div>`
    }
    function audience(g) {
      // Truco e Poker já têm uma posição por pessoa. Em The Mind a câmera local entra junto dos parceiros.
      if (mode === 'off' || [5, 7, 9].includes(g.index) || g.phase !== 'playing') return ''
      const ids = g.players.filter(visible)
      if (!ids.length) return ''
      return `<aside class="cam-rim" aria-label="Câmeras dos jogadores" style="--n:${ids.length}">${ids.map((id) => bubble(id)).join('')}</aside>`
    }
    function modal() {
      const ids = c().game.players
      const chooser = sizes
        .map(([value, label], i) =>
          btn('camSize:' + i, label, 'cam-size', '', `aria-pressed="${value === mode}"`),
        )
        .join('')
      const people = ids
        .map((id) => {
          const on = visible(id)
          const status = !enabled(id) ? 'Câmera desligada' : on ? 'Visível na mesa' : 'Oculta pra você'
          const toggle = enabled(id)
            ? btn(
                'hideCam:' + id,
                on ? 'Ocultar' : 'Mostrar',
                'soft',
                `${on ? 'Ocultar' : 'Mostrar'} câmera de ${remote(id)}`,
              )
            : ''
          return `<div class="cam-row">${avatar(id, 46)}<div class="name"><strong>${remote(id)}</strong><small>${status}</small></div>${toggle}</div>`
        })
        .join('')
      return pop(
        `<div class="cam-panel">
       <div class="cam-sizes" role="group" aria-label="Tamanho das câmeras">${chooser}</div>
       <div class="cam-list">${people}</div>
       <p>Toque num rosto para ampliar ou reduzir. Só você vê esses ajustes.</p>
       <small>Prévia com imagens simuladas. Sua webcam não é acessada.</small>
       ${btn('close', 'Voltar à mesa', 'primary')}
       </div>`,
        'Câmeras na mesa',
      )
    }
    function run(op, id) {
      const g = c().game
      switch (op) {
        case 'camSize':
          mode = sizes[id][0]
          g.focusCam = null
          if (mode !== 'off' && !g.players.some(visible)) g.players.forEach((p) => hidden.delete(p))
          s.dialog = ''
          break
        case 'hideCam':
          if (visible(id)) hidden.add(id)
          else {
            hidden.delete(id)
            if (mode === 'off') mode = 'normal'
          }
          if (g.focusCam === id) g.focusCam = null
          break
        case 'focusCam':
          g.focusCam = g.focusCam === id ? null : id
          break
        default:
          return false
      }
      return true
    }
    return { control, crew, seat, audience, avatar, modal, run, visible, mode: () => mode }
  }
})()
