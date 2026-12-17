// Transmissões de exemplo. O PiP exibe a arte da sessão sem capturar a tela ou receber mídia.
window.KallTela = ({
  root,
  s,
  c,
  threads,
  me,
  names,
  ic,
  icon,
  act,
  btn,
  pop,
  inVoice,
  go,
  post,
  paint,
  run,
}) => {
  const sources = [
    ['Aba de cinema', 'sessao.svg'],
    ['Janela do jogo', 'previas/truco-desktop.webp'],
    ['Tela inteira', '../../../public/cosmetics/background-arcade.webp'],
  ]
  const levels = new Map()
  const stopped = new Set()
  let selected = 0,
    ownSource = 0,
    presenter = null
  let pip = false,
    detached = null,
    position = null
  let full = false
  const key = (room, id) => room + '-' + id
  const idKey = () => key(s.watch, presenter)
  const title = (id) => (id === me ? 'Sua tela' : 'Tela de ' + names[id])
  const src = (id) => sources[id === me ? ownSource : 0][1]
  const watching = (room, id) => s.watch === room && presenter === id
  const available = (room, id) => (id === me ? s.share === room : threads[room]?.live === id)
  const level = () => {
    if (!levels.has(idKey())) levels.set(idKey(), { value: 75, muted: false })
    return levels.get(idKey())
  }
  function card(id) {
    if (!available(s.here, id)) return ''
    const label = watching(s.here, id)
      ? 'Ampliar'
      : stopped.has(key(s.here, id))
        ? 'Voltar a assistir'
        : id === me
          ? 'Ver minha tela'
          : 'Assistir à tela'
    if (watching(s.here, id) || stopped.has(key(s.here, id)))
      return `<article class="activity showscreen paused-preview">
      <div class="row">${ic('screen')}${title(id)}<span class="air">Ao vivo</span></div>
      ${act('watch:' + id, 'play', label, 'soft')}</article>`
    return `<article class="activity showscreen">
      <div class="stream" style="background-image:url(${src(id)})">${act('watch:' + id, 'play', label, 'light')}</div>
      <div class="row">${ic('screen')}${title(id)}<span class="air">Ao vivo</span></div></article>`
  }
  function sharePanel(group) {
    return pop(
      `${group}<p>Escolha o que mostrar para a turma. Esta simulação usa imagens de exemplo e não captura sua tela.</p>
      <div class="sources">${sources.map(([name, path], i) => btn('source:' + i, `<img src="${path}" alt=""><span>${name}</span>${i === selected ? ic('check') : ''}`, 'source-choice', name, `aria-pressed="${i === selected}"`)).join('')}</div>
      ${act('startShare', 'screen', 'Simular compartilhamento', 'primary')}`,
      'Compartilhar tela',
    )
  }
  function audioControl() {
    return icon(
      'screenAudio',
      level().muted ? 'deaf' : 'vol',
      level().muted ? 'Ouvir transmissão' : 'Silenciar transmissão',
      'stream-sound',
    )
  }
  function viewer() {
    const { muted, value } = level()
    return `<section class="viewer broadcast">
      <div class="screen-top">
        ${act('chat', 'back', 'Conversa', 'soft')}
        <strong>${title(presenter)}</strong>
        <span class="on-air">Ao vivo</span>
      </div>
      <div class="projection">
        <img class="film" src="${src(presenter)}" alt="Prévia simulada · ${title(presenter)}" draggable="false">
        <div class="watch-tools">
          ${audioControl()}<input type="range" min="0" max="100" value="${muted ? 0 : value}" aria-label="Meu volume da transmissão" data-screen-level>
          <output>${muted ? 0 : value}%</output>
          ${btn('pip', ic('pip') + '<span>PiP</span>', 'screen-action', 'PiP · Abrir janela flutuante')}
          ${btn('fullscreen', ic(full ? 'smaller' : 'full') + `<span>${full ? 'Sair da tela cheia' : 'Tela cheia'}</span>`, 'screen-action', full ? 'Sair da tela cheia' : 'Tela cheia')}
        </div>
      </div>
      <div class="watch-bottom">
        ${inVoice() ? '<span class="voice-note">Na call com a turma</span>' : act('voiceQuiet', 'headphones', 'Entrar na call', 'soft')}
        ${act('stopWatch', 'eyeOff', 'Parar de ver só pra mim', 'stop-watching')}
      </div>
    </section>`
  }
  function mini(canvas = false) {
    if (!pip || s.watch === null) return ''
    return `<section class="floating-film" aria-label="${title(presenter)} em janela flutuante">
      ${canvas ? '<canvas></canvas>' : `<img src="${src(presenter)}" alt="" draggable="false">`}
      <div class="float-tools">
        <strong>${title(presenter)}</strong>${audioControl()}
        ${icon('restore', 'full', 'Voltar à transmissão')}
        ${icon('stopWatch', 'x', 'Parar de ver só pra mim')}
      </div></section>`
  }
  const floating = () => (detached ? '' : mini())
  function anchor() {
    if (s.watch === null || s.stage === 'screen') return ''
    return `<div class="watch-link">${btn('restore', ic('full', 15) + `<span>${title(presenter)}</span>`, 'anchor miniScreen')}${icon('stopWatch', 'x', 'Parar de ver só pra mim')}</div>`
  }
  function syncFull() {
    root.classList.toggle('film-full', full)
    const b = root.querySelector('[data-do="fullscreen"]')
    if (!b) return
    const text = full ? 'Sair da tela cheia' : 'Tela cheia'
    b.title = text
    b.setAttribute('aria-label', text)
    b.innerHTML = ic(full ? 'smaller' : 'full') + `<span>${text}</span>`
  }
  function setFull(on) {
    full = on
    syncFull()
    if (on) {
      // Se o navegador bloquear a expansão nativa, o palco ainda ocupa a janela.
      root.requestFullscreen?.().catch(() => {})
    } else if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {})
  }
  document.addEventListener('fullscreenchange', () => {
    if (full && document.fullscreenElement !== root) {
      full = false
      syncFull()
    }
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && full) setFull(false)
  })
  root.addEventListener('dblclick', (e) => {
    if (e.target.matches('.film')) setFull(!full)
  })
  const dismissPip = () => {
    pip = false
    const previous = detached
    detached = null
    previous?.close()
  }
  function stopWatch() {
    if (s.watch !== null) stopped.add(idKey())
    dismissPip()
    if (full) setFull(false)
    s.watch = null
    presenter = null
    if (s.stage === 'screen') s.stage = 'chat'
  }
  function stopStream() {
    if (s.share === null) return
    if (watching(s.share, me)) stopWatch()
    const t = threads[s.share]
    if (t.live === me) t.live = undefined
    for (const line of t.lines)
      if (line[0] === me && line[3] === 'screen') {
        line[1] = 'Encerrei minha transmissão.'
        line[3] = null
      }
    s.share = null
  }
  async function floatScreen() {
    if (full) setFull(false)
    s.stage = 'chat'
    pip = true
    position = null
    const id = idKey()
    if (!window.documentPictureInPicture) return
    const film = root.querySelector('.film')
    try {
      const popup = await documentPictureInPicture.requestWindow({ width: 418, height: 236 })
      if (!pip || id !== idKey()) {
        popup.close()
        return
      }
      const doc = popup.document
      doc.documentElement.lang = 'pt-BR'
      doc.title = title(presenter)
      // Reutiliza o quadro já carregado, inclusive quando o HTML abre por file://.
      const css = doc.createElement('style')
      css.textContent = `
        body{margin:0;background:#090a10;color:white;font:14px system-ui}
        canvas{display:block;width:100vw;height:100vh;object-fit:contain}
        .float-tools{position:absolute;inset:auto 0 0;display:flex;align-items:center;
          padding:18px 6px 6px 14px;background:linear-gradient(transparent,#090a11e6)}
        strong{margin-right:auto}
        button{display:grid;place-items:center;cursor:pointer;color:inherit;width:36px;height:36px;
          border:0;background:none;border-radius:50%}
        button:hover{background:#fff3}
      `
      doc.head.append(css)
      doc.body.innerHTML = mini(true)
      const frame = doc.querySelector('canvas')
      const render = () => {
        frame.width = film.naturalWidth
        frame.height = film.naturalHeight
        frame.getContext('2d').drawImage(film, 0, 0)
      }
      if (film.complete && film.naturalWidth) render()
      else film.addEventListener('load', render, { once: true })
      doc.addEventListener('click', (e) => {
        const op = e.target.closest('[data-do]')?.dataset.do
        if (!op) return
        if (op === 'restore') window.focus()
        run(op)
      })
      popup.addEventListener('pagehide', () => {
        if (detached === popup) {
          detached = null
          stopWatch()
          paint()
        }
      })
      detached = popup
      root.querySelector('.floating-film')?.remove()
    } catch {
      // Situações sem PiP nativo mantêm a miniatura arrastável dentro do app.
    }
  }
  function place(el, x, y) {
    el.classList.add('moved')
    const left = Math.max(0, Math.min(x, root.clientWidth - el.offsetWidth))
    const top = Math.max(0, Math.min(y, root.clientHeight - el.offsetHeight))
    position = { left, top }
    Object.assign(el.style, { left: left + 'px', top: top + 'px', bottom: 'auto', right: 'auto' })
  }
  function mount() {
    if (full && s.stage !== 'screen') setFull(false)
    if (detached && !detached.closed) {
      detached.document.querySelector('.stream-sound').outerHTML = audioControl()
      return
    }
    const el = root.querySelector('.floating-film')
    if (!el) return
    if (position) place(el, position.left, position.top)
    el.onpointerdown = (e) => {
      if (e.target.closest('button')) return
      el.setPointerCapture(e.pointerId)
      const dx = e.clientX - el.offsetLeft,
        dy = e.clientY - el.offsetTop
      el.onpointermove = (ev) => place(el, ev.clientX - dx, ev.clientY - dy)
      el.onlostpointercapture = () => {
        el.onpointermove = null
      }
    }
    el.ondblclick = (e) => {
      if (!e.target.closest('button')) run('restore')
    }
  }
  new ResizeObserver(() => {
    const el = root.querySelector('.floating-film')
    if (el && position) place(el, position.left, position.top)
  }).observe(root)
  function volume(input) {
    const state = level()
    state.muted = !input.valueAsNumber
    if (!state.muted) state.value = input.valueAsNumber
    const row = input.parentElement
    row.querySelector('output').value = input.value + '%'
    row.querySelector('.stream-sound').outerHTML = audioControl()
    const b = row.querySelector('.stream-sound')
    b.title = b.getAttribute('aria-label')
  }
  function handle(op, n) {
    switch (op) {
      case 'watch': {
        if (!available(s.here, n)) return true
        dismissPip()
        s.watch = s.here
        presenter = n
        s.stage = 'screen'
        stopped.delete(idKey())
        break
      }
      case 'restore':
        if (s.watch === null) return true
        dismissPip()
        go(s.watch)
        s.stage = 'screen'
        break
      case 'pip':
        floatScreen()
        break
      case 'fullscreen':
        setFull(!full)
        break
      case 'screenAudio':
        level().muted = !level().muted
        break
      case 'stopWatch':
        stopWatch()
        break
      case 'shareVoice':
      case 'share':
        if (s.share !== null) {
          s.dialog = 'confirmStopStream'
          break
        }
        if (op === 'shareVoice') go(s.call)
        selected = 0
        s.dialog = 'share'
        break
      case 'source':
        selected = n
        break
      case 'startShare':
        ownSource = selected
        s.share = s.here
        c().live ??= me
        post('Comecei a compartilhar minha tela.', 'screen')
        break
      case 'stopStream':
        s.dialog = 'confirmStopStream'
        break
      case 'endStream':
        stopStream()
        s.dialog = ''
        break
      default:
        return false
    }
    return true
  }
  return { card, sharePanel, viewer, anchor, floating, mount, volume, handle, stopStream, stopWatch }
}
