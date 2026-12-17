// Rádio local do protótipo. As abas trocam comandos e um relógio comum.
// Cada ouvinte produz seu próprio áudio, sem arquivos de som ou rede.
;(() => {
  'use strict'

  const catalog = [
    { id: 0, title: 'Fim de tarde', duration: 48 },
    { id: 1, title: 'Na estrada', duration: 50 },
    { id: 2, title: 'Lado B', duration: 64 },
  ]

  // Partituras originais. Em cada acorde, a primeira nota MIDI é o baixo.
  // As oito posições da melodia são colcheias. Zero deixa espaço para o arranjo.
  const songs = [
    {
      bpm: 80,
      swing: 0.12,
      chords: [
        [38, 54, 57, 61, 64],
        [37, 52, 56, 59, 64],
        [35, 50, 54, 57, 61],
        [33, 49, 52, 56, 59],
        [38, 54, 57, 61, 64],
        [37, 52, 56, 59, 64],
        [35, 50, 54, 57, 61],
        [40, 50, 56, 59, 66],
      ],
      melody: [
        [0, 0, 73, 0, 76, 73, 0, 69],
        [71, 0, 0, 68, 0, 0, 64, 0],
        [0, 66, 0, 69, 0, 73, 71, 0],
        [68, 0, 0, 0, 64, 0, 0, 0],
        [0, 69, 73, 0, 0, 76, 78, 0],
        [76, 0, 73, 0, 71, 68, 0, 0],
        [66, 0, 0, 61, 64, 0, 66, 69],
        [68, 0, 0, 0, 66, 0, 0, 0],
      ],
      kick: [0, 7, 10],
      snare: [4, 12],
      chordsAt: [0, 6, 11],
      bassAt: [0, 7, 10],
    },
    {
      bpm: 96,
      swing: 0.045,
      chords: [
        [40, 55, 59, 62, 66],
        [38, 54, 57, 59, 62],
        [36, 52, 55, 59, 62],
        [35, 51, 54, 57, 60],
      ],
      melody: [
        [71, 0, 67, 66, 0, 64, 0, 59],
        [62, 0, 0, 66, 69, 0, 71, 0],
        [0, 67, 64, 0, 59, 0, 62, 64],
        [66, 0, 63, 0, 59, 0, 0, 0],
        [0, 64, 67, 71, 0, 74, 0, 76],
        [74, 0, 0, 69, 71, 0, 66, 0],
        [67, 0, 0, 64, 62, 0, 59, 0],
        [0, 66, 0, 63, 0, 59, 0, 0],
      ],
      kick: [0, 3, 8, 11],
      snare: [4, 12],
      chordsAt: [2, 5, 10, 14],
      bassAt: [0, 3, 8, 11],
    },
    {
      bpm: 75,
      swing: 0.18,
      chords: [
        [41, 56, 60, 63, 67],
        [34, 53, 56, 60, 61],
        [39, 55, 58, 61, 65],
        [32, 51, 55, 60, 63],
      ],
      melody: [
        [0, 0, 0, 72, 75, 0, 72, 0],
        [68, 0, 0, 0, 65, 0, 0, 0],
        [0, 67, 70, 0, 0, 65, 0, 67],
        [63, 0, 0, 0, 60, 0, 0, 0],
        [65, 0, 0, 68, 0, 72, 0, 75],
        [73, 0, 0, 72, 0, 68, 0, 0],
        [67, 0, 0, 65, 63, 0, 0, 58],
        [60, 0, 0, 0, 0, 0, 0, 0],
      ],
      kick: [0, 6, 9],
      snare: [4, 12],
      chordsAt: [0, 9],
      bassAt: [0, 6, 9],
    },
  ]

  async function renderTrack(id, context) {
    const { duration } = catalog[id]
    const song = songs[id],
      beat = 60 / song.bpm,
      sampleRate = 24000
    // Um único buffer estéreo por faixa. Misturar as amostras uma vez evita
    // manter centenas de nós agendados e permite entrar em qualquer trecho.
    const result = context.createBuffer(2, duration * sampleRate, sampleRate)
    const left = result.getChannelData(0),
      right = result.getChannelData(1)
    let seed = 8123 + id
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const { sin, exp, PI } = Math
    const wave = (length, fn) => {
      const samples = new Float32Array(Math.ceil(length * sampleRate))
      for (let i = 0; i < samples.length; i++) {
        const t = i / sampleRate
        samples[i] = fn(t) * Math.min(1, t * 900, (length - t) * 80)
      }
      return samples
    }
    const noise = () => random() * 2 - 1
    let lastNoise = 0
    const hat = wave(0.16, (t) => {
      const n = noise(),
        high = n - lastNoise
      lastNoise = n
      return high * exp(-40 * t)
    })
    const kick = wave(0.46, (t) => sin(2 * PI * (51 * t + 2.3 * (1 - exp(-42 * t)))) * exp(-10 * t))
    const snare = wave(0.24, (t) => noise() * exp(-21 * t) + 0.67 * sin(2 * PI * 181 * t) * exp(-32 * t))
    const bass = wave(2, (t) => {
      const a = 2 * PI * 55 * t
      return (sin(a) + 0.25 * sin(2 * a) + 0.12 * sin(3 * a)) * exp(-1.75 * t) * Math.min(1, t * 90)
    })
    const keys = wave(3, (t) => {
      const a = 2 * PI * 220 * t
      return (
        (sin(a + 0.34 * exp(-5 * t) * sin(2 * a)) + 0.28 * sin(a * 1.003) + 0.1 * sin(a * 2.002)) *
        exp(-(id === 1 ? 3.2 : 1.6) * t) *
        Math.min(1, t * 75)
      )
    })
    const lead = wave(3, (t) => {
      const a = 2 * PI * 440 * t + 0.095 * sin(2 * PI * 4 * t)
      const tone =
        id === 0
          ? sin(a) + 0.31 * sin(2 * a) * exp(-3 * t) + 0.12 * sin(4 * a) * exp(-6 * t)
          : id === 1
            ? sin(a + 0.9 * exp(-6 * t) * sin(2 * a)) + 0.16 * sin(3 * a)
            : sin(a) + 0.39 * sin(a * 1.005) + 0.06 * sin(2 * a)
      return tone * exp(-(id === 2 ? 1.7 : 3.6) * t) * Math.min(1, t * (id === 2 ? 12 : 120))
    })
    function hit(buffer, at, gain, length, semitones = 0, channel = 1) {
      const rate = 2 ** (semitones / 12),
        start = Math.round(at * sampleRate)
      const end = Math.min(
        Math.floor(length * sampleRate),
        left.length - start,
        Math.floor((buffer.length - 1) / rate),
      )
      const gainL = channel === 2 ? 0.62 : 1,
        gainR = channel === 0 ? 0.62 : 1
      const fade = end * 0.22
      for (let i = 0; i < end; i++) {
        const x = i * rate,
          j = Math.floor(x)
        const sample = buffer[j] + (buffer[j + 1] - buffer[j]) * (x - j)
        const value = sample * gain * Math.min(1, (end - i) / fade)
        left[start + i] += value * gainL
        right[start + i] += value * gainR
      }
    }
    const bars = Math.round(duration / beat / 4)
    for (let bar = 0; bar < bars; bar++) {
      const [root, ...chord] = song.chords[bar % song.chords.length]
      const time = (step) => beat * (bar * 4 + step / 4 + (step % 4 === 2 ? song.swing / 2 : 0))
      const sparse = bar === 0 || bar === bars - 1 || bar === 8
      if (!sparse) {
        song.kick.forEach((step) => hit(kick, time(step), step ? 0.33 : 0.4, 0.45))
        song.snare.forEach((step) => hit(snare, time(step) + 0.017, 0.135, 0.23))
        for (let step = 0; step < 16; step += 2)
          hit(hat, time(step), 0.035 + random() * 0.017 + (step % 4 ? 0.02 : 0), 0.13, random() * 3, 2)
        if (bar % 4 === 3) {
          hit(snare, time(14), 0.045, 0.15, -2)
          hit(hat, time(15), 0.044, 0.12, 3, 0)
        } else if (bar % 2) hit(kick, time(14), 0.18, 0.28)
      }
      const bassSteps = sparse ? [0] : song.bassAt
      bassSteps.forEach((step, i) => {
        const next = bassSteps[i + 1] ?? 16
        const pitch = root + (i === 1 ? 7 : i === 3 ? 12 : 0)
        hit(bass, time(step), 0.22, (next - step) * beat * 0.235, pitch - 33)
      })
      const steps = sparse ? [0] : song.chordsAt
      steps.forEach((step, i) => {
        chord.forEach((pitch, n) => {
          const length = ((steps[i + 1] ?? 16) - step) * beat * 0.245
          hit(
            keys,
            time(step) + n * 0.013,
            0.068 * (1 - random() * 0.16),
            length,
            pitch - 57,
            n % 2 ? 0 : 2,
          )
        })
      })
      if (bar > 0 && bar < bars - 1 && bar !== 8) {
        song.melody[bar % 8].forEach((pitch, i, phrase) => {
          if (!pitch) return
          const at = time(i * 2) + 0.024,
            length = beat * (phrase[i + 1] ? 0.48 : 1.26)
          hit(lead, at, 0.126, length, pitch - 69)
          hit(lead, at + beat * 0.75, 0.027, length, pitch - 69, 0)
          hit(lead, at + beat * 1.5, 0.01, length, pitch - 69, 2)
        })
      }
      if (bar % 5 === 4 && window.scheduler?.yield) await window.scheduler.yield()
    }
    // Saída suave no fim do arranjo, com margem para os ataques da bateria.
    for (let side = 0; side < 2; side++) {
      const data = result.getChannelData(side)
      for (let i = 0; i < data.length; i++)
        data[i] = Math.tanh(data[i] * 1.23) * Math.min(1, (data.length - i) / sampleRate / 0.8)
    }
    return result
  }

  const initial = (room) => ({
    current: room === '2' ? 0 : null,
    queue: room === '2' ? [1, 2] : [],
    history: [],
    playing: false,
    repeat: 'off',
    position: 0,
    at: 0,
  })
  function skip(s, index = 0) {
    const rotated = s.repeat === 'all'
    if (rotated) s.queue.push(s.current)
    if (s.queue.length) {
      s.history.push({ id: s.current, rotated })
      if (s.history.length > 64) s.history.shift()
      s.current = s.queue.splice(index, 1)[0]
      s.position = 0
    } else {
      s.playing = false
      s.position = catalog[s.current].duration
    }
  }
  // A passagem de faixa depende do instante compartilhado. Continua correta
  // mesmo que o navegador suspenda os temporizadores de uma aba em segundo plano.
  function advance(state, now) {
    const s = { ...state, queue: [...state.queue], history: [...(state.history ?? [])], at: now }
    if (!s.playing || s.current === null) return s
    let elapsed = s.position + Math.max(0, now - state.at) / 1000
    if (s.repeat === 'one') elapsed %= catalog[s.current].duration
    if (s.repeat === 'all') {
      const cycle = s.queue.reduce((sum, id) => sum + catalog[id].duration, catalog[s.current].duration)
      // Mantém a volta mais recente no histórico para quem chega depois.
      if (elapsed >= cycle) elapsed = cycle + (elapsed % cycle)
    }
    while (elapsed >= catalog[s.current].duration) {
      elapsed -= catalog[s.current].duration
      skip(s)
      if (!s.playing) return s
    }
    s.position = elapsed
    return s
  }

  function apply(state, { action, value, at }) {
    const s = advance(state, at)
    if (action === 'stop') return initial('')
    if (action === 'add' && catalog[value] && Number.isInteger(value)) {
      if (s.current === null) s.current = value
      else s.queue.push(value)
    }
    if (action === 'repeat' && ['one', 'all', 'off'].includes(value)) s.repeat = value
    if (s.current === null) return s
    if (action === 'play') {
      if (s.position >= catalog[s.current].duration) s.position = 0
      s.playing = true
    }
    if (action === 'pause') s.playing = false
    if (action === 'skip') skip(s)
    if (action === 'previous') {
      const last = s.history.pop()
      if (last) {
        // Repetir a fila já devolveu a faixa anterior ao fim da lista.
        if (last.rotated && s.queue.at(-1) === last.id) s.queue.pop()
        s.queue.unshift(s.current)
        s.current = last.id
      }
      s.position = 0
    }
    if (action === 'seek' && Number.isFinite(value))
      s.position = Math.max(0, Math.min(value, catalog[s.current].duration))
    if (Number.isInteger(value) && value >= 0 && value < s.queue.length) {
      if (action === 'next') s.queue.unshift(...s.queue.splice(value, 1))
      if (action === 'remove') s.queue.splice(value, 1)
      if (action === 'select') {
        skip(s, value)
        s.playing = true
      }
    }
    return s
  }

  window.KallRadio = function (onChange = () => {}) {
    const channelName = 'ford-kall:turmas:radio-v1'
    const prefix = channelName + ':room:'
    const tab = Math.random().toString(36).slice(2)
    const rooms = new Map(),
      peers = new Map(),
      audio = new Map()
    let active = null,
      level = 64,
      error = '',
      disposed = false
    let channel, context, master, voice
    const notify = (room) => {
      if (!disposed && room !== null) onChange(room)
    }
    function storage(room) {
      try {
        return JSON.parse(localStorage.getItem(prefix + room))
      } catch {
        return null
      }
    }
    function send(data) {
      const message = { ...data, tab, room: active, at: Date.now() }
      if (channel) channel.postMessage(message)
      else {
        try {
          localStorage.setItem(channelName, JSON.stringify(message))
          localStorage.removeItem(channelName)
        } catch {
          /* A aba ainda funciona sem armazenamento. */
        }
      }
    }

    // Mantém uma janela curta de comandos para juntar edições concorrentes.
    // Duas inclusões simultâneas sobrevivem em ordem determinística nas duas abas.
    function merge(room, incoming, broadcast = false, restoring = false) {
      const saved = rooms.get(room)
      if (!incoming?.base || !Array.isArray(incoming.events)) return
      const base = saved && saved.cut >= incoming.cut ? saved : incoming
      const events = new Map()
      for (const event of [...(saved?.events ?? []), ...incoming.events]) {
        if (event.id > base.cut) events.set(event.id, event)
      }
      const list = [...events.values()].sort((a, b) => (a.id < b.id ? -1 : 1))
      if (saved && saved.cut === base.cut && list.length === saved.events.length) return
      const entry = { base: base.base, cut: base.cut, events: list }
      if (list.length > 64) {
        const older = list.splice(0, 32)
        entry.base = older.reduce(apply, entry.base)
        entry.cut = older.at(-1).id
      }
      const state = list.reduce(apply, entry.base)
      const previous = saved?.mark
      rooms.set(room, { ...entry, state, mark: previous })
      if (broadcast || events.size > incoming.events.length) {
        try {
          localStorage.setItem(prefix + room, JSON.stringify(entry))
        } catch {
          /* Canal local. */
        }
        send({ type: 'change', target: room, entry })
      }
      if (!restoring) refresh(room, true)
    }
    function get(room) {
      if (!rooms.has(room)) {
        const data = storage(room)
        if (data) merge(room, data, false, true)
        if (!rooms.has(room)) {
          const base = initial(room)
          rooms.set(room, { base, cut: '', events: [], state: base })
        }
      }
      return rooms.get(room)
    }
    function control(room, action, value) {
      if (disposed) return
      room = String(room)
      if (action === 'add' && !catalog[value]) return
      get(room)
      merge(room, storage(room))
      const { base, cut, events } = get(room)
      const at = Math.max(Date.now(), (events.at(-1)?.at || 0) + 1)
      const event = { id: at + '-' + tab, action, value, at }
      merge(room, { base, cut, events: [...events, event] }, true)
    }

    function receive(message) {
      if (!message || message.tab === tab || disposed) return
      const { tab: who, room, type, target, entry } = message
      const previous = peers.get(who)?.room ?? null
      if (room === null) peers.delete(who)
      else peers.set(who, { room, at: Date.now() })
      if (type === 'change') merge(target, entry)
      if (type === 'hello') {
        if (active !== null) send({ type: 'here' })
        for (const [key, { base, cut, events }] of rooms) {
          if (cut || events.length) send({ type: 'change', target: key, entry: { base, cut, events } })
        }
      }
      if (previous !== room) {
        notify(previous)
        notify(room)
      }
    }
    function onStorage({ key, newValue }) {
      if (!newValue || !key) return
      try {
        if (key === channelName) receive(JSON.parse(newValue))
        if (key.startsWith(prefix)) merge(key.slice(prefix.length), JSON.parse(newValue))
      } catch {
        /* Ignorar dados que não pertencem a esta versão. */
      }
    }
    try {
      channel = new BroadcastChannel(channelName)
      channel.onmessage = (event) => receive(event.data)
    } catch {
      /* Fallback para eventos de armazenamento entre abas. */
    }
    window.addEventListener('storage', onStorage)

    function read(room) {
      room = String(room)
      const { current, queue, playing, position, repeat } = advance(get(room).state, Date.now())
      let listeners = Number(room === active)
      for (const peer of peers.values()) if (peer.room === room) listeners++
      return {
        current,
        queue,
        playing,
        position,
        repeat,
        listening: room === active,
        volume: level,
        listeners,
        error: room === active || room === failedRoom ? error : '',
      }
    }
    let failedRoom = null
    function stopVoice() {
      if (!voice) return
      const { source, gain } = voice,
        t = context.currentTime
      voice = null
      source.onended = null
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.006)
      source.stop(t + 0.04)
    }
    function fail(room) {
      if (room !== active || disposed) return
      stopVoice()
      active = null
      failedRoom = room
      error = 'Não foi possível iniciar o áudio. Toque em ouvir para tentar de novo.'
      send({ type: 'here' })
      notify(room)
    }
    function load(id) {
      if (audio.has(id)) return audio.get(id)
      audio.set(id, null)
      renderTrack(id, context)
        .then((buffer) => {
          if (disposed) return
          audio.set(id, buffer)
          if (active !== null && read(active).current === id) refresh(active)
        })
        .catch(() => {
          audio.delete(id)
          if (active !== null && read(active).current === id) fail(active)
        })
    }
    function synchronize(room, state) {
      if (room !== active || !context) return
      if (!state.playing || state.current === null) {
        stopVoice()
        return
      }
      const { current, position } = state
      if (state.repeat !== 'one' && state.queue.length && catalog[current].duration - position < 5)
        load(state.queue[0])
      const now = context.currentTime
      if (voice?.id === current && Math.abs(now - voice.started - position) < 0.09) return
      stopVoice()
      const buffer = load(current)
      if (!buffer || context.state !== 'running') return
      const source = context.createBufferSource(),
        gain = context.createGain()
      source.buffer = buffer
      source.connect(gain).connect(master)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(1, now + 0.018)
      voice = { id: current, source, gain, started: now - position }
      source.onended = () => {
        if (voice?.source === source) {
          voice = null
          refresh(room)
        }
      }
      source.start(now, position)
    }
    function refresh(room, changed = false) {
      const entry = get(room),
        state = advance(entry.state, Date.now())
      const mark = [state.current, state.playing, ...state.queue].join('/')
      const transition = entry.mark !== undefined && entry.mark !== mark
      entry.mark = mark
      synchronize(room, state)
      if (changed || transition) notify(room)
    }
    function volume(value) {
      if (!Number.isFinite(value)) return
      level = Math.min(100, Math.max(0, value))
      if (master) master.gain.setTargetAtTime(level / 100, context.currentTime, 0.018)
      notify(active)
    }
    function listen(room) {
      if (disposed) return
      room = String(room)
      if (active !== room) stopVoice()
      const previous = active
      active = room
      error = ''
      failedRoom = null
      if (previous !== room) notify(previous)
      try {
        // Único gesto que cria ou retoma a saída de som nesta aba.
        if (!context) {
          const Audio = window.AudioContext || window.webkitAudioContext
          context = new Audio()
          master = context.createGain()
          master.gain.value = level / 100
          master.connect(context.destination)
          context.onstatechange = () => {
            if (active !== null) refresh(active)
          }
        }
        context
          .resume()
          .then(() => {
            if (!disposed && active === room) refresh(room)
          })
          .catch(() => fail(room))
        send({ type: 'here' })
        refresh(room, true)
      } catch {
        fail(room)
      }
    }
    function leave() {
      if (active === null) return
      const room = active
      stopVoice()
      active = null
      send({ type: 'here' })
      notify(room)
    }
    function check() {
      if (disposed) return
      for (const room of rooms.keys()) refresh(room)
    }
    const timer = setInterval(check, 400)
    const presence = setInterval(() => {
      if (active !== null) send({ type: 'here' })
      for (const [who, peer] of peers) {
        if (Date.now() - peer.at > 65000) {
          peers.delete(who)
          notify(peer.room)
        }
      }
    }, 8000)
    window.addEventListener('focus', check)
    window.addEventListener('pagehide', leave)
    send({ type: 'hello' })
    function dispose() {
      if (disposed) return
      disposed = true
      leave()
      clearInterval(timer)
      clearInterval(presence)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', check)
      window.removeEventListener('pagehide', leave)
      channel?.close()
      context?.close()
      audio.clear()
    }
    return { catalog, read, listen, leave, control, volume, dispose }
  }
})()
