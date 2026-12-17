// Estudo de interface. Nenhuma operação de rede ou captura de mídia.
;(() => {
  const root = document.getElementById('fk')
  const demo = document.getElementById('demo')
  const picker = demo?.querySelector('select')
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
  const brand = '<span class="brand"><i aria-hidden="true"></i>Ford Kall</span>'
  const names = ['Torres', 'Kaori', 'Filipe', 'Davi', 'Nando', 'Bia', 'Caio', 'Luna', 'Lia']
  const ava = (id, size = 36, status = false) =>
    `<span class="av" aria-hidden="true" style="--sz:${size}px;background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 50}%">${status ? '<i></i>' : ''}</span>`
  const covers = (i, style = '') => `<div aria-hidden="true" class="cover art${i} ${style}"></div>`
  const stack = (ids) => `<div class="stack">${ids.map((id) => ava(id, 30)).join('')}</div>`
  const rooms = [
    { title: 'Sala de Kaori', code: 'KIW-7204-ABC', art: 0, ids: [1, 2, 3] },
    { title: 'Sala de Bia', code: 'SOL-2418-FKR', art: 1, ids: [5, 4] },
    { title: 'Sala de Caio', code: 'ITO-4837-FK2', art: 2, ids: [], when: 'Ontem' },
    { title: 'Sala privada', code: 'AMG-9132-TWR', art: 3, ids: [], when: 'Segunda', private: true },
    { title: 'Sala de Lia', code: 'GAM-2471-XP3', art: 1, ids: [], when: '12 de dez.' },
  ]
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
  const threads = {
    1: [
      [1, 'Bora jogar hoje?', '20:38'],
      [0, 'Bora! Vocês já estão na call?', '20:40'],
      [1, 'Sim, o Filipe e o Davi já entraram.', '20:41'],
      [1, 'Falta um pro Truco 👀', '20:42'],
    ],
    2: [[2, 'Vou abrir a live já já', '20:34']],
    5: [[5, 'Manda a playlist!', '19:58']],
    9: [
      [3, 'Qual vai ser o jogo de hoje?', '20:10'],
      [1, 'Meu voto é Truco', '20:14'],
    ],
  }
  const initialChat = [
    [3, 'Falta um pra fechar a dupla!', '20:39'],
    [2, 'Eu vou com a Kaori', '20:40'],
    [1, 'Fechou! Bora?', '20:41'],
  ]
  const tracks = ['Estrada de neon', 'Céu de verão', 'Último trem']
  const callChat = [...initialChat]
  const recent = [2, 3, 4]
  const friends = new Set([1])
  const favored = new Set([0, 3])
  const drafts = {}
  const volumes = {}
  const state = {
    page: 'salas',
    modal: '',
    room: 0,
    connected: false,
    mic: false,
    cam: false,
    deaf: false,
    sharing: false,
    side: 'chat',
    stage: 'gallery',
    game: -1,
    chosen: 0,
    onlyGroup: true,
    gameFilter: 'Todos',
    peer: 1,
    unread: 2,
    query: '',
    tab: 'now',
    empty: false,
    contact: 1,
    private: true,
    music: false,
    track: 0,
    device: 'Padrão do sistema',
    mode: 'Voz natural',
    quality: '1080p · 30 fps',
    avatar: 0,
    auth: 'login',
    authError: false,
    mobileThread: false,
    code: '',
    mutedAlerts: false,
  }
  const s = state
  const room = () => rooms[s.room]
  const people = () => [...room().ids, 0]
  const participantName = (i) => (i === 0 ? 'Você' : names[i])
  const callAction = () => (s.connected ? 'Convidar para a sala' : 'Ligar por voz')
  const count = () => (s.unread ? `<b class="badge">${s.unread}</b>` : '')
  const nav = () =>
    `<nav aria-label="Navegação principal">${[
      ['salas', 'headphones', 'Salas'],
      ['conversas', 'chat', 'Conversas'],
      ['pessoas', 'people', 'Pessoas'],
    ]
      .map(([key, glyph, text]) =>
        btn(
          'go:' + key,
          ic(glyph, 19) + text + (key === 'conversas' ? count() : ''),
          '',
          '',
          'aria-current="' + (s.page === key ? 'page' : 'false') + '"',
        ),
      )
      .join('')}</nav>`
  const header = () =>
    `<header class="top">${btn('go:salas', brand, 'logo')}${nav()}<div class="actions">${icon('settings', 'setting', 'Áudio e vídeo')}${btn('account', ava(s.avatar, 34, true) + '<span>Torres</span>' + ic('down', 14), 'profile', 'Minha conta')}</div></header>`
  function item(i) {
    const m = threads[i]?.at(-1)
    return btn(
      'dm:' + i,
      `${i === 9 ? '<span class="general">' + ic('hash', 21) + '</span>' : ava(i, 40, i <= 6)}
      <span class="flextext"><strong>${i === 9 ? 'Conversa geral' : names[i]}</strong><small>${m ? (m[0] === 0 ? 'Você · ' : '') + clean(m[1]) : 'Iniciar conversa'}</small></span>
      <span class="stamp">${m?.[2] || ''}${i === 1 ? count() : ''}</span>`,
      'thread ' + (s.page === 'conversas' && s.peer === i ? 'current' : ''),
    )
  }
  const personRow = (i) =>
    `<div class="person">${btn('dm:' + i, `${ava(i, 38, i <= 6)}<span class="flextext"><strong>${names[i]}</strong><small>${i > 6 ? 'Offline' : !s.empty && i <= 5 ? 'Em call' : 'Online'}</small></span>`, 'who')}${s.page === 'pessoas' ? btn('friend:' + i, ic('star'), 'icon fav ' + (friends.has(i) ? 'saved' : ''), 'Favoritar ' + names[i], 'aria-pressed="' + friends.has(i) + '"') + icon('dm:' + i, 'chat', 'Mensagem para ' + names[i]) : ''}${s.connected && room().ids.includes(i) ? icon('return', 'headphones', 'Voltar à call com ' + names[i]) : icon('dial:' + i, s.connected ? 'plus' : 'phone', callAction() + ' · ' + names[i])}</div>`
  const aside = () => `<aside class="social">
    <div class="section"><h2>Conversas</h2>${btn('go:conversas', 'Ver todas ' + ic('next', 14), 'sub')}</div>
    ${[1, 2, 5].map(item).join('')}<hr>
    <div class="section"><h2>Online agora <small>6</small></h2>${icon('go:pessoas', 'next', 'Ver pessoas')}</div>
    ${[1, 2, 3, 5, 4, 6].map(personRow).join('')}</aside>`
  const favor = (i) =>
    btn(
      'favor:' + i,
      ic('star', 18),
      'icon fav ' + (favored.has(i) ? 'saved' : ''),
      (favored.has(i) ? 'Remover das favoritas' : 'Favoritar') + ' · ' + rooms[i].title,
      'aria-pressed="' + favored.has(i) + '"',
    )
  const visibility = (r) => ic(r.private ? 'lock' : 'globe', 14) + (r.private ? 'Privada' : 'Pública')
  function roomCard(i) {
    const r = rooms[i],
      active = s.connected && s.room === i
    const ids = active ? people() : r.ids
    return `<article class="room">
      <div class="art">${covers(r.art)}<span class="live">${ic('wave', 16)}${ids.length} em call</span>${favor(i)}</div>
      <div class="roominfo"><div><h2>${r.title}</h2><span class="code">${r.code}</span></div>
        ${btn('join:' + i, ic('headphones', 17) + (active ? 'Voltar' : 'Entrar'), 'join', (active ? 'Voltar para ' : 'Entrar na ') + r.title)}
      </div>
      <div class="members">${stack(ids)}<span>${ids.map(participantName).join(', ')}</span></div>
    </article>`
  }
  function recentRow(i) {
    const r = rooms[i]
    return `<article class="recent">${covers(r.art)}<div class="flextext"><strong>${r.title}</strong><small>${visibility(r)} · ${r.code}</small></div><span class="date">${r.when}</span>${favor(i)}${btn('join:' + i, '<span>' + (s.connected && s.room === i ? 'Voltar' : 'Entrar') + '</span>' + ic('next', 16), 'rejoin', 'Entrar na ' + r.title)}</article>`
  }
  const empty = (headline, hint, glyph, action = '') =>
    `<div class="none">${ic(glyph, 26)}<h3>${headline}</h3><p>${hint}</p>${action}</div>`
  const search = (label = 'Buscar sala ou pessoa') =>
    `<label class="search">${ic('search', 17)}<input type="search" aria-label="${label}" placeholder="${label}" value="${clean(s.query)}" autocomplete="off"></label>`
  const match = (str) => str.toLowerCase().includes(s.query.trim().toLowerCase())
  function directory() {
    const keep = (i) =>
      match([rooms[i].title, rooms[i].code, ...rooms[i].ids.map((id) => names[id])].join(' '))
    const f = s.tab === 'fav'
    const main = (s.empty ? [] : [0, 1]).filter((i) => keep(i) && (!f || favored.has(i)))
    const rows = recent.filter((i) => keep(i) && (!f || favored.has(i)))
    const noResult = empty(
      'Nada por aqui',
      'Tente outro nome ou código.',
      'search',
      btn('reset', 'Limpar busca', 'plain'),
    )
    if (!main.length && !rows.length && s.query) return noResult
    if (f && !main.length && !rows.length)
      return empty(
        'Guarde suas salas aqui',
        'Toque na estrela de uma sala para salvá-la.',
        'star',
        btn('tab:now', 'Ver salas', 'plain'),
      )
    return `${
      main.length
        ? `<div class="cards">${main.map(roomCard).join('')}</div>`
        : !s.query && !f
          ? empty(
              'Nenhuma sala pública em call',
              'Crie uma sala ou entre com o código que recebeu.',
              'headphones',
              btn('create', 'Criar uma sala', 'plain'),
            )
          : ''
    }
      ${rows.length ? `<div class="section histories"><h2>${ic('history', 20)}${f ? 'Salas salvas' : 'Recentes'}</h2><small>${ic('lock', 13)}Só você vê</small></div><div class="recents">${rows.map(recentRow).join('')}</div>` : ''}`
  }
  function home() {
    return `<main class="home"><section class="rooms">
      <div class="headline"><h1>Salas</h1><div class="row">${btn('code', ic('link') + 'Entrar com código', 'plain')}${btn('create', ic('plus') + 'Criar sala', 'primary')}</div></div>
      <div class="filters"><div class="tabs">${btn('tab:now', 'Públicas <b>' + (s.empty ? 0 : 2) + '</b>', '', '', 'aria-pressed="' + (s.tab === 'now') + '"')}${btn('tab:fav', ic('star', 16) + 'Favoritas', '', '', 'aria-pressed="' + (s.tab === 'fav') + '"')}</div>${search()}</div>
      <div class="results">${directory()}</div></section>${aside()}</main>`
  }
  function messages(local) {
    const id = local ? 'call' : s.peer
    const list = local ? (s.room === 0 ? callChat : room().chat || []) : threads[id] || []
    return `<div class="feed" aria-label="Mensagens">
      <div class="today">Hoje</div>
      ${list.map(([who, text, time]) => `<div class="message">${ava(who === 0 ? s.avatar : who, 34)}<div><strong>${participantName(who)}</strong> <time>${time}</time><p>${clean(text)}</p></div></div>`).join('') || '<p class="hint">Envie a primeira mensagem.</p>'}
      </div><form class="composer" data-send="${id}"><input maxlength="2000" aria-label="Mensagem" placeholder="${local ? 'Mensagem na sala' : 'Escreva uma mensagem'}" value="${clean(drafts[id] || '')}" autocomplete="off"><button type="submit" class="cursor-interaction" aria-label="Enviar">${ic('send')}</button></form>`
  }
  function inbox() {
    const peer = s.peer
    const ids = [...new Set([9, 1, 2, 5, ...Object.keys(threads).map(Number), peer])]
    return `<main class="split ${s.mobileThread ? 'opened' : ''}"><section class="inbox"><div class="section"><h2>Conversas</h2>${icon('go:pessoas', 'plus', 'Nova conversa')}</div>
      ${ids.map(item).join('')}</section>
      <section class="talk"><div class="person">${icon('list', 'back', 'Todas as conversas', 'back')}
      ${peer === 9 ? ic('hash', 25) : ava(peer, 42, peer <= 6)}
      <div class="flextext"><h2>${peer === 9 ? 'Conversa geral' : names[peer]}</h2><small>${peer === 9 ? 'Toda a comunidade' : peer <= 6 ? 'Online agora' : 'Offline'} · Histórico salvo</small></div>
      ${peer === 9 ? '' : s.connected && room().ids.includes(peer) ? btn('return', ic('headphones') + '<span>Voltar à call</span>', 'plain', 'Voltar à call') : btn('dial:' + peer, ic(s.connected ? 'plus' : 'phone') + '<span>' + callAction() + '</span>', 'plain', callAction())}</div>
      ${messages(false)}</section></main>`
  }
  const results = () =>
    [1, 2, 3, 4, 5, 6, 7, 8]
      .filter((i) => match(names[i]))
      .sort((a, b) => Number(friends.has(b)) - Number(friends.has(a)))
      .map(personRow)
      .join('') || empty('Ninguém encontrado', 'Tente outro nome.', 'search')
  const peoplePage = () =>
    `<main class="people"><div class="headline"><h1>Pessoas</h1>${search('Buscar por nome')}</div><div class="results">${results()}</div></main>`
  const micButton = () =>
    icon(
      'mic',
      s.mic ? 'mic' : 'mute',
      s.mic ? 'Silenciar microfone' : 'Ligar microfone',
      s.mic ? '' : 'muted',
    )
  const camButton = () =>
    icon('cam', s.cam ? 'cam' : 'offcam', s.cam ? 'Desligar câmera' : 'Ligar câmera', s.cam ? 'on' : '')
  const leave = () => btn('leave', ic('leave', 22) + '<span>Sair</span>', 'exit', 'Sair da call')
  const goCall = () =>
    btn(
      'return',
      ic('wave', 20) + '<span>' + room().title + '</span>' + ic('next', 15),
      'return',
      'Voltar à call',
    )
  const mini = () => `<div class="mini">${goCall()}${micButton()}${camButton()}${leave()}</div>`
  function callHeader() {
    return `<header class="calltop">
      ${icon('go:salas', 'back', 'Voltar às salas')}
      <div class="flextext"><h2>${room().title}</h2><small>${visibility(room())} · ${people().length} em call</small></div>
      ${icon('invite', 'link', 'Convidar para a sala')}
      <div class="tools">${[
        ['people', 'people', 'Participantes'],
        ['chat', 'chat', 'Chat da sala'],
        ['music', 'music', 'Música'],
      ]
        .map(([id, glyph, label]) => icon('side:' + id, glyph, label, s.side === id ? 'on' : ''))
        .join('')}</div>
    </header>`
  }
  function dock() {
    return `<div class="dock">
      ${micButton()}${icon('deaf', s.deaf ? 'deaf' : 'headphones', s.deaf ? 'Voltar a ouvir' : 'Silenciar áudio recebido', s.deaf ? 'muted' : '')}
      ${camButton()}${icon('share', 'screen', s.sharing ? 'Parar transmissão' : 'Compartilhar tela', s.sharing ? 'on' : '')}
      ${btn('games', ic('game', 21) + '<span>Jogos</span>', 'games ' + (s.stage === 'games' ? 'on' : ''), 'Jogos')}
      ${icon('settings', 'setting', 'Áudio e vídeo', 'config')}${leave()}</div>`
  }
  function gallery() {
    return `<div class="gallery ${people().length === 1 ? 'solo' : ''}">
      ${people()
        .map((p, i) =>
          btn(
            'volume:' + p,
            `
          ${covers((room().art + i) % 4)}<div class="shade"></div>
          ${p === 0 && s.cam ? '<span class="fakecam">Prévia da câmera</span>' : ava(p === 0 ? s.avatar : p, 92)}
          <span class="tilelabel">${ic(p === 0 && !s.mic ? 'mute' : 'mic', 15)}${participantName(p)}</span>
          ${p === 1 ? '<span class="talking">' + ic('wave', 17) + '</span>' : ''}`,
            'tile ' + (p === 1 ? 'speaking' : ''),
            p === 0 ? 'Seus dispositivos' : 'Volume de ' + names[p],
          ),
        )
        .join('')}
    </div>`
  }
  function catalog() {
    const n = people().length
    const list = games
      .map(([name, min, max, type, glyph, desc], i) => {
        if ((s.onlyGroup && (n < min || n > max)) || (s.gameFilter !== 'Todos' && type !== s.gameFilter))
          return ''
        return btn(
          'choose:' + i,
          `<span class="gamebadge g${i % 5}">${ic(glyph, 25)}</span><span class="flextext"><strong>${name}</strong><small>${min === max ? min : min + '–' + max} pessoas</small></span>${ic('next', 16)}`,
          'game',
        )
      })
      .join('')
    return `<div class="catalog">
      <div class="section"><h2>Jogos da sala</h2>${icon('gallery', 'x', 'Voltar à galeria')}</div>
      <div class="gamefilters">${btn('fit', ic(s.onlyGroup ? 'check' : 'people', 16) + 'Para ' + n + (n === 1 ? ' pessoa' : ' pessoas'), 'plain ' + (s.onlyGroup ? 'on' : ''), 'Filtrar pelo tamanho da sala', 'aria-pressed="' + s.onlyGroup + '"')}
      <select aria-label="Categoria" data-set="gameFilter">${opt(['Todos', 'Cartas', 'Palavras', 'Cooperativo', 'Desenho'], s.gameFilter)}</select></div>
      <div class="gamelist">${list}</div>
      ${list ? '' : empty('Nenhum jogo para esse grupo', n === 1 ? 'Convide mais alguém para jogar.' : 'Troque a categoria ou o tamanho do grupo.', 'game', btn('allgames', 'Ver todos', 'plain'))}
    </div>`
  }
  function music() {
    return `<div class="music">${covers(0)}<h3>${tracks[s.track]}</h3><p>Rádio Kiwi · YouTube</p>
      <div class="row">${btn('listen', ic(s.music ? 'pause' : 'play') + (s.music ? 'Parar de ouvir' : 'Ouvir na call'), 'primary')}${icon('skip', 'skip', 'Próxima para todos')}</div>
      <h3>Fila da sala</h3>${tracks.map((t, i) => `<p class="track ${i === s.track ? 'chosen' : ''}">${ic(i === s.track ? 'wave' : 'music', 16)}${t}</p>`).join('')}
      <p class="hint">A escuta é individual. Pular a faixa muda a música para todos.</p></div>`
  }
  function sidePanel() {
    const title = { chat: 'Chat da sala', music: 'Música', people: 'Participantes' }[s.side]
    return `<aside class="panel"><div class="section"><h2>${title}</h2>${icon('side:', 'x', 'Fechar painel')}</div>
      ${
        s.side === 'chat'
          ? '<p class="hint">Só para quem está na call. Sem histórico depois de sair.</p>' +
            messages(true)
          : s.side === 'music'
            ? music()
            : people()
                .map((i) =>
                  btn(
                    'volume:' + i,
                    ava(i) + participantName(i) + ic(i === 0 ? 'setting' : 'headphones'),
                    'who',
                  ),
                )
                .join('') + btn('invite', 'Convidar', 'plain')
      }</aside>`
  }
  function call() {
    const game = s.game >= 0 ? games[s.game][0] : ''
    return `<main class="call">${callHeader()}
      <div class="workspace ${s.side ? 'panelopen' : ''}">
      <div class="stage">
        ${s.sharing ? `<div class="notice">${ic('screen')} Sua tela está sendo transmitida ${btn('share', 'Parar', 'plain')}</div>` : ''}
        ${game && s.stage !== 'table' ? `<div class="notice">${ic('game')} Mesa aberta ${btn('table', 'Retomar ' + game, 'primary')}</div>` : ''}
        ${s.stage === 'games' ? catalog() : s.stage === 'table' ? `<div class="tableview">${ic('game', 36)}<h1>${game}</h1><p>Mesa aberta · aguardando jogadores</p>${stack(people())}${btn('gallery', 'Ver a galeria', 'plain')}${btn('end', 'Encerrar mesa', 'text')}</div>` : gallery()}
        ${s.music && s.side !== 'music' ? btn('side:music', ic('music') + tracks[s.track], 'playing') : ''}
      </div>${s.side ? sidePanel() : ''}</div>${dock()}</main>`
  }
  function opt(options, selected) {
    return options
      .map((value) => `<option ${value === selected ? 'selected' : ''}>${value}</option>`)
      .join('')
  }
  function settings() {
    return `<h2>Áudio e vídeo</h2>
      <label>Microfone<select data-set="device">${opt(['Padrão do sistema', 'Headset USB', 'Microfone integrado'], s.device)}</select></label>
      <label>Tratamento da voz<select data-set="mode">${opt(['Voz natural', 'Reduzir ruído', 'Sem tratamento'], s.mode)}</select></label>
      <label>Compartilhamento de tela<select data-set="quality">${opt(['720p · 30 fps', '1080p · 30 fps', '1080p · 60 fps'], s.quality)}</select></label>
      ${btn('alerts', ic('bell') + (s.mutedAlerts ? 'Não perturbe ativado' : 'Não perturbe desativado'), 'plain')}${btn('close', 'Pronto', 'primary')}`
  }
  const preControls =
    () => `<div class="checks">${btn('mic', ic(s.mic ? 'mic' : 'mute') + (s.mic ? 'Mic ligado' : 'Mic desligado'), s.mic ? 'on' : 'plain')}${btn('cam', ic(s.cam ? 'cam' : 'offcam') + (s.cam ? 'Câm. ligada' : 'Câm. desligada'), s.cam ? 'on' : 'plain')}</div>
    <label>Microfone<select data-set="device">${opt(['Padrão do sistema', 'Headset USB', 'Microfone integrado'], s.device)}</select></label>`
  function prejoin() {
    const r = room()
    return `<div class="preview">${covers(r.art)}${ava(s.avatar, 76)}</div>
      <h2>${r.title}</h2><p>${visibility(r)} · ${r.code}</p>
      ${r.ids.length ? `<div class="row">${stack(r.ids)}${r.ids.map(participantName).join(', ')} na call</div>` : '<p>Confira seus dispositivos antes de entrar.</p>'}
      ${preControls()}${btn('connect', ic('headphones') + (s.mic ? 'Entrar com microfone' : 'Entrar com mic desligado'), 'primary')}`
  }
  function modalBody() {
    const n = people().length
    switch (s.modal) {
      case 'settings':
        return settings()
      case 'join':
        return prejoin()
      case 'code':
        return `<h2>Entrar com código</h2><p>Cole o link ou digite o código da sala.</p>
          <form class="codeform"><input aria-label="Código da sala" autocomplete="off" placeholder="KIW-7204-ABC" value="${clean(s.code)}"><span role="alert"></span><button class="primary cursor-interaction">Conferir sala</button></form>
          ${btn('example', 'Usar código de exemplo', 'text')}`
      case 'create':
        return `<h2>Criar sala</h2><p>Quem pode entrar?</p>
        <div class="checks">${btn('privacy:yes', ic('lock') + 'Privada', s.private ? 'on' : 'plain')}${btn('privacy:no', ic('globe') + 'Pública', !s.private ? 'on' : 'plain')}</div>
        <p>${s.private ? 'Só quem receber o código ou link pode entrar.' : 'Todos os membros podem encontrar esta sala.'}</p>${preControls()}${btn('new', 'Criar e entrar', 'primary')}`
      case 'busy':
        return `<h2>Você já está em uma call</h2><p>Saia da ${room().title} antes de entrar em outra sala.</p>${btn('return', 'Voltar à call', 'primary')}${btn('leave', 'Sair da call', 'plain')}`
      case 'account':
        return `<h2>Torres</h2><p>Escolha a imagem do seu perfil.</p><div class="row">${[0, 7, 8].map((i) => btn('avatar:' + i, ava(i, 56), s.avatar === i ? 'selected' : '', 'Avatar ' + (i + 1))).join('')}</div>
        ${btn('settings', ic('setting') + 'Áudio e vídeo', 'plain')}${btn('logout', ic('logout') + 'Sair da conta', 'text')}`
      case 'volume':
        return `<h2>${names[s.contact]}</h2><p>Esse ajuste só altera o que você ouve.</p>
        <label>Volume da voz <output>${volumes[s.contact] ?? 100}%</output><input type="range" min="0" max="600" value="${volumes[s.contact] ?? 100}"></label>
        ${btn('close', 'Pronto', 'primary')}`
      case 'dial':
        return `${ava(s.contact, 66)}<h2>${callAction()}</h2><p>${s.connected ? names[s.contact] + ' receberá um convite para ' + room().title + '. Quem estiver na sala também poderá ouvir.' : 'Você e ' + names[s.contact] + ' entrarão em uma nova sala privada.'}</p>
        ${s.connected ? '' : preControls()}${btn(s.connected ? 'sent' : 'privatecall', ic('phone') + (s.connected ? 'Convidar ' + names[s.contact] : 'Ligar para ' + names[s.contact]), 'primary')}`
      case 'incoming':
        return `${ava(1, 66)}<h2>Convite para a sala</h2><p>Kaori convidou você para uma call pública com outras duas pessoas.</p>${stack([1, 2, 3])}${btn('join:0', 'Conferir sala', 'primary')}${btn('close', 'Recusar', 'text')}`
      case 'invite':
        return `<h2>Convidar para a sala</h2><p>${room().title} · ${visibility(room())}</p>
        <label>Código de exemplo<input readonly value="${room().code}"></label>${btn('go:pessoas', 'Escolher alguém', 'primary')}`
      case 'choose': {
        const [name, min, max, , , desc] = games[s.chosen]
        const can = n >= min && n <= max
        return `<h2>${name}</h2><p>${desc}</p><p>${min === max ? min : min + '–' + max} pessoas · ${n} na call</p>${stack(people())}
          ${s.game >= 0 && s.game !== s.chosen ? '<p>Uma nova mesa encerra a de ' + games[s.game][0] + '.</p>' : ''}
          ${can ? btn('openTable', s.game === s.chosen ? 'Retomar mesa' : 'Abrir mesa', 'primary') : btn('invite', 'Convidar mais pessoas', 'plain')}`
      }
      case 'share':
        return `<h2>Compartilhar tela</h2><p>Qualidade escolhida · ${s.quality}</p><p>Esta prévia não captura a sua tela.</p>${btn('transmit', 'Simular transmissão', 'primary')}`
      case 'end':
        return `<h2>Encerrar a mesa?</h2><p>Todos deixam a partida e continuam na call.</p>${btn('finish', 'Encerrar para todos', 'primary')}${btn('close', 'Cancelar', 'plain')}`
      case 'sent':
        return `<h2>Convite enviado</h2><p>${names[s.contact]} verá que a chamada é em grupo.</p>${btn('close', 'Pronto', 'primary')}`
    }
  }
  function auth() {
    const login = s.auth === 'login'
    return `<main class="auth"><section><div class="welcome">${covers(0)}${brand}</div>
      <div class="access"><h1>${login ? 'Entrar no Ford Kall' : 'Ativar minha conta'}</h1>
        <p>Depois de entrar, confira a Sala de Kaori.</p>
        <div class="tabs">${btn('auth:login', 'Já tenho conta', '', '', 'aria-pressed="' + login + '"')}${btn('auth:invite', 'Tenho um convite', '', '', 'aria-pressed="' + !login + '"')}</div>
        ${login ? '<label>E-mail<input readonly value="torres@example.invalid"></label><label>Senha<input readonly value="••••••••••"></label>' : '<label>Convite de conta<input readonly value="FK-DEMO-2026-KIWI-0001"></label><label>Como quer aparecer?<input readonly value="Torres"></label>'}
        ${s.authError ? '<p role="alert">E-mail ou senha incorretos. Confira e tente de novo.</p>' : ''}
        ${btn('access', login ? 'Entrar' : 'Ativar convite', 'primary')}
        ${login && !s.authError ? btn('authError', 'Simular senha incorreta', 'text') : ''}<small>Dados de exemplo · acesso simulado</small>
      </div></section></main>`
  }
  function scene() {
    if (s.modal === 'incoming') return 'convite'
    if (s.modal === 'join') return 'entrada'
    if (s.modal === 'settings') return 'ajustes'
    if (s.page === 'call') return s.side === 'music' ? 'musica' : s.stage === 'games' ? 'jogos' : 'call'
    return s.empty && s.page === 'salas' ? 'vazio' : s.page
  }
  function show(key) {
    callChat.splice(0, callChat.length, ...initialChat)
    drafts.call = ''
    Object.assign(s, {
      page: 'salas',
      modal: '',
      room: 0,
      side: 'chat',
      stage: 'gallery',
      connected: false,
      query: '',
      tab: 'now',
      empty: false,
      mic: false,
      cam: false,
      deaf: false,
      music: false,
      sharing: false,
      auth: 'login',
      authError: false,
      mobileThread: false,
      game: -1,
      gameFilter: 'Todos',
      onlyGroup: true,
    })
    if (['call', 'jogos', 'musica'].includes(key)) {
      s.page = 'call'
      s.connected = true
      if (key === 'jogos') {
        s.stage = 'games'
        s.side = ''
      }
      if (key === 'musica') {
        s.music = true
        s.side = 'music'
      }
      if (key === 'call' && narrow()) s.side = ''
    } else if (['pessoas', 'acesso', 'conversas'].includes(key)) {
      s.page = key
      if (key === 'conversas') {
        s.peer = 1
        s.unread = 0
        s.mobileThread = true
      }
    } else if (key === 'vazio') s.empty = true
    else if (key === 'convite') s.modal = 'incoming'
    else if (key === 'entrada') s.modal = 'join'
    else if (key === 'ajustes') s.modal = 'settings'
    paint()
  }
  const narrow = () => root.clientWidth < 720
  let returnTo = ''
  function paint(focus = '') {
    const frame = $('.app')
    const position = frame?.scrollTop || 0
    const dlg = $('dialog')
    const hadDialog = dlg?.open
    if (hadDialog) dlg.close()
    if (s.modal && !hadDialog) returnTo = focus
    if (hadDialog && !s.modal) focus = returnTo
    root.innerHTML = `<div class="app ${s.connected && s.page !== 'call' ? 'in-call' : ''}">
      ${s.page === 'acesso' ? auth() : s.page === 'call' ? call() : header() + (s.page === 'salas' ? home() : s.page === 'conversas' ? inbox() : peoplePage()) + (s.connected ? mini() : '') + nav()}
      </div>${s.modal ? `<dialog aria-label="Opções da sala"><div class="box">${icon('close', 'x', 'Fechar', 'close')}${modalBody()}</div></dialog>` : ''}`
    if (picker) {
      picker.value = scene()
      root.querySelectorAll('[data-tooltip]').forEach((node) => (node.title = node.dataset.tooltip))
    }
    $('.app').scrollTop = position
    if (s.modal) {
      const dialog = $('dialog')
      dialog.setAttribute('aria-label', dialog.querySelector('h2').textContent)
      dialog.showModal()
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault()
        action('close')
      })
      if (s.modal === 'code') $('.codeform input').focus()
    }
    const feed = $('.feed')
    if (feed) feed.scrollTop = feed.scrollHeight
    const elements = s.modal ? $('dialog') : root
    if (focus)
      Array.from(elements.querySelectorAll('[data-do="' + focus + '"]'))
        .find((el) => el.getClientRects().length)
        ?.focus({ preventScroll: true })
  }
  function connect() {
    Object.assign(s, {
      connected: true,
      empty: false,
      page: 'call',
      side: narrow() ? '' : 'chat',
      stage: 'gallery',
      game: -1,
      modal: '',
    })
  }
  function disconnect() {
    if (s.room === 0) callChat.length = 0
    else room().chat = []
    Object.assign(s, {
      connected: false,
      page: 'salas',
      mic: false,
      cam: false,
      music: false,
      game: -1,
      sharing: false,
      deaf: false,
      query: '',
      tab: 'now',
      modal: '',
    })
    drafts.call = ''
  }
  function action(key) {
    const [verb, id] = key.split(':')
    const num = Number(id)
    const old = s.page
    switch (verb) {
      case 'go':
        Object.assign(s, { page: id, modal: '', query: '', mobileThread: false })
        if (id === 'conversas' && !narrow() && s.peer === 1) s.unread = 0
        break
      case 'close':
        s.modal = ''
        break
      case 'tab':
        s.tab = id
        break
      case 'reset':
        s.query = ''
        break
      case 'friend':
        friends.has(num) ? friends.delete(num) : friends.add(num)
        break
      case 'favor':
        favored.has(num) ? favored.delete(num) : favored.add(num)
        break
      case 'join':
        if (s.connected) {
          if (num === s.room) {
            s.page = 'call'
            s.modal = ''
          } else s.modal = 'busy'
        } else {
          s.room = num
          s.modal = 'join'
          s.mic = false
          s.cam = false
        }
        break
      case 'code':
      case 'create':
        if (s.connected) {
          s.modal = 'busy'
          break
        }
        s.modal = verb
        s.cam = false
        s.mic = false
        s.code = ''
        break
      case 'example':
        s.code = rooms[0].code
        break
      case 'privacy':
        s.private = id === 'yes'
        break
      case 'new': {
        const code = 'FKL-' + String(1654 + rooms.length) + '-XYZ'
        s.room =
          rooms.push({
            title: 'Sala de Torres',
            code,
            ids: [],
            art: 2,
            private: s.private,
            when: 'Agora',
          }) - 1
        recent.unshift(s.room)
        connect()
        break
      }
      case 'connect':
        connect()
        break
      case 'account':
      case 'settings':
      case 'invite':
      case 'end':
        s.modal = verb
        break
      case 'avatar':
        s.avatar = num
        break
      case 'alerts':
        s.mutedAlerts = !s.mutedAlerts
        break
      case 'return':
        s.page = 'call'
        s.modal = ''
        break
      case 'leave':
        disconnect()
        break
      case 'logout':
        disconnect()
        s.page = 'acesso'
        break
      case 'auth':
        s.auth = id
        s.authError = false
        break
      case 'authError':
        s.authError = true
        break
      case 'access':
        s.page = 'salas'
        s.room = 0
        s.modal = 'join'
        break
      case 'dm':
        s.page = 'conversas'
        s.peer = num
        s.mobileThread = true
        if (num === 1) s.unread = 0
        break
      case 'list':
        s.mobileThread = false
        break
      case 'dial':
        s.contact = num
        s.modal = 'dial'
        if (!s.connected) {
          s.mic = false
          s.cam = false
        }
        break
      case 'sent':
        s.modal = 'sent'
        break
      case 'privatecall':
        s.room =
          rooms.push({
            title: 'Chamada com ' + names[s.contact],
            private: true,
            ids: [s.contact],
            art: 3,
            code: 'DMK-2103-EXM',
          }) - 1
        connect()
        break
      case 'mic':
      case 'cam':
      case 'deaf':
        s[verb] = !s[verb]
        break
      case 'volume':
        s.contact = num
        s.modal = num === 0 ? 'settings' : 'volume'
        break
      case 'side':
        s.side = s.side === id ? '' : id
        break
      case 'share':
        if (s.sharing) s.sharing = false
        else s.modal = 'share'
        break
      case 'transmit':
        s.modal = ''
        s.sharing = true
        break
      case 'listen':
        s.music = !s.music
        break
      case 'skip':
        s.track = (s.track + 1) % tracks.length
        break
      case 'fit':
        s.onlyGroup = !s.onlyGroup
        break
      case 'allgames':
        s.onlyGroup = false
        s.gameFilter = 'Todos'
        break
      case 'choose':
        s.chosen = num
        s.modal = 'choose'
        break
      case 'openTable':
        s.game = s.chosen
        s.modal = ''
        s.stage = 'table'
        break
      case 'finish':
        s.game = -1
        s.stage = 'gallery'
        s.modal = ''
        break
      case 'games':
        s.stage = s.stage === 'games' ? 'gallery' : 'games'
        s.side = ''
        break
      case 'gallery':
      case 'table':
        s.stage = verb
        break
    }
    paint(key)
    if (old !== s.page) {
      $('.app').scrollTop = 0
      if (demo) window.scrollTo(0, 0)
    }
    remember()
  }
  root.addEventListener('click', (event) => {
    const el = event.target.closest('button[data-do]')
    if (el) action(el.dataset.do)
    else if (event.target.matches('dialog')) action('close')
  })
  root.addEventListener('change', (event) => {
    const setting = event.target.dataset.set
    if (!setting) return
    s[setting] = event.target.value
    if (setting === 'gameFilter') {
      paint()
      $('[data-set="gameFilter"]').focus()
    }
    remember()
  })
  root.addEventListener('input', (event) => {
    const input = event.target
    if (input.type === 'search') {
      s.query = input.value
      $('.results').innerHTML = s.page === 'salas' ? directory() : results()
    } else if (input.type === 'range') {
      volumes[s.contact] = input.valueAsNumber
      $('output').value = input.value + '%'
    } else if (input.form?.dataset.send) drafts[input.form.dataset.send] = input.value
    else if (input.closest('.codeform')) s.code = input.value
  })
  root.addEventListener('submit', (event) => {
    event.preventDefault()
    const form = event.target
    if (form.matches('.codeform')) {
      let value = s.code.trim()
      const error = $('[role="alert"]')
      if (/[?&]invite=|^FK-/i.test(value)) {
        error.textContent = 'Esse convite ativa uma conta. Peça o link da sala.'
        return
      }
      if (value.includes('://')) {
        try {
          const url = new URL(value)
          value =
            url.searchParams.get('room') || (url.protocol === 'fordkall:' ? url.pathname.slice(1) : '')
        } catch {
          value = ''
        }
      }
      const idx = rooms.findIndex((r) => r.code === value.toUpperCase())
      if (idx < 0) {
        error.textContent = 'Sala não encontrada. Confira o código ou use o exemplo.'
        return
      }
      action('join:' + idx)
    } else {
      const id = form.dataset.send
      const value = form.querySelector('input').value.trim()
      if (!value) return
      const list =
        id === 'call' ? (s.room === 0 ? callChat : (room().chat ??= [])) : (threads[id] ??= [])
      list.push([0, value, 'agora'])
      drafts[id] = ''
      paint()
      $('.composer input').focus()
    }
  })

  const preferences = { radius: 17, accent: '#c1f87b', covers: true }
  function style() {
    root.style.setProperty('--curve', preferences.radius + 'px')
    root.style.setProperty('--accent', preferences.accent)
    root.classList.toggle('simple', !preferences.covers)
  }
  function remember() {
    window.openai
      ?.setWidgetState?.({
        modelContent: { tela: scene() },
        privateContent: {
          tab: s.tab,
          connected: s.connected,
          room: Math.min(s.room, 4),
          mic: s.mic,
          cam: s.cam,
          game: s.game,
          side: s.side,
          stage: s.stage,
        },
      })
      ?.catch(() => {})
  }
  function recover(snapshot) {
    const key = snapshot?.modelContent?.tela
    if (
      ![
        'salas',
        'entrada',
        'acesso',
        'convite',
        'jogos',
        'call',
        'conversas',
        'pessoas',
        'musica',
        'ajustes',
        'vazio',
      ].includes(key)
    )
      return
    show(key)
    const prefs = snapshot.privateContent
    if (!prefs) return
    if (prefs.tab === 'fav') s.tab = prefs.tab
    if (Number.isInteger(prefs.room) && rooms[prefs.room]) s.room = prefs.room
    if (Number.isInteger(prefs.game) && games[prefs.game]) s.game = prefs.game
    if (['chat', 'music', 'people', ''].includes(prefs.side)) s.side = prefs.side
    if (['gallery', 'games', 'table'].includes(prefs.stage) && (prefs.stage !== 'table' || s.game >= 0))
      s.stage = prefs.stage
    if (prefs.connected) s.connected = true
    s.mic = !!prefs.mic
    s.cam = !!prefs.cam
    paint()
  }
  style()
  if (demo) {
    const mobile = demo.querySelector('button')
    mobile.onclick = () => {
      const phone = root.classList.toggle('phone')
      mobile.setAttribute('aria-pressed', String(phone))
      mobile.textContent = phone ? 'Ver no desktop' : 'Ver no celular'
      if (s.page === 'call' && phone && s.side === 'chat') s.side = ''
      paint()
    }
    picker.onchange = () => {
      show(picker.value)
    }
    show(location.hash.slice(1))
    window.addEventListener('hashchange', () => show(location.hash.slice(1)))
  } else {
    paint()
    recover(window.openai?.widgetState)
    window.addEventListener('openai:set_globals', (event) => recover(event.detail?.globals?.widgetState))
    if (globalThis.Tweak) {
      const tweak = new Tweak({ container: root, onChange: style })
      tweak.addSlider(preferences, 'radius', { label: 'Raio dos cartões', min: 4, max: 26, unit: 'px' })
      tweak.addColorPicker(preferences, 'accent', { label: 'Destaque', reference: '--accent' })
      tweak.addToggle(preferences, 'covers', { label: 'Capas nas salas' })
    }
  }
})()
