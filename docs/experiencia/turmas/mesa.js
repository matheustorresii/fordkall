;(() => {
  window.KallMesa = ({
    s,
    threads,
    c,
    me,
    games,
    remote,
    portrait,
    ic,
    btn,
    icon,
    act,
    clean,
    cover,
    pop,
    stack,
    go,
    post,
    paint,
    inVoice,
    musicButton,
  }) => {
    const cams = window.KallCameras({ s, c, me, remote, portrait, ic, btn, pop, inVoice })
    const range = (i) => (games[i][1] === games[i][2] ? games[i][1] : games[i][1] + '–' + games[i][2])
    const count = (i) => `${range(i)} pessoas`
    const available = () => c().ids.filter((p) => p !== me && !c().game.players.includes(p))
    const otherTable = () => s.table !== null && s.table !== s.here
    const gameIcon = (i) => cover(i, 64)
    const waiting = (g) => !g.phase || g.phase === 'waiting'
    const resumeText = (g) => (g.result ? 'Ver resultado' : waiting(g) ? 'Ver mesa' : 'Retomar')
    const action = (key, label, primary = false) => btn(key, label, primary ? 'primary' : 'soft')
    function card() {
      const g = c().game
      if (!g) return ''
      const [name, min, max] = games[g.index],
        n = g.players.length
      const open = waiting(g) && n < max
      const status = g.result
        ? 'Resultado disponível'
        : !waiting(g)
          ? 'Em andamento'
          : n >= min
            ? open
              ? 'Já dá pra jogar'
              : 'Mesa completa'
            : min - n === 1
              ? 'Falta 1 pessoa'
              : `Faltam ${min - n} pessoas`
      const part = g.players.includes(me)
      return `<article class="activity invitation">
 <div class="info">${gameIcon(g.index)}
 <div class="name"><h2>${name}</h2><small>${status} · ${n}/${max}</small></div></div>
 <div class="joiners">${stack(g.players.slice(0, 4), 30)}${open && available().length ? btn('inviteGame', ic('plus', 16), 'slot', 'Chamar para jogar') : ''}
 <div class="row">${part || g.result || s.table === s.here ? action('enter', resumeText(g), true) : action('spectate', 'Assistir', !open) + (open ? action('play', 'Jogar', true) : '')}</div></div></article>`
    }
    function catalog() {
      const g = c().game
      return pop(
        `<div class="catalog">
 ${g ? btn('enter', ic('game', 20) + `<span class="ell">${games[g.index][0]} · ${g.result ? 'resultado' : waiting(g) ? 'mesa aberta' : 'em andamento'}</span>` + ic('arrow', 18), 'current-game') : ''}
 <label class="game-filter">${ic('search')}<input type="search" data-game-search aria-label="Buscar por nome ou categoria" placeholder="Buscar por nome ou categoria"></label>
 <div class="covers">${games.map(([name, , , type], i) => btn('pick:' + i, cover(i, 100) + `<strong>${name}</strong><small>${count(i)}</small>`, 'choose-game', `${name} · ${count(i)} · ${type}`)).join('')}</div>
 <p role="status" hidden>Nenhum jogo encontrado.</p><small>Rodadas de demonstração com participantes simulados. A voz é opcional.</small></div>`,
        'Qual vai ser o jogo?',
      )
    }
    function modal() {
      const g = c().game
      switch (s.dialog) {
        case 'tableCams':
          return cams.modal()
        case 'games':
          return catalog()
        case 'challenge': {
          const [name, min, , , , desc] = games[s.pick]
          const small = c().ids.length < min
          const same = g?.index === s.pick
          return pop(
            `<div class="info">${gameIcon(s.pick)}<div class="name"><strong>${count(s.pick)}</strong><small>${c().name}</small></div></div><p>${desc}</p>` +
              (same
                ? `${action('enter', resumeText(g), true)}${!g.players.includes(me) && waiting(g) && g.players.length < games[g.index][2] ? action('play', 'Jogar') : ''}`
                : small
                  ? `<p>Esta conversa tem ${c().ids.length} pessoas. Dá para jogar em Só mais uma ou montar uma turma com pelo menos ${min}.</p>${action('goGroup', 'Jogar em Só mais uma', true)}${action('newGroup', 'Montar turma')}`
                  : g
                    ? `<p>Isso encerra a mesa de ${games[g.index][0]} para todos em ${c().name}. A call e a música continuam.</p>${action('createGame', 'Encerrar e trocar', true)}`
                    : action('createGame', 'Criar mesa', true)) +
              action('games', 'Escolher outro'),
            name,
          )
        }
        case 'endTable':
          return pop(
            `<p>A partida de ${games[g.index][0]} termina para toda a turma. A conversa, a call e a música continuam.</p>${action('endNow', 'Encerrar para todos', true)}${action('close', 'Cancelar')}`,
            'Encerrar a mesa?',
          )
        case 'leaveGame':
          return pop(
            `<p>A turma continua jogando com alguém no seu lugar. Para voltar sem perder sua vaga, escolha Conversa.</p>${action('leaveNow', 'Sair da partida', true)}${action('chat', 'Conversa')}`,
            'Abrir mão da sua vaga?',
          )
        case 'tableBusy':
          return pop(
            `<p>Você já está na mesa de ${threads[s.table].name}. Volte para lá e escolha Sair ou Encerrar antes de entrar em outra.</p>${action('resume', 'Retomar mesa', true)}`,
            'Uma mesa de cada vez',
          )
      }
    }
    let view
    function lobby() {
      const g = c().game
      const [name, min, max, , , desc] = games[g.index]
      const viewer = !g.players.includes(me),
        remaining = min - g.players.length
      const head = `<div class="game-head">${act('chat', 'back', 'Conversa', 'chat-back')}<div class="match-title">${cover(g.index, 39)}<span class="name"><strong>${name}</strong><small>${viewer ? 'Assistindo · ' : ''}${g.result ? 'Resultado' : waiting(g) ? 'Preparando a mesa' : 'Demonstração'} · ${c().name}</small></span></div><div class="game-tools">${window.KallTheme.button()}${cams.control()}${musicButton()}${icon('voiceQuiet', inVoice() ? 'mic' : 'phone', inVoice() ? 'Pessoas na call' : 'Entrar na call sem mic')}${g.result ? '' : icon('exitGame', 'logout', viewer ? 'Parar de assistir' : 'Sair da mesa')}${btn(g.result ? 'endNow' : 'endTable', 'Encerrar', 'end-btn')}</div></div>`
      let body
      view = null
      if (g.result || waiting(g)) {
        const res = g.result
        const seats = `<div class="crew">${g.players.map(cams.crew).join('')}${!res && g.players.length < max && available().length ? btn('inviteGame', `<i>${ic('addUser', 21)}</i>Chamar`, 'seat-add') : ''}</div>`
        const needsMe = remaining > 0 && viewer && available().length < remaining
        const choice = `<div class="pre-actions">${needsMe ? action('play', 'Ocupar a última vaga', true) : remaining > 0 ? act('fill', 'people', 'Completar com a turma', 'primary') : act('startGame', 'play', viewer ? 'Assistir à partida' : 'Iniciar partida', 'primary')}${viewer && !needsMe && (g.players.length < max || g.wasPlaying) ? action('play', 'Quero jogar') : !viewer && c().ids.length > min ? action('watchTable', 'Só assistir') : ''}${btn('games', 'Trocar de jogo', 'soft')}</div>`
        body = `<div class="prep ${res ? 'score' : ''}"><div class="prep-box">${cover(g.index, 128)}
 <div class="overline">${res ? (res.won && !viewer ? '✦ Vitória ✦' : 'Fim da rodada') : count(g.index) + ' · ' + (remaining > 0 ? `Falta${remaining === 1 ? '' : 'm'} ${remaining}` : 'Tudo pronto')}</div>
 <h1>${res ? clean(res.title) : name}</h1><p>${res ? clean(res.detail) : desc}</p>
 ${seats}
 ${res ? `<div class="pre-actions">${act('replay', 'game', 'Revanche', 'primary')}${action('games', 'Outro jogo')}${action('endNow', 'Finalizar mesa')}</div>` : choice}
 <small>${res ? 'O resultado fica na conversa.' : 'Participantes simulados · Você pode jogar sem entrar na call.'}</small>
 </div></div>`
      } else {
        const factory = [0, 4, 6].includes(g.index)
          ? window.KallClas
          : [1, 2, 3, 8].includes(g.index)
            ? window.KallFesta
            : window.KallBaralho
        const repaint = () => {
          if (c().game === g && s.stage === 'lobby') paint()
        }
        const finish = (result) => {
          if (g.phase !== 'playing' || g !== c().game) return
          g.result = result
          g.phase = 'finished'
          c().lines.push([me, games[g.index][0] + ' · ' + result.title + ' — ' + result.detail, 'agora'])
          repaint()
        }
        view = factory({
          g,
          me,
          remote,
          portrait: cams.avatar,
          seat: cams.seat,
          selfCam: cams.visible(me),
          ic,
          btn,
          clean,
          finish,
          repaint,
        })
        body = view.html
      }
      return `<section class="arena cams-${cams.mode()}">${head}<div class="arena-surface">${cams.audience(g)}<div class="arena-body">${body}</div></div></section>`
    }
    function mount(node) {
      if (node) view?.mount?.(node)
    }
    function reset(g, phase) {
      g.phase = phase
      g.result = null
      g.demo = {}
    }
    function end() {
      const t = c(),
        g = t.game
      if (!g) return
      t.lines.forEach((line) => {
        if (line[3] === 'game') line.length = 3
      })
      t.lines.push([me, `Mesa de ${games[g.index][0]} encerrada.`, 'agora'])
      delete t.game
      if (s.table === s.here) s.table = null
      s.stage = 'chat'
      s.dialog = ''
    }
    function enter() {
      if (otherTable()) {
        s.dialog = 'tableBusy'
        return
      }
      Object.assign(s, { table: s.here, stage: 'lobby', dialog: '', sidebar: false })
    }
    function create(i) {
      if (otherTable()) {
        s.dialog = 'tableBusy'
        return
      }
      if (c().game) end()
      c().game = { index: i, players: [me], phase: 'waiting' }
      post(`Bora jogar ${games[i][0]}?`, 'game')
      enter()
    }
    function fill() {
      const g = c().game
      g.players.push(...available().slice(0, Math.max(0, games[g.index][1] - g.players.length)))
    }
    function run(op, n) {
      if (cams.run(op, n)) return true
      const g = c().game
      switch (op) {
        case 'pick':
          s.pick = n
          s.dialog = 'challenge'
          break
        case 'goGroup':
          go(0)
          s.dialog = 'challenge'
          break
        case 'createGame':
          create(s.pick)
          break
        case 'spectate':
        case 'enter':
        case 'play':
          if (otherTable()) {
            s.dialog = 'tableBusy'
            break
          }
          if (op === 'play' && waiting(g) && !g.players.includes(me)) {
            if (g.wasPlaying && g.players.length === games[g.index][2]) g.players.pop()
            if (g.players.length < games[g.index][2]) g.players.push(me)
            g.wasPlaying = false
          }
          enter()
          break
        case 'resume':
          go(s.table)
          enter()
          break
        case 'fill':
          fill()
          break
        case 'watchTable':
          g.wasPlaying = true
          g.players = g.players.filter((id) => id !== me)
          fill()
          break
        case 'startGame':
        case 'replay':
          if (g.players.length >= games[g.index][1]) {
            reset(g, 'playing')
            enter()
          }
          break
        case 'endNow':
          end()
          break
        case 'exitGame':
          if (g.phase === 'playing' && g.players.includes(me)) {
            s.dialog = 'leaveGame'
            break
          }
        // Antes do início, sair também libera a vaga.
        case 'leaveNow': {
          if (!g.result && g.players.includes(me)) {
            const at = g.players.indexOf(me)
            if (waiting(g)) g.players.splice(at, 1)
            else g.players[at] = available()[0] ?? 10
          }
          if (!g.players.length) end()
          Object.assign(s, { stage: 'chat', dialog: '', table: null })
          break
        }
        case 'sendInvite':
          if (!s.forGame) return false
          g.players.push(
            ...s.toInvite
              .filter((id) => !g.players.includes(id))
              .slice(0, games[g.index][2] - g.players.length),
          )
          s.dialog = ''
          if (!otherTable()) enter()
          break
        default:
          return false
      }
      return true
    }
    function preview(i) {
      if (c().game?.index !== i) create(i)
      else run('play')
      if (otherTable()) return
      fill()
      run('startGame')
    }
    return { card, modal, lobby, mount, run, preview }
  }
})()
