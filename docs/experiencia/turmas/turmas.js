// Estudo de interface. Nenhuma operação de rede ou captura de mídia.
;(() => {
  const root = document.getElementById('kall-turmas')
  const standalone = true
  const $ = (selector) => root.querySelector(selector)
  const clean = (value) =>
    String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const paths = {
    headphones:
      'M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h2v9H5a2 2 0 0 1-2-2zM21 14a2 2 0 0 0-2-2h-2v9h2a2 2 0 0 0 2-2z',
    deaf: 'M3 14v-2q0-2 1-4m3-4a9 9 0 0 1 14 8v4m-18-2a2 2 0 0 1 2-2h2v9H5a2 2 0 0 1-2-2zM17 14v-2h2a2 2 0 0 1 2 2M2 2l20 20',
    chat: 'M21 15a4 4 0 0 1-4 4H8l-5 3v-6a4 4 0 0 1-1-2.7V7a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4v8ZM7 9h9M7 13h5',
    people:
      'M3 21v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M13.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 3.5a4 4 0 0 1 0 7.1M18 14.2a5 5 0 0 1 4 5V21',
    link: 'M10 13a5 5 0 0 0 7 .2l3-3a5 5 0 0 0-7-7L11.3 5M14 11a5 5 0 0 0-7-.2l-3 3a5 5 0 0 0 7 7l1.7-1.8',
    plus: 'M12 4v16M4 12h16',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    next: 'm9 6 6 6-6 6',
    back: 'm14 6-6 6 6 6',
    down: 'm6 9 6 6 6-6',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
    wave: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    star: 'm12 2 3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4L7 14.4l-5-5 7-1z',
    history: 'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
    lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
    setting:
      'M9.6 2h4.8l.7 2.5 2 .9 2.3-1.1 2.3 4-1.9 1.9v3.6l1.9 1.9-2.3 4-2.3-1.1-2 .9-.7 2.5H9.6l-.7-2.5-2-.9-2.3 1.1-2.3-4 1.9-1.9v-3.6L2.3 8.3l2.3-4 2.3 1.1 2-.9zM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
    phone: 'm7 3 3 5-2 2a15 15 0 0 0 6 6l2-2 5 3c-1 4-3 5-6 4A22 22 0 0 1 3 9C2 6 3 4 7 3Z',
    leave: 'M2 14q10-10 20 0l-2 4-5-2v-3H9v3l-5 2z',
    mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4',
    mute: 'M9 5a3 3 0 0 1 6 0v6M9 9v2a3 3 0 0 0 4.5 2.6M5 10v1a7 7 0 0 0 12 5M19 13v-3m-7 8v4M2 2l20 20',
    cam: 'M3 6h13v12H3zM16 10l6-4v12l-6-4',
    offcam: 'M8 6h8v7m-2 5H3V6h1M16 10l6-4v12l-3-2M2 2l20 20',
    music:
      'M9 17V5l12-3v13M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M21 15a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    game: 'M8 5h8q4 0 5 6l1 6c.4 4-3 4-5 1l-1.5-2h-7L7 18c-2 3-5.4 3-5-1l1-6q1-6 5-6ZM6 11h4M8 9v4m7-1h.1M18 10h.1',
    screen: 'M9 17H3V4h18v13h-6m-3-7v12m-4-8 4-4 4 4',
    x: 'M5 5l14 14M5 19 19 5',
    check: 'm4 12 5 5L20 6',
    send: 'm3 3 18 9-18 9 3-9Zm3 9h15',
    hash: 'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
    pause: 'M8 5v14M16 5v14',
    play: 'M6 4v16l14-8z',
    skip: 'M5 5v14l11-7zM19 5v14',
    spade: 'M12 2 4 10c-5 6 3 11 7 6l-2 6h6l-2-6c4 5 12 0 7-6Z',
    diamond: 'M12 2 4 12l8 10 8-10z',
    fruit: 'M18 8C25 16 13 26 6 19S8 1 18 8ZM8 11c-2 3-1 5 1 6m7-10q0-6 6-5-1 5-6 5Z',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6',
    logout: 'M10 4H3v16h7M8 12h14m-5-5 5 5-5 5',
    draw: 'M3 21l2-6L17 3l4 4L9 19zm12-16 4 4M3 21h18',
    cards: 'M9 4h12v16H9zM6 6l-5 2 5 13m9-12-2 3 2 3 2-3z',
  }
  const ic = (name, size = 18) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
  const btn = (action, content, style = '', label = '', extra = '') =>
    `<button type="button" class="cursor-interaction ${style}" data-do="${action}" ${label ? `aria-label="${clean(label)}" data-tooltip="${clean(label)}"` : ''} ${extra}>${content}</button>`
  const icon = (action, glyph, label, style = '') => btn(action, ic(glyph, 19), 'icon ' + style, label)

  const games = [
    ['ODIN', 2, 6, 'Cartas', 'cards', 'Combine cartas e esvazie a mão.'],
    ['Gartic Kiwi', 2, 12, 'Desenho', 'draw', 'Desenhe e adivinhe em equipe.'],
    ['Impostor', 3, 12, 'Palavras', 'people', 'Descubra quem está disfarçando.'],
    ['Codenames', 4, 12, 'Palavras', 'hash', 'Conecte as pistas da sua equipe.'],
    ['Coup', 2, 6, 'Cartas', 'star', 'Defenda sua influência com blefes.'],
    ['Poker', 2, 6, 'Cartas', 'spade', 'Texas Hold’em com fichas fictícias.'],
    ['Exploding Kiwi', 2, 5, 'Cartas', 'fruit', 'Sobreviva até a última compra.'],
    ['Truco Mineiro', 4, 4, 'Cartas', 'diamond', 'Duas duplas disputam cada mão.'],
    ['ITO', 2, 8, 'Cooperativo', 'chat', 'Ordene as pistas em grupo.'],
    ['The Mind', 2, 4, 'Cooperativo', 'wave', 'Encontre o ritmo da equipe.'],
  ]

  Object.assign(paths, {
    addUser: 'M16 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 7v6m-3-3h6',
    more: 'M4 12a.8.8 0 1 0 1.6 0 .8.8 0 0 0-1.6 0m7.2 0a.8.8 0 1 0 1.6 0 .8.8 0 0 0-1.6 0m7.2 0a.8.8 0 1 0 1.6 0 .8.8 0 0 0-1.6 0',
    pip: 'M20 9V4H3v15h6M12 12h10v8H12zM6 7l3 3M9 7v3H6',
    smaller: 'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4',
    eyeOff: 'M2 2l20 20M8 5Q16 2 23 12l-3 4M5 7l-4 5q6 10 16 6M9 9q-2 7 6 6',
    full: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
    smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M9 9h.1m5.9 0h.1',
    view: 'M1 12C7 1 17 1 23 12 17 23 7 23 1 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    pin: 'M15 3l6 6-3 1-4 5-1 5-9-9 5-1 5-4zM9 15l-6 6',
    cut: 'M7 12h10',
    tablet: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 17h2',
    send: 'M12 20V4m-7 7 7-7 7 7',
    photo:
      'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l6-6 5 5 3-3 4 4M16 7h.1',
    vol: 'M12 4 6 9H3v6h3l6 5zM16 8q4 4 0 8m3-11q7 7 0 14',
  })
  const names = ['Kaori', 'Filipe', 'Davi', 'Bia', 'Nando', 'Caio', 'Lia', 'Torres']
  const me = 7
  const stack = (ids, size = 30) =>
    `<span class="faces">${ids.map((i) => portrait(i, size)).join('')}</span>`
  const wave = '<span class="sinal" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
  const brand = '<img class="wordmark" src="fordkall.svg" width="184" alt="Ford Kall">'
  const members = [0, 1, 2, 3, 4, 5, me]
  const groups = [
    {
      name: 'Só mais uma',
      pic: 8,
      art: 1,
      ids: members,
      voice: [0, 1, 2],
      lines: [
        [2, 'hoje eu quero revanche 😤', '20:32'],
        [1, 'kkkkk já separei as duplas', '20:33'],
        [0, 'Falta um pro truco. Quem fecha? 👀', '20:34', 'game'],
      ],
      game: { index: 7, players: [0, 1, 2] },
    },
    {
      name: 'Cineclube',
      pic: 9,
      art: 3,
      ids: [3, 4, 6, me],
      voice: [3, 4],
      live: 3,
      unread: 2,
      lines: [
        [3, 'Achei aquele curta!', '20:05'],
        [4, 'Coloca lá, já entrei', '20:06'],
        [3, 'Tá na tela 🍿', '20:07', 'screen'],
      ],
    },
    {
      name: 'Rádio da firma',
      pic: 11,
      art: 2,
      ids: [5, 2, 6, me],
      voice: [],
      lines: [
        [5, 'Pra terminar o dia de boa', '19:58', 'track'],
        [6, 'A próxima é minha 🎧', '20:00'],
      ],
    },
    {
      name: 'Geral',
      pic: 14,
      ids: [0, 1, 2, 3, 4, 5, 6, 7],
      voice: [],
      public: true,
      lines: [
        [0, 'Alguém por aí pra jogar?', '19:40'],
        [3, 'Mais tarde eu apareço!', '19:44'],
      ],
    },
  ]
  const directs = names.slice(0, me).map((name, i) => ({
    name,
    pic: i,
    ids: [i, me],
    dm: true,
    voice: [],
    unread: i === 4 ? 1 : 0,
    lines: [
      [
        i,
        [
          'Bora pra call?',
          'Qual jogo hoje?',
          'Bora fechar uma dupla?',
          'Hoje tem filme no Cineclube',
          'Me chama quando estiver livre!',
          'Separei umas faixas pra hoje',
          'Oi!',
        ][i],
        '19:52',
      ],
    ],
  }))
  const threads = [...groups, ...directs]
  const s = {
    here: 0,
    call: null,
    mic: false,
    video: false,
    muted: false,
    table: null,
    stage: 'chat',
    watch: null,
    listen: null,
    folded: false,
    dialog: '',
    sidebar: false,
    focus: 0,
    share: null,
    selected: [],
    toInvite: [],
    device: 'Padrão do sistema',
    quiet: false,
    levels: {},
    compact: false,
    pick: 0,
  }
  const c = () => threads[s.here]
  const inVoice = () => s.call === s.here
  const remote = (i) => (i === me ? 'Você' : i === 10 ? 'Kiwi' : names[i])
  const label = (ids) =>
    ids
      .map(remote)
      .join(', ')
      .replace(/, ([^,]*)$/, ' e $1')
  const narrow = () => root.clientWidth < 720
  const pop = (body, heading = '') =>
    `<dialog aria-label="${clean(heading || 'Ford Kall')}"><div class="sheet">${icon('close', 'x', 'Fechar', 'close')}${heading ? `<h2>${heading}</h2>` : ''}${body}</div></dialog>`
  const act = (key, glyph, name, cls = '') => btn(key, ic(glyph, 18) + `<span>${name}</span>`, cls, name)
  const animals = window.KallBichos({ me, names, pop, btn, ic, act, s })
  const { portrait } = animals
  const covers = window.KallCapas({ s, c, pop, btn, ic })
  groups.forEach(covers.load)
  const theme = window.KallTheme
  const badge = (n) => (n ? `<span class="unread">${n}</span>` : '')
  const initials = (t, i) => {
    if (s.call === i) return wave
    if (t.live !== undefined) return `<span class="red">${ic('screen')}</span>`
    if (t.unread) return badge(t.unread)
    if (t.voice.length) return wave
    if (i === 2 || t.lines.some((l) => l[3] === 'track')) return ic('music', 16)
    return ''
  }
  const link = (t) => {
    const i = threads.indexOf(t)
    return btn(
      'thread:' + i,
      portrait(t.pic, t.dm ? 34 : 36, t.dm && t.pic < 5) +
        `<span class="ell">${t.name}</span>` +
        initials(t, i),
      'channel',
      '',
      'aria-current="' + (s.here === i ? 'page' : 'false') + '"',
    )
  }
  function sidebar() {
    return `<nav aria-label="Turmas e mensagens">
      <div class="brandline">${brand}${icon('compose', 'edit', 'Nova conversa')}</div>
      ${btn('find', ic('search', 18) + 'Buscar no Ford Kall', 'find')}
      <div class="threads">
      <div class="subhead">Turmas ${icon('newGroup', 'plus', 'Criar turma')}</div>
      ${groups.map(link).join('')}
      <div class="subhead">Mensagens ${icon('compose', 'plus', 'Nova mensagem')}</div>
      ${directs.map(link).join('')}</div>
      ${act('explore', 'globe', 'Calls públicas', 'discover')}
      <div class="foot">${portrait(me, 38, true)}<div class="name"><strong>Torres</strong><small>${s.quiet ? 'Não perturbe' : 'Online'}</small></div>
        ${theme.button()}${icon('prefs', 'setting', 'Preferências')}</div>
    </nav>`
  }
  function heading() {
    const t = c()
    return `<header>
      ${icon('back', 'back', 'Todas as conversas', 'back')}
      ${btn(t.dm ? 'details' : 'members', portrait(t.pic, 40) + `<span class="name"><strong>${t.name}</strong><small>${t.dm ? 'Conversa privada' : (t.public ? 'Comunidade · ' : ic('lock', 12)) + t.ids.length + ' pessoas'}</small></span>`, 'title')}
      <div class="headbuttons">${t.dm ? act('voice', 'phone', inVoice() ? 'Na call' : 'Ligar', 'soft') : act('invite', 'addUser', 'Chamar', 'soft')}
      ${icon('find', 'search', 'Buscar mensagens', 'lookup')}${theme.button()}${icon('details', 'more', 'Opções da conversa')}</div>
    </header>`
  }
  function hero() {
    const t = c()
    if (inVoice())
      return `<section class="gallery">${liveGroup()
        .map((p) =>
          btn(
            p === me ? 'video' : 'vol:' + p,
            portrait(p, 49) +
              '<span>' +
              remote(p) +
              '</span>' +
              ic(
                p === me
                  ? s.video
                    ? 'cam'
                    : s.mic
                      ? 'mic'
                      : 'mute'
                  : p === t.voice[0]
                    ? 'wave'
                    : 'mic',
                16,
              ),
            'speaker p' + p,
            p === me ? (s.video ? 'Desligar câmera' : 'Ligar câmera') : 'Volume de ' + names[p],
          ),
        )
        .join('')}
      ${!t.dm && t.ids.some((i) => i !== me && !t.voice.includes(i)) ? act('invite', 'addUser', 'Chamar', 'speaker moreperson') : ''}</section>`
    const starting = !t.voice.length
    if (t.dm || (starting && !t.art)) return ''
    const callName = starting ? 'Bora falar?' : t.voice.length + ' na call'
    if (t.public)
      return act('voiceQuiet', 'headphones', 'Entrar sem mic · ' + t.voice.length + ' na call', 'soft')
    if (s.folded) return btn('expand', wave + callName + ic('down', 16), 'folded')
    return `<section class="hero cover-${t.art ?? 0}">
      <div class="headline">${wave}<h1>${callName}</h1>${icon('cover', 'photo', 'Trocar capa da call', 'change-art')}</div>
      ${starting ? '' : `<div class="activeList">${stack(t.voice, 26)}<span>${label(t.voice)}</span></div>`}
      <div class="entry">${act('voice', 'headphones', starting ? 'Iniciar call' : narrow() ? (s.pre ? 'Entrar com mic' : 'Entrar sem mic') : 'Entrar na call', 'primary')}${btn('premic', ic(s.pre ? 'mic' : 'mute', 18) + `<span>Mic ${s.pre ? 'ligado' : 'desligado'}</span>`, 'preamb', s.pre ? 'Desligar microfone antes de entrar' : 'Ligar microfone ao entrar', 'aria-pressed="' + !!s.pre + '"')}</div>
      ${icon('fold', 'cut', 'Recolher chamada', 'shrink')}</section>`
  }
  const liveGroup = () => [...c().voice, me]
  function callStrip() {
    const t = threads[s.call]
    if (!t) return ''
    return `<section class="transport">
      ${btn('returnVoice', wave + `<span class="name"><strong>${t.name}</strong><small>${s.mic ? 'Mic ligado' : 'Mic desligado'}</small></span>`, 'route', 'Ir para a call em ' + t.name)}
      ${btn('voiceList', stack([...t.voice, me], 30), 'listeners', 'Quem está na call')}
      <div class="device">
        ${icon('mic', s.mic ? 'mic' : 'mute', s.mic ? 'Desligar microfone' : 'Ligar microfone', s.mic ? 'activated' : '')}
        ${icon('mute', s.muted ? 'deaf' : 'headphones', s.muted ? 'Voltar a ouvir' : 'Silenciar a call', s.muted ? 'activated' : '')}
        ${icon('video', s.video ? 'cam' : 'offcam', s.video ? 'Desligar câmera' : 'Ligar câmera', s.video ? 'activated' : '')}
        ${icon('shareVoice', 'screen', s.share !== null ? 'Parar transmissão' : 'Compartilhar tela', 'wide ' + (s.share !== null ? 'activated' : ''))}
        ${icon('voiceList', 'more', 'Participantes e opções', 'narrow')}
        ${icon('leave', 'leave', 'Sair da call', 'end')}</div>
    </section>`
  }
  const cover = (i, px) =>
    `<span class="box-art" aria-hidden="true" style="--art:${px}px;background-position:${((i % 4) * 100) / 3}% ${Math.floor(i / 4) * 50}%"></span>`
  const common = { s, threads, c, me, btn, icon, act, ic, clean, pop, cover }
  const player = window.KallPlayer({ ...common, root })
  const mesa = window.KallMesa({
    ...common,
    games,
    remote,
    portrait,
    stack,
    go,
    post,
    paint,
    inVoice,
    musicButton: player.button,
  })
  const screen = window.KallTela({ ...common, root, names, inVoice, go, post, paint, run })
  const card = { game: mesa.card, track: player.song, screen: screen.card }
  function messages() {
    return `<div class="posts" role="log" aria-label="Conversa">
      <div class="today"><span>Hoje</span></div>
      ${c()
        .lines.map(
          ([id, txt, time, kind], i) => `<article class="message">${portrait(id, 40)}
        <div class="bodytext"><strong>${remote(id)}</strong><time>${time}</time><p>${clean(txt)}</p>
        ${kind ? card[kind](id) : ''}
        ${c().likes?.[i] ? btn('react:' + i, '❤️ ' + c().likes[i], 'heart', 'Remover coração') : ''}</div>
        ${icon('react:' + i, 'smile', 'Reagir com coração', 'reaction')}</article>`,
        )
        .join('')}
      ${c().lines.length ? '' : `<div class="intro">${portrait(c().pic, 73)}<h2>${c().name}</h2><p>Que tal começar com um jogo?</p>${act('games', 'game', 'Escolher jogo', 'primary')}</div>`}
    </div>`
  }
  function compose() {
    return `<div class="compose">
      <div class="shortcuts">
        ${!c().voice.length && !c().art && !c().dm && !inVoice() ? act('voice', 'phone', 'Iniciar call', 'mini-action') : ''}
        ${act('games', 'game', 'Jogos', 'mini-action')}
        ${act('music', 'music', 'Música', 'mini-action')}
        ${act('share', 'screen', s.share !== null ? 'Parar tela' : 'Tela', 'mini-action')}
      </div>
      <form class="write" data-form="message">${icon('tools', 'plus', 'Mais ações')}
      <input maxlength="2000" aria-label="Mensagem" placeholder="Mensagem para ${c().name}" autocomplete="off" value="${clean(c().draft || '')}">
      ${icon('emoji', 'smile', 'Inserir emoji')}<button aria-label="Enviar" class="cursor-interaction submit">${ic('send', 19)}</button></form>
    </div>`
  }
  function persistent() {
    return `<div class="ongoing">
      ${s.table !== null ? act('resume', 'game', 'Retomar ' + games[threads[s.table].game.index][0], 'anchor') : ''}
      ${player.anchor()}
      ${screen.anchor()}
    </div>`
  }
  function main() {
    return `<main>
      ${s.stage === 'lobby' ? '' : heading()}
      ${s.share !== null ? btn('stopStream', ic('screen', 15) + '<span class="ell">Transmitindo para ' + threads[s.share].name + '</span> <b>Encerrar</b>', 'stopstream') : ''}
      ${
        s.stage === 'lobby'
          ? mesa.lobby()
          : s.stage === 'screen'
            ? screen.viewer()
            : `<div class="scroll"><section class="chat">
      ${hero()}${messages()}</section></div>${persistent()}${compose()}`
      }
      </main>`
  }

  const checkbox = (id, group, key) =>
    btn(
      key + ':' + id,
      portrait(id) + `<span>${names[id]}</span><b>${group.includes(id) ? ic('check', 15) : ''}</b>`,
      'choice',
      '',
      'aria-pressed="' +
        group.includes(id) +
        '"' +
        (key === 'toggle' &&
        s.forGame &&
        !group.includes(id) &&
        group.length + c().game.players.length >= games[c().game.index][2]
          ? ' disabled'
          : ''),
    )
  const personLine = (
    id,
  ) => `<div class="person">${portrait(id, 38, id < 5)}<span class="name"><strong>${remote(id)}</strong><small>${c().voice.includes(id) ? 'Na call' : id < 5 || id === me ? 'Online' : 'Offline'}</small></span>
    ${id !== me ? icon('dm:' + id, 'chat', 'Mensagem para ' + names[id]) : ''}</div>`
  const groupTitle = () =>
    `<div class="info">${portrait(c().pic, 50)}<div class="name"><h3>${c().name}</h3><small>${c().dm ? 'Privada' : c().public ? 'Aberta à comunidade' : 'Só para membros da turma'}</small></div></div>`
  function modal() {
    const t = c()
    switch (s.dialog) {
      case 'newGroup':
        return pop(
          `<form class="groupcreate" data-form="create">
          <label>Nome da turma<input name="name" maxlength="32" autocomplete="off" placeholder="Ex. A turma de sexta" value="${clean(s.title || '')}" required></label>
          <strong>Capa da call</strong>${covers.choices()}
          <p>Escolha quem entra na conversa privada.</p>
          <div class="options">${directs.map((v) => checkbox(v.pic, s.selected, 'select')).join('')}</div>
          <button class="primary cursor-interaction" ${!s.selected.length ? 'disabled' : ''}>Criar com ${s.selected.length + 1} pessoas</button></form>`,
          'Nova turma',
        )
      case 'members':
        return pop(
          `${groupTitle()}<div class="options">${t.ids.map(personLine).join('')}</div>${act('invite', 'addUser', 'Chamar a turma', 'primary')}`,
          'Participantes',
        )
      case 'cover':
        return covers.panel()
      case 'avatar':
        return animals.panel()
      case 'details':
        return pop(
          `${groupTitle()}${t.dm ? act('voice', 'phone', 'Ligação privada', 'soft') : act('members', 'people', 'Ver participantes', 'soft')}
          ${t.art !== undefined ? act('cover', 'photo', 'Capa da call', 'soft') : ''}
          ${act('threadMute', 'bell', t.quiet ? 'Reativar avisos' : 'Silenciar avisos', 'soft')}
          ${act('find', 'search', 'Buscar mensagens', 'soft')}
          ${act('explore', 'globe', 'Calls públicas e códigos', 'soft')}`,
          'Conversa',
        )
      case 'invite': {
        const eligible = t.ids.filter(
          (id) => id !== me && !(s.forGame ? t.game?.players.includes(id) : t.voice.includes(id)),
        )
        return pop(
          `${groupTitle()}<p>${s.forGame ? 'Escolha quem entra em ' + games[t.game.index][0] + '. Vagas livres · ' + (games[t.game.index][2] - t.game.players.length - s.toInvite.length) : 'Quem deve receber um aviso para entrar na call?'}</p>
        <div class="options">${eligible.map((i) => checkbox(i, s.toInvite, 'toggle')).join('') || '<p>Todo mundo já está aqui.</p>'}</div>
        ${btn('sendInvite', s.toInvite.length ? 'Chamar ' + label(s.toInvite) : 'Selecione alguém', 'primary', '', s.toInvite.length ? '' : 'disabled')}`,
          s.forGame ? 'Completar a mesa' : 'Convidar para a call',
        )
      }
      case 'invited':
        return pop(
          `<p>${s.forGame ? 'Convite para jogar' : 'Convite para a call'} em ${t.name}</p>${s.toInvite.map((i) => `<div class="person">${portrait(i)}<strong>${names[i]}</strong><small>${i === 4 ? 'Ocupado' : i >= 5 ? 'Offline · pendente' : 'Aguardando resposta'}</small></div>`).join('')}
         ${btn('close', 'Voltar', 'primary')}`,
          'Convites enviados',
        )
      case 'find':
      case 'compose': {
        const links = s.dialog === 'compose' ? directs : threads
        return pop(
          `<input aria-label="Pesquisar" type="search" placeholder="Buscar por nome${s.dialog === 'find' ? ' ou mensagem' : ''}">
         ${s.dialog === 'compose' ? act('newGroup', 'people', 'Criar uma turma', 'soft') : ''}
         <div class="options">${links.map((t) => `<div data-index="${threads.indexOf(t)}">${link(t)}</div>`).join('')}</div><p hidden role="status">Nenhum resultado.</p>`,
          s.dialog === 'find' ? 'Buscar' : 'Nova conversa',
        )
      }
      case 'prefs':
        return pop(
          `${animals.profile()}${theme.select()}<label>Microfone<select data-device>${['Padrão do sistema', 'Headset USB', 'Microfone integrado'].map((v) => `<option ${s.device === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        ${act('quiet', 'bell', s.quiet ? 'Voltar a receber chamadas' : 'Não perturbe', 'soft')}
        ${standalone ? act('compact', 'tablet', s.compact ? 'Ver em largura total' : 'Simular celular', 'soft') : ''}
        <p>Protótipo local · dados fictícios. A rádio toca faixas de exemplo. Câmera e microfone são simulados.</p>
        ${btn('close', 'Pronto', 'primary')}`,
          'Preferências',
        )
      case 'explore':
        return pop(
          `<p>Abertas a toda a comunidade</p>${[3, 4].map((id) => btn('public:' + id, portrait(id, 44) + `<span class="name"><strong>Call de ${names[id]}</strong><small>${id === 3 ? 2 : 1} em voz · Pública</small></span>` + ic('next'), 'option')).join('')}
        <form data-form="code"><label>Entrar com link ou código<input name="code" placeholder="KAL-2026-ABC" autocomplete="off"></label>
        <small role="alert"></small><button class="primary cursor-interaction">Conferir destino</button></form>
        ${btn('example', 'Usar código de exemplo', 'textbutton')}`,
          'Calls públicas',
        )
      case 'public':
        return pop(
          `${portrait(s.pick, 58)}<p>Qualquer membro do Ford Kall pode entrar nesta call. Seu microfone começa desligado.</p>
         ${act('joinPublic', 'headphones', 'Entrar na call', 'primary')}`,
          'Call de ' + names[s.pick],
        )
      case 'games':
      case 'challenge':
      case 'tableBusy':
      case 'leaveGame':
      case 'tableCams':
      case 'endTable':
        return mesa.modal()
      case 'music':
      case 'clearMusic':
        return player.modal()
      case 'share':
        return screen.sharePanel(groupTitle())
      case 'confirmStopStream':
        return pop(
          `<p>Você vai parar de compartilhar a sua tela com ${threads[s.share].name}. A call e as outras transmissões continuam.</p>
        ${btn('endStream', 'Encerrar minha transmissão', 'primary')}${btn('close', 'Cancelar', 'soft')}`,
          'Encerrar para todos?',
        )
      case 'voiceList': {
        const target = threads[s.call]
        return pop(
          `<p>${target.name} · ${s.mic ? 'Microfone ligado' : 'Microfone desligado'}</p>
        <div class="options">${[...target.voice, me].map((i) => `<div class="person">${portrait(i, 38)}<strong>${remote(i)}</strong>${i !== me ? icon('vol:' + i, 'vol', 'Volume de ' + names[i]) : icon('prefs', 'setting', 'Preferências')}</div>`).join('')}</div>
        ${act('shareVoice', 'screen', s.share !== null ? 'Parar transmissão' : 'Transmitir tela', 'soft')}
        ${act('returnVoice', 'chat', 'Voltar à conversa', 'primary')}`,
          'Na call agora',
        )
      }
      case 'vol':
        return pop(
          `<label>Volume só para mim · <output>${s.levels[s.focus] ?? 100}%</output><input type="range" min="0" max="600" data-range="level" value="${s.levels[s.focus] ?? 100}"></label>${btn('voiceList', 'Voltar', 'soft')}`,
          names[s.focus],
        )
      case 'busy':
        return pop(
          `<p>Você está em ${threads[s.call].name}. Ao trocar, você sai da voz anterior e entra em ${t.name} com o microfone desligado.</p>
        ${btn('switch', 'Trocar de call', 'primary')}${btn('close', 'Ficar onde estou', 'soft')}`,
          'Trocar de call?',
        )
      case 'dmCall':
        return pop(
          `${portrait(t.pic, 62)}<p>Esta ligação é só entre você e ${t.name}. ${s.call !== null ? 'Se continuar, você sairá da voz em ' + threads[s.call].name + '.' : ''}</p>
        ${act('switch', 'phone', 'Ligar com mic desligado', 'primary')}`,
          'Ligação privada',
        )
      case 'emoji':
        return pop(
          `<div class="emoji">${['👍', '❤️', '😂', '🔥', '🫶', '👀', '👏', '🎉'].map((item, i) => btn('addEmoji:' + i, item)).join('')}</div>`,
          'Escolha um emoji',
        )
      case 'tools':
        return pop(
          `${act('games', 'game', 'Combinar um jogo', 'soft')}${act('music', 'music', 'Adicionar uma música', 'soft')}${act('share', 'screen', s.share !== null ? 'Encerrar minha transmissão' : 'Compartilhar a tela', 'soft')}${act('explore', 'link', 'Entrar por código', 'soft')}`,
          'Fazer algo juntos',
        )
      case 'songLink':
        return pop(
          `<p>Este protótipo toca três faixas de exemplo. Você pode compartilhar o link na conversa ou abrir a rádio e manter seu rascunho.</p>${btn('sendText', 'Enviar link', 'primary')}${btn('music', 'Abrir a rádio', 'soft')}`,
          'Ouvir juntos?',
        )
    }
    return ''
  }

  paths.edit = 'M12 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-7M9 15l1-4 9-9 3 3-9 9Z'
  const emojis = ['👍', '❤️', '😂', '🔥', '🫶', '👀', '👏', '🎉']
  function go(i) {
    Object.assign(s, { here: i, sidebar: false, stage: 'chat', dialog: '', folded: false, pre: false })
    threads[i].unread = 0
  }
  function speak() {
    if (s.call !== null) stopVoice()
    Object.assign(s, { call: s.here, mic: !!s.pre, pre: false, video: false, muted: false, dialog: '' })
    if (c().dm) c().voice = [c().pic]
  }
  function stopVoice() {
    if (s.share !== null && s.share === s.call) screen.stopStream()
    if (threads[s.call]?.dm) threads[s.call].voice = []
    Object.assign(s, { call: null, mic: false, muted: false, video: false, dialog: '' })
  }
  function handleInvite(game = false) {
    s.forGame = !!game && !!c().game
    s.toInvite = []
    s.dialog = 'invite'
  }
  function post(txt, kind) {
    c().lines.push([me, txt, 'agora', kind])
    s.stage = 'chat'
    s.dialog = ''
  }
  function publicTarget(id) {
    let i = threads.findIndex((t) => t.host === id)
    if (i < 0) {
      const v = id === 3 ? [3, 6] : [4]
      const obj = {
        name: 'Call de ' + names[id],
        pic: 15,
        host: id,
        voice: v,
        ids: [...v, me],
        lines: [],
        public: true,
      }
      groups.push(obj)
      i = threads.push(obj) - 1
    }
    go(i)
    if (s.call !== null && !inVoice()) s.dialog = 'busy'
    else if (!inVoice()) speak()
  }
  function run(key) {
    const [op, suffix] = key.split(':')
    const n = Number(suffix),
      t = c()
    const prev = s.here
    const oldStage = s.stage
    let bottom = op === 'startShare'
    if (
      !screen.handle(op, n) &&
      !animals.run(op, n) &&
      !covers.run(op, n) &&
      !mesa.run(op, n) &&
      !player.run(op, n)
    )
      switch (op) {
        case 'thread':
          go(n)
          break
        case 'back':
          s.sidebar = true
          break
        case 'dm':
          go(threads.indexOf(directs[n]))
          break
        case 'newGroup':
          s.dialog = op
          s.selected = t.dm ? [t.pic] : []
          s.title = ''
          break
        case 'select':
        case 'toggle': {
          const a = op === 'select' ? s.selected : s.toInvite
          if (a.includes(n)) a.splice(a.indexOf(n), 1)
          else if (
            op === 'select' ||
            !s.forGame ||
            a.length + t.game.players.length < games[t.game.index][2]
          )
            a.push(n)
          break
        }
        case 'invite':
          handleInvite()
          break
        case 'inviteGame':
          handleInvite(true)
          break
        case 'sendInvite':
          s.dialog = 'invited'
          break
        case 'premic':
          s.pre = !s.pre
          break
        case 'voiceQuiet':
        case 'voice':
          if (op === 'voiceQuiet') s.pre = false
          if (inVoice()) s.dialog = 'voiceList'
          else if (t.dm) s.dialog = 'dmCall'
          else if (s.call !== null) s.dialog = 'busy'
          else speak()
          break
        case 'switch':
          s.pre = false
          speak()
          break
        case 'mic':
          s.mic = !s.mic
          break
        case 'mute':
          s.muted = !s.muted
          break
        case 'video':
          s.video = !s.video
          break
        case 'vol':
          s.focus = n
          s.dialog = 'vol'
          break
        case 'returnVoice':
          go(s.call)
          break
        case 'leave':
          stopVoice()
          break
        case 'fold':
          s.folded = true
          break
        case 'expand':
          s.folded = false
          break
        case 'threadMute':
          t.quiet = !t.quiet
          break
        case 'quiet':
          s.quiet = !s.quiet
          break
        case 'public':
          s.pick = n
          s.dialog = 'public'
          break
        case 'joinPublic':
          publicTarget(s.pick)
          break
        case 'example':
          $('input[name=code]').value = 'KAL-2026-ABC'
          return
        case 'addEmoji':
          t.draft = (t.draft || '') + emojis[n]
          s.dialog = ''
          break
        case 'sendText':
          post(t.draft.trim())
          t.draft = ''
          bottom = true
          break
        case 'react':
          t.likes ??= {}
          t.likes[n] = t.likes[n] ? 0 : 1
          break
        case 'chat':
          s.dialog = ''
          s.stage = 'chat'
          break
        case 'close':
          s.dialog = ''
          break
        case 'compact':
          s.compact = !s.compact
          root.classList.toggle('compact', s.compact)
          s.dialog = ''
          break
        default:
          s.dialog = op
      }
    paint(key, bottom || s.here !== prev || oldStage !== s.stage)
    if (op === 'addEmoji') $('.write input')?.focus()
    save()
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-do]')
    if (button) run(button.dataset.do)
    else if (event.target.matches('dialog')) run('close')
  })
  root.addEventListener('input', (event) => {
    const el = event.target
    if (el.closest('.arena-body')) return
    if (el.hasAttribute('data-screen-level')) return screen.volume(el)
    if (el.dataset.audio) return player.input(el)
    if (el.hasAttribute('data-game-search')) {
      const term = el.value.toLowerCase().trim()
      let hits = 0
      root.querySelectorAll('.choose-game').forEach((tile) => {
        tile.hidden = !tile.getAttribute('aria-label').toLowerCase().includes(term)
        if (!tile.hidden) hits++
      })
      $('.catalog [role=status]').hidden = !!hits
      return
    }
    if (el.type === 'search') {
      const term = el.value.trim().toLowerCase()
      let found = 0
      for (const row of root.querySelectorAll('[data-index]')) {
        const t = threads[Number(row.dataset.index)]
        const hit =
          t.name.toLowerCase().includes(term) ||
          (s.dialog === 'find' && t.lines.some((m) => m[1].toLowerCase().includes(term)))
        row.hidden = !hit
        if (hit) found++
      }
      $('dialog [role=status]').hidden = found > 0
    } else if (el.type === 'range') {
      s.levels[s.focus] = el.valueAsNumber
      el.closest('label').querySelector('output').value = el.value + '%'
    } else if (el.form?.dataset.form === 'message') c().draft = el.value
    else if (el.name === 'name') s.title = el.value
    else if (el.matches('[data-device]')) s.device = el.value
  })
  root.addEventListener('submit', (event) => {
    event.preventDefault()
    const form = event.target
    if (form.closest('.arena-body')) return
    const mode = form.dataset.form
    const value = form.querySelector('input').value.trim()
    if (!value) return
    if (mode === 'message') {
      if (/(?:youtu\.be|youtube\.com)\//i.test(value)) s.dialog = 'songLink'
      else {
        post(value)
        c().draft = ''
      }
    } else if (mode === 'create' && s.selected.length) {
      const obj = {
        name: clean(value),
        pic: 10,
        art: covers.value(),
        ids: [...s.selected, me],
        lines: [],
        voice: [],
      }
      groups.unshift(obj)
      go(threads.push(obj) - 1)
    } else if (mode === 'code') {
      if (!/^(?:.*[?&]room=)?KAL-2026-ABC$/i.test(value)) {
        $('dialog [role=alert]').textContent = /invite=|^FK-/i.test(value)
          ? 'Este convite ativa uma conta. Peça o código da call.'
          : 'Não encontramos essa call. Tente o exemplo.'
        return
      }
      s.pick = 3
      s.dialog = 'public'
    }
    paint('', true)
    if (mode === 'message' && !s.dialog) $('.write input').focus()
    save()
  })
  let previousButton = ''
  function paint(action = '', bottom = false) {
    const last = $('.scroll')?.scrollTop || 0
    const menuTop = $('.threads')?.scrollTop || 0
    const listTop = $('dialog .options')?.scrollTop || 0
    const previous = $('dialog')
    const dialogTop = previous?.scrollTop || 0
    const keepScroll = previous?.getAttribute('aria-label')
    if (!previous && s.dialog) previousButton = action
    if (previous && !s.dialog) action = previousButton
    previous?.close()
    root.innerHTML = `<div class="layout ${s.sidebar ? 'showMenu' : ''} ${s.call !== null ? 'connected' : ''}">
      ${sidebar()}${main()}${callStrip()}</div>${screen.floating()}${modal()}`
    if (standalone)
      root.querySelectorAll('[data-tooltip]').forEach((el) => (el.title = el.dataset.tooltip))
    $('.threads').scrollTop = menuTop
    const scroll = $('.scroll')
    if (scroll) {
      const showStart = !!$('.hero') && c().lines.length <= 3 && c().live !== me
      scroll.scrollTop = bottom ? (showStart ? 0 : scroll.scrollHeight) : last
    }
    mesa.mount($('.arena-body'))
    player.mount()
    screen.mount()
    const dlg = $('dialog')
    if (dlg) {
      dlg.showModal()
      if (keepScroll === dlg.getAttribute('aria-label')) dlg.scrollTop = dialogTop
      dlg.addEventListener('cancel', (e) => {
        e.preventDefault()
        run('close')
      })
      if ($('dialog .options')) $('dialog .options').scrollTop = listTop
      if (!previous) $('dialog input:not([type=range],[data-game-search])')?.focus()
    }
    if (action) {
      const target = Array.from((dlg || root).querySelectorAll('button')).find(
        (b) => b.dataset.do === action && b.getClientRects().length,
      )
      target?.focus({ preventScroll: true })
    }
  }
  function save() {
    window.openai
      ?.setWidgetState?.({
        modelContent: { atividade: s.stage, voz: s.call !== null },
        privateContent: {
          here: s.here < 11 ? s.here : 0,
          call: s.call !== null && s.call < 4 ? s.call : null,
          mic: s.mic,
          folded: s.folded,
        },
      })
      ?.catch(() => {})
  }
  function loadState(data) {
    const pref = data?.privateContent
    if (!pref || !Number.isInteger(pref.here) || !threads[pref.here]) return
    go(pref.here)
    s.call = Number.isInteger(pref.call) && pref.call >= 0 && pref.call < 4 ? pref.call : null
    s.mic = s.call !== null && !!pref.mic
    s.folded = !!pref.folded
    paint('', true)
  }
  const tweaks = { accent: '#ff622e', radius: 18 }
  function style() {
    if (!standalone) root.style.setProperty('--pop', tweaks.accent)
    root.style.setProperty('--round', tweaks.radius + 'px')
  }
  style()
  function openScene() {
    const key = location.hash.slice(1)
    if (s.call !== null) stopVoice()
    if (s.watch !== null) screen.stopWatch()
    s.compact = key === 'celular'
    root.classList.toggle('compact', s.compact)
    go({ tela: 1, cinema: 1, musica: 2, comunidade: 3, direta: 4 }[key] || 0)
    if (key === 'tela') screen.handle('watch', c().live)
    if (key === 'voz') speak()
    if (key === 'jogo' || key === 'jogos') s.dialog = 'games'
    const target = key.match(/^ouvir-([0-9]|10|extra-[a-z0-9]{1,16})$/)?.[1]
    if (target?.startsWith('extra-')) {
      let idx = threads.findIndex((t) => t.radioId === target)
      if (idx < 0) {
        const demo = {
          name: 'Turma de teste',
          radioId: target,
          pic: 11,
          voice: [],
          ids: members,
          lines: [],
        }
        groups.unshift(demo)
        idx = threads.push(demo) - 1
      }
      go(idx)
    } else if (target) go(Number(target))
    if (key === 'musica' || target) player.run('music')
    const example = [
      'odin',
      'gartic',
      'impostor',
      'codenames',
      'coup',
      'poker',
      'exploding',
      'truco',
      'ito',
      'mind',
    ].indexOf(key)
    if (example !== -1) mesa.preview(example)
    if (key === 'avatar') animals.run('avatar')
    if (key === 'capa') covers.run('cover')
    if (key === 'turma') {
      covers.run('newGroup')
      s.dialog = 'newGroup'
    }
    paint('', true)
  }
  if (standalone) {
    openScene()
    window.addEventListener('hashchange', openScene)
  } else {
    paint('', true)
    loadState(window.openai?.widgetState)
    window.addEventListener('openai:set_globals', (event) =>
      loadState(event.detail?.globals?.widgetState),
    )
    if (globalThis.Tweak) {
      const tweak = new Tweak({ container: root, onChange: style })
      tweak.addColorPicker(tweaks, 'accent', { label: 'Cor principal', reference: '--pop' })
      tweak.addSlider(tweaks, 'radius', { label: 'Arredondamento', min: 4, max: 26, unit: 'px' })
    }
  }
})()
