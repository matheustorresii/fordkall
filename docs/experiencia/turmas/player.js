;(() => {
  window.KallPlayer = ({ s, threads, c, root, me, btn, icon, act, ic, clean, pop, cover }) => {
    const key = (i) =>
      i < 11 ? String(i) : (threads[i].radioId ??= 'extra-' + Math.random().toString(36).slice(2))
    let job
    const radio = window.KallRadio(() => {
      clearTimeout(job)
      job = setTimeout(refresh, 12)
    })
    const read = (i) => radio.read(key(i))
    const tracks = radio.catalog
    const time = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0')
    const art = (id, size) => cover([10, 11, 9][id], size)
    const repeat = { off: 'Sem repetir', one: 'Repetir faixa', all: 'Repetir fila' }
    const title = (id) => tracks[id].title
    const room = () => s.musicRoom ?? s.here
    function anchor() {
      const i = s.listen ?? s.here
      const a = read(i)
      if (a.current === null || (!a.listening && !a.playing)) return ''
      return btn(
        'playlist',
        ic(a.listening ? 'headphones' : 'music', 16) +
          `<span class="ell">${a.playing ? (a.listening ? '' : 'Ouvir · ') : 'Em pausa · '}${title(a.current)}</span>`,
        'anchor',
        `Música de ${threads[i].name}`,
      )
    }
    function button() {
      const active = s.listen ?? s.here
      const a = read(active)
      return icon(
        'playlist',
        'music',
        'Música de ' + threads[active].name,
        a.playing ? 'playing-now' : '',
      )
    }
    function song() {
      const a = read(s.here)
      if (a.current === null) return btn('music', ic('music') + 'Montar nova fila', 'soft')
      return `<article class="activity song"><div class="info">${art(a.current, 55)}<div class="name"><strong>${title(a.current)}</strong><small>${a.playing ? (a.listening ? 'Você está ouvindo' : 'Tocando na turma') : 'Pausada na turma'}</small></div></div>
 <div class="row">${a.playing && a.listening ? act('leaveMusic', 'deaf', 'Sair da escuta', 'soft') : a.playing ? act('joinSong', 'headphones', 'Ouvir junto', 'primary') : act('playSong', 'play', 'Tocar para todos', 'primary')}${btn('music', 'Ver fila', 'soft')}</div></article>`
    }
    function item(track, ops) {
      return `<div class="track">${art(track.id, 38)}<span class="name"><strong>${track.title}</strong><small>${time(track.duration)}</small></span>${ops}</div>`
    }
    function controls() {
      const i = room()
      const a = read(i)
      const track = tracks[a.current]
      const status = a.listeners === 1 ? '1 aba com áudio' : `${a.listeners} abas com áudio`
      const local = a.listening
        ? `<div class="local-level">${ic('vol', 18)}<label>Meu volume <output>${a.volume}%</output><input data-audio="volume" type="range" aria-label="Meu volume" min="0" max="100" value="${a.volume}"></label>${btn('leaveMusic', 'Sair da escuta', 'quiet-btn')}</div>`
        : `${act('joinSong', 'headphones', a.playing ? 'Ouvir junto' : 'Ativar áudio aqui', 'soft')}${s.listen !== null ? `<small>A escuta aqui substitui a de ${threads[s.listen].name} nesta aba.</small>` : ''}`
      const play = a.playing
        ? act('pauseSong', 'pause', 'Pausar para todos', 'primary')
        : act('playSong', 'play', 'Tocar para todos', 'primary')
      const list = a.queue
        .map((id, j) =>
          item(
            tracks[id],
            icon('selectSong:' + j, 'play', 'Tocar ' + title(id) + ' agora') +
              (j ? icon('nextSong:' + j, 'arrow', 'Tocar ' + title(id) + ' em seguida', 'to-top') : '') +
              icon('removeSong:' + j, 'x', 'Remover ' + title(id)),
          ),
        )
        .join('')
      const options = tracks
        .map((t) => item(t, icon('addSong:' + t.id, 'plus', 'Adicionar ' + t.title, 'add-track')))
        .join('')
      return `<div class="radio-ui">
 ${i !== s.here ? btn('music', 'Ver a fila de ' + c().name, 'switch-list') : s.listen !== null && s.listen !== i ? btn('playlist', 'Voltar à escuta em ' + threads[s.listen].name, 'switch-list') : ''}
 ${
   track
     ? `<div class="record">
 <div class="info">${art(a.current, 74)}<div class="name"><small>${threads[i].name}</small><h2>${track.title}</h2><small>${a.playing ? 'Tocando' : 'Em pausa'} · ${status}</small></div></div>
 <div class="scrub"><span data-elapsed>${time(a.position)}</span><input data-audio="seek" aria-label="Posição para todos" type="range" min="0" max="${track.duration}" step=".1" value="${a.position}"><span>${time(track.duration)}</span></div>
 <div class="playback">${icon('previousSong', 'skip', 'Faixa anterior para todos', 'previous')}${play}${btn('skipSong', ic('skip'), 'icon', 'Próxima para todos', a.queue.length || a.repeat === 'all' ? '' : 'disabled')}${btn('repeatSong', `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 11V9a4 4 0 0 1 4-4h13m-4-4 4 4-4 4M21 13v2a4 4 0 0 1-4 4H4m4 4-4-4 4-4"/></svg><span>${repeat[a.repeat]}</span>`, 'repeat-mode mode-' + a.repeat, 'Alternar repetição · ' + repeat[a.repeat])}</div></div>
 ${local}${a.error ? `<p role="alert">${clean(a.error)}</p>` : ''}
 <div class="queue-title"><strong>A seguir · ${a.queue.length}</strong>${btn('clearSongs', 'Encerrar música', 'quiet-btn')}</div>
 ${list || '<small>Fim da fila. Escolha outra faixa abaixo.</small>'}`
     : `<div class="info">${cover(10, 70)}<div class="name"><strong>${threads[i].name}</strong><small>Escolha uma faixa para a turma.</small></div></div>${act('demoSongs', 'play', 'Tocar as três para todos', 'primary')}`
 }
 <div class="queue-title"><strong>Adicionar à fila</strong></div>${options}
 <small><a class="second-tab" target="_blank" rel="noopener" href="#ouvir-${key(i)}">Testar em outra aba ↗</a> · Toque em Ouvir junto na segunda aba deste navegador.</small>
 </div>`
    }
    function modal() {
      if (s.dialog === 'clearMusic')
        return pop(
          `<p>Isso para a música e limpa a fila de ${threads[room()].name} para todos.</p>${btn('stopSong', 'Encerrar para todos', 'primary')}${btn('playlistBack', 'Cancelar', 'soft')}`,
          'Encerrar a música?',
        )
      return pop(controls(), 'Música da turma')
    }
    function listen(i) {
      radio.listen(key(i))
      s.listen = read(i).listening ? i : null
    }
    function run(op, n) {
      if (op === 'music' || op === 'playlist' || op === 'playlistBack') {
        s.musicRoom = op === 'playlistBack' ? room() : op === 'playlist' ? (s.listen ?? s.here) : s.here
        s.dialog = 'music'
        return true
      }
      if (op === 'clearSongs') {
        s.dialog = 'clearMusic'
        return true
      }
      const i = ['music', 'clearMusic'].includes(s.dialog) ? room() : s.here
      const id = key(i)
      const a = read(i)
      switch (op) {
        case 'joinSong':
          listen(i)
          break
        case 'playSong':
          if (!a.listening) listen(i)
          radio.control(id, 'play')
          break
        case 'pauseSong':
          radio.control(id, 'pause')
          break
        case 'previousSong':
          radio.control(id, 'previous')
          break
        case 'selectSong':
          if (!a.listening) listen(i)
          radio.control(id, 'select', n)
          break
        case 'skipSong':
          radio.control(id, 'skip')
          break
        case 'repeatSong':
          radio.control(id, 'repeat', { off: 'all', all: 'one', one: 'off' }[a.repeat])
          break
        case 'leaveMusic':
          radio.leave()
          s.listen = null
          break
        case 'demoSongs':
        case 'addSong': {
          if (op === 'demoSongs') {
            tracks.forEach((t) => radio.control(id, 'add', t.id))
            listen(i)
            radio.control(id, 'play')
          } else radio.control(id, 'add', n)
          if (!threads[i].lines.some((l) => l[3] === 'track'))
            threads[i].lines.push([me, 'Uma música pra gente ouvir.', 'agora', 'track'])
          break
        }
        case 'nextSong':
          radio.control(id, 'next', n)
          break
        case 'removeSong':
          radio.control(id, 'remove', n)
          break
        case 'stopSong':
          radio.control(id, 'stop')
          if (s.listen === i) {
            radio.leave()
            s.listen = null
          }
          s.dialog = 'music'
          break
        default:
          return false
      }
      return true
    }
    function input(el) {
      if (el.dataset.audio === 'volume') {
        radio.volume(el.valueAsNumber)
        el.closest('label').querySelector('output').value = el.value + '%'
      } else if (el.dataset.audio === 'seek') {
        el.dataset.dragging = 'true'
        root.querySelector('[data-elapsed]').textContent = time(el.valueAsNumber)
      }
    }
    root.addEventListener('change', (event) => {
      const el = event.target
      if (el.dataset.audio === 'seek') {
        delete el.dataset.dragging
        radio.control(key(room()), 'seek', el.valueAsNumber)
      }
    })
    const set = (selector, value) => {
      const elem = root.querySelector(selector)
      if (elem && elem.innerHTML !== value) elem.innerHTML = value
    }
    let snapshot = ''
    function signature() {
      const { volume, position, ...rest } = read(room())
      return JSON.stringify([room(), rest])
    }
    function mount() {
      snapshot = s.dialog === 'music' ? signature() : ''
    }
    function refresh() {
      if (s.listen !== null && !read(s.listen).listening) s.listen = null
      if (s.listen !== null && read(s.listen).current === null) {
        radio.leave()
        s.listen = null
      }
      if (s.dialog === 'music' && signature() !== snapshot) {
        const active = document.activeElement?.dataset?.do
        const old = root.querySelector('.radio-ui')
        if (old) {
          old.outerHTML = controls()
          mount()
          root
            .querySelectorAll('.radio-ui [data-tooltip]')
            .forEach((el) => (el.title = el.dataset.tooltip))
          if (active) root.querySelector(`dialog [data-do="${active}"]`)?.focus({ preventScroll: true })
        }
      }
      set('[data-song-card]', song())
      set('[data-listening]', anchor())
      set('[data-game-music]', button())
    }
    setInterval(() => {
      if (s.dialog !== 'music') return
      const range = root.querySelector('[data-audio="seek"]')
      if (!range || range.dataset.dragging) return
      const a = read(room())
      range.value = a.position
      root.querySelector('[data-elapsed]').textContent = time(a.position)
    }, 250)
    return {
      button: () => `<span data-game-music>${button()}</span>`,
      song: () => `<div data-song-card>${song()}</div>`,
      anchor: () => `<span data-listening>${anchor()}</span>`,
      modal,
      run,
      input,
      mount,
    }
  }
})()
