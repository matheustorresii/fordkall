;(function festaModule() {
  // Prévia de uma rodada local em cada mesa. Só g.demo sobrevive à troca de conversa.
  const move = (action, body, style = 'ft-next', attrs = '') =>
    `<button type="button" data-move="${action}" class="${style}" ${attrs}>${body}</button>`
  const path = (d, fill = 'none') => `<path d="${d}" fill="${fill}"/>`
  const sketch = (body, view = '0 0 24 24') =>
    `<svg aria-hidden="true" viewBox="${view}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${body}</svg>`
  const tools = {
    undo: 'M8 4 2 10l6 6M3 10h11a6 6 0 0 1 0 12h-3',
    clear: 'M2 6h20m-18 0 2 15h12l2-15M9 10v7m6-7v7M8 5V2h8v3',
    rubber: 'm3 13 10-10 8 8-10 10H9l-6-6zM7 10l7 7m-3 4h10',
    up: 'm6 15 6-6 6 6',
    down: 'm6 9 6 6 6-6',
  }
  const tool = (key) => sketch(path(tools[key]))
  const ink = ['#272130', '#df3d35', '#f2a000', '#0b9865', '#3469e1', '#9632cb']
  const inkName = ['Preto', 'Vermelho', 'Amarelo', 'Verde', 'Azul', 'Roxo']
  const palette = ink
    .map((color, i) =>
      move('pen:' + i, `<i style="--dye:${color}"></i>`, 'ft-paint', `aria-label="${inkName[i]}"`),
    )
    .join('')
  const stamp = (ctx) => {
    ctx.save()
    ctx.translate(412, 132)
    ctx.lineWidth = 11
    ctx.strokeStyle = ink[0]
    const shape = (d, color) => {
      const p = new Path2D(d)
      if (color) {
        ctx.fillStyle = color
        ctx.fill(p)
      }
      ctx.stroke(p)
    }
    shape('M-40 125 96 406 221 133Z', '#ffb948')
    shape('M12 183 131 308 M67 180 159 258 M159 182 52 304 M112 184 28 261')
    shape(
      'M-48 132 C-60 -81 236 -51 226 146 C258 189 189 217 162 181 C144 218 79 214 71 178 C45 218 -10 206 -11 178 C-56 209 -88 143 -48 132Z',
      '#ff92ae',
    )
    shape(
      'M35 88v12 M129 79v12 M66 118q25 31 46 -1 M-111 32l-25 -22 M-121 75l-43 -3 M287 22l25 -28 M293 63l42 -9',
    )
    ctx.strokeStyle = '#fff9df'
    shape('M-14 85Q-4 42 43 34')
    ctx.restore()
  }

  function drawing({ d, watching, peers, person, ic, finish, repaint }) {
    d.pen ??= 0
    d.thick ??= false
    d.lines ??= watching ? [{ stamp: true }] : []
    const complete = !!d.revealed
    const author = peers.at(-1)
    const guessers = watching ? peers.slice(0, -1) : peers
    const word = 'Sorvete'
    const title = complete
      ? `Era ${word.toLowerCase()}!`
      : watching
        ? `${person(author)} desenha`
        : `Desenhe ${word.toLowerCase()}`
    const tips = ['Um microfone?', 'É de comer?', 'Acertei!']
    const html = `<div class="ft-pad">
      <div class="ft-title"><span class="ft-label">${complete ? 'Palavra revelada' : watching ? 'Na prancheta' : 'Só você vê a palavra'}</span>
        <h2>${title}</h2></div>
      <div class="ft-art">
        <div class="ft-paper">
          <canvas width="1000" height="625" aria-label="Folha de desenho. Use o mouse ou o dedo para traçar."></canvas>
          <span class="ft-blank">Rabisque aqui</span>
        </div>
        ${
          watching || complete
            ? ''
            : `<div class="ft-palette">${palette}
          ${move('pen:6', tool('rubber'), 'ft-paint', 'aria-label="Borracha"')}
          ${move('weight', '<i></i>', 'ft-weight', 'aria-label="Traço grosso"')}
          ${move('undo', tool('undo'), 'ft-utility', 'aria-label="Desfazer"')}
          ${move('clear', tool('clear'), 'ft-utility', 'aria-label="Limpar folha"')}</div>`
        }
      </div>
      <div class="ft-guesses">
        <span class="ft-label">Palpites da turma</span>
        <div role="status" class="ft-quotes"></div>
        ${watching || complete ? '' : move('stamp', 'Usar desenho de exemplo', 'ft-alt')}
        ${move(complete ? 'result' : 'reveal', complete ? 'Ver resultado' : 'Revelar palavra')}
      </div>
    </div>`
    return {
      html,
      bind(el) {
        const canvas = el.querySelector('canvas')
        const ctx = canvas.getContext('2d')
        ctx.lineJoin = ctx.lineCap = 'round'
        const segment = (stroke, a, b) => {
          ctx.globalCompositeOperation = stroke.pen === 6 ? 'destination-out' : 'source-over'
          ctx.strokeStyle = ink[stroke.pen] || ink[0]
          ctx.lineWidth = stroke.pen === 6 ? 55 : stroke.width
          ctx.beginPath()
          ctx.moveTo(a[0], a[1])
          ctx.lineTo(b[0], b[1])
          ctx.stroke()
          ctx.globalCompositeOperation = 'source-over'
        }
        function update(redraw = true) {
          const n = d.lines.findLastIndex((line) => line.clear) + 1
          const lines = d.lines.slice(n)
          if (redraw) {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            for (const stroke of lines) {
              if (stroke.stamp) stamp(ctx)
              else
                stroke.points.forEach((point, i) =>
                  segment(stroke, stroke.points[i - 1] || point, point),
                )
            }
          }
          const count = lines.filter((line) => line.pen !== 6).length
          el.querySelector('.ft-blank').hidden = count > 0
          const guesses = el.querySelector('.ft-quotes')
          const progress = complete ? 3 : Math.min(2, lines.some((line) => line.stamp) ? 2 : count)
          if (guesses.dataset.count !== String(progress)) {
            guesses.dataset.count = progress
            guesses.innerHTML = progress
              ? tips
                  .slice(0, progress)
                  .map(
                    (tip, i) =>
                      `<div>${person(guessers[i % guessers.length])}<span>${i === 2 ? 'Sorvete! ' + ic('check', 17) : tip}</span></div>`,
                  )
                  .join('')
              : '<p>A turma vai tentar adivinhar o desenho.</p>'
          }
          if (watching || complete) return
          el.querySelectorAll('.ft-paint').forEach((p, i) => p.setAttribute('aria-pressed', i === d.pen))
          el.querySelector('.ft-weight').setAttribute('aria-pressed', d.thick)
          el.querySelector('[data-move=clear]').disabled = !lines.length
          el.querySelector('[data-move=undo]').disabled = !d.lines.length
          el.querySelector('[data-move=reveal]').disabled = !count
          el.querySelector('[data-move=stamp]').hidden = count > 0
        }
        update()
        if (watching || complete) return
        let active
        const point = (e) => {
          const r = canvas.getBoundingClientRect()
          return [
            Math.round(((e.clientX - r.x) * canvas.width) / r.width),
            Math.round(((e.clientY - r.y) * canvas.height) / r.height),
          ]
        }
        canvas.onpointerdown = (e) => {
          if (active || e.button !== 0) return
          canvas.setPointerCapture(e.pointerId)
          const start = point(e)
          active = { pen: d.pen, width: d.thick ? 29 : 10, points: [start] }
          d.lines.push(active)
          segment(active, start, start)
          el.querySelector('.ft-blank').hidden = true
        }
        canvas.onpointermove = (e) => {
          if (!active || !canvas.hasPointerCapture(e.pointerId)) return
          const end = point(e)
          segment(active, active.points.at(-1), end)
          active.points.push(end)
        }
        canvas.onlostpointercapture = () => {
          active = null
          update(false)
        }
        el.querySelector('.ft-pad').addEventListener('click', (e) => {
          const a = e.target.closest('[data-move]')?.dataset.move
          if (!a || active) return
          if (a.startsWith('pen:')) d.pen = Number(a.slice(4))
          if (a === 'weight') d.thick = !d.thick
          if (a === 'undo') d.lines.pop()
          if (a === 'clear') d.lines.push({ clear: true })
          if (a === 'stamp') d.lines.push({ stamp: true })
          if (a === 'stamp' || a === 'undo' || a === 'clear') update()
          else if (a.startsWith('pen:') || a === 'weight') update(false)
        })
      },
      act(action) {
        if (action === 'reveal') {
          d.revealed = true
          repaint()
        }
        if (action === 'result')
          finish({
            title: 'A turma acertou!',
            detail: 'A palavra era sorvete. O desenho ficou na memória da turma.',
            won: true,
          })
      },
    }
  }

  const mask = sketch(
    path(
      'M9 51Q4 38 22 32Q43 29 69 39Q96 26 119 30Q135 32 130 46L115 82Q110 94 90 89L71 80Q67 79 52 88Q26 104 20 82Z',
      '#25203c',
    ) +
      path('M27 53Q48 45 58 63Q38 79 27 53ZM80 62Q87 43 112 50Q101 76 80 62Z', '#fff8d2') +
      path('M40 54v9m54-12v10 M65 99q7 6 15-1 M42 17l-8-10m33 8V3m26 12 10-10'),
    '0 0 138 110',
  )
  function impostor({ d, peers, watching, person, name, clean, finish, repaint, ic }) {
    const suspect = peers[1]
    const tips = [
      'Levo uma canga.',
      'Tem cheiro de cloro.',
      'O vento leva o guarda-sol.',
      'Prefiro na maré baixa.',
      'Dá pra jogar vôlei.',
      'Volto com areia no pé.',
      'Tem onda.',
    ]
    const phase = d.phase || 'card'
    const reveal = !watching && phase === 'card'
    const voting = phase === 'vote'
    const target = d.target
    const candidates = peers
      .map(
        (id, i) =>
          `<button type="button" class="ft-statement" data-move="target:${id}" ${!voting || watching ? 'disabled' : `aria-pressed="${id === target}"`}>
        <span>${person(id)}</span><span>${tips[i % tips.length]}</span>${voting && !watching ? `<i>${target === id ? ic('check', 18) : ''}</i>` : ''}</button>`,
      )
      .join('')
    return {
      html:
        phase === 'card'
          ? `<div class="ft-secret">
        <div class="ft-letter">${mask}<span>${watching ? 'Cartas distribuídas' : 'Sua carta'}</span>
          <strong class="ft-word" aria-live="polite">${watching ? 'Em segredo' : '•••••'}</strong>
        </div>
        <div class="ft-invite"><span class="ft-label">${watching ? 'Na plateia' : 'Apenas para você'}</span>
        <h2>${watching ? 'Quem ficou sem palavra?' : 'Olhe sem dar bandeira.'}</h2>
        <p>${watching ? 'Uma pessoa vai ter que improvisar uma pista.' : 'Memorize a palavra e esconda a carta antes de conversar.'}</p>
        ${reveal ? move('peek', ic('view') + ' Ver minha carta', 'ft-next', 'aria-expanded="false"') : ''}
        ${move('talk', 'Iniciar discussão', reveal ? 'ft-alt' : 'ft-next', reveal && !d.seen ? 'disabled' : '')}</div></div>`
          : `<div class="ft-discuss">
          <div class="ft-title"><span class="ft-label">${voting ? 'Voto secreto' : 'Rodada de pistas'}</span>
          <h2>${voting ? 'Quem é o impostor?' : 'Quem está inventando?'}</h2></div>
          <div class="ft-statements">${candidates}</div>
          ${!watching && !voting ? `<label class="ft-field">Dê uma pista por voz ou escreva aqui<input maxlength="52" placeholder="Sua pista sem dizer a palavra" value="${clean(d.note || '')}"></label>` : ''}
          ${d.note && !watching && voting ? `<p>Sua pista · ${clean(d.note)}</p>` : ''}
          ${
            !voting
              ? move('vote', 'Abrir votação')
              : watching
                ? move('cast', 'Ver votação da turma')
                : move(
                    'cast',
                    target == null ? 'Escolha uma pessoa' : 'Votar em ' + name(target),
                    'ft-next',
                    target == null ? 'disabled' : '',
                  )
          }
        </div>`,
      bind(el) {
        const peek = el.querySelector('[data-move=peek]')
        if (!peek) return
        const word = el.querySelector('.ft-word')
        const role = el.querySelector('.ft-letter > span')
        const hide = () => {
          role.textContent = 'Sua carta'
          word.textContent = '•••••'
          peek.innerHTML = ic('view') + ' Ver minha carta'
          peek.setAttribute('aria-expanded', 'false')
        }
        peek.onclick = () => {
          if (peek.getAttribute('aria-expanded') === 'true') return hide()
          peek.focus({ preventScroll: true })
          d.seen = true
          role.textContent = 'Você é da turma'
          word.textContent = 'Praia'
          peek.textContent = 'Esconder carta'
          peek.setAttribute('aria-expanded', 'true')
          el.querySelector('[data-move=talk]').disabled = false
        }
        peek.onblur = hide
        peek.onkeydown = (e) => {
          if (e.key === 'Escape') hide()
        }
      },
      act(action, id) {
        if (action === 'talk') d.phase = 'talk'
        else if (action === 'vote') d.phase = 'vote'
        else if (action === 'target' && voting && !watching) d.target = id
        else if (action === 'cast' && (watching || target != null)) {
          const caught = watching || target === suspect
          finish({
            title: caught ? 'Impostor descoberto!' : 'O impostor escapou!',
            detail: `${name(suspect)} improvisou a pista do cloro. A palavra da turma era praia.`,
            won: caught,
          })
          return
        } else return
        repaint()
      },
    }
  }

  // Vocabulário do Ford Kall em src/games/codenamesWords.ts. Exemplo já na reta final.
  const words =
    'GATO OURO NEVE LUA PATO TAÇA REDE LAGO FLOR SOPA VELA PIPA SAL CAFÉ SINO NAVE ROSA ARCO CHÁ GEMA GELO BOTA LUPA TREM RAIO'.split(
      ' ',
    )
  const blues = [2, 20],
    red = 8,
    trap = 3
  const markedBlue = [0, 6, 11, 13, 15, 19, 23],
    markedRed = [1, 4, 7, 10, 17, 21, 24]
  function code({ d, peers, person, watching, finish, repaint }) {
    d.guesses ??= []
    const found = d.guesses.filter((i) => blues.includes(i)).length
    const won = found === 2
    const last = d.guesses.at(-1)
    const done = won || (last != null && !blues.includes(last))
    const redFinished = done && !won && last !== trap
    const selected = d.word
    const cards = words
      .map((word, i) => {
        const team = markedBlue.includes(i)
          ? 'blue'
          : markedRed.includes(i) || (i === red && redFinished)
            ? 'red'
            : !d.guesses.includes(i)
              ? ''
              : blues.includes(i)
                ? 'blue'
                : i === trap
                  ? 'trap'
                  : 'neutral'
        const label = { blue: 'azul', red: 'vermelha', trap: 'armadilha', neutral: 'neutra' }[team]
        return move(
          'select:' + i,
          word,
          `ft-code ${team ? 'ft-' + team : ''} ${i === last ? 'ft-last' : ''}`,
          `aria-label="${word}${team ? ', ' + label : ''}" ${team || watching || done ? 'disabled' : `aria-pressed="${i === selected}"`}`,
        )
      })
      .join('')
    const message = done
      ? won
        ? 'A pista “Frio” ligou neve e gelo!'
        : last === trap
          ? 'A Lua era a armadilha. Fim da partida.'
          : last === red
            ? 'Flor era a última palavra vermelha.'
            : `${words[last]} era neutra. O time vermelho acertou Flor na vez seguinte.`
      : last != null
        ? `${words[last]} é azul! Falta uma.`
        : watching
          ? 'A equipe azul está pensando.'
          : 'Encontre as duas palavras azuis.'
    return {
      html: `<div class="ft-mission"><div class="ft-clue">
          <span class="ft-by">${person(peers[0])} <em>deu a pista</em></span>
          <strong>Frio <b>2</b></strong>
          <span class="ft-points"><b>${2 - found} ${found === 1 ? 'azul' : 'azuis'}</b><b>${redFinished ? '0 vermelhas' : '1 vermelha'}</b></span>
        </div>
        <div class="ft-grid" role="group" aria-label="Grade de palavras">${cards}</div>
        <div class="ft-submit">
          <p role="status">${message}</p>
          ${
            done
              ? move('result', 'Ver resultado')
              : watching
                ? move('confirm', 'Ver próxima jogada')
                : move(
                    'confirm',
                    selected == null ? 'Escolha uma palavra' : `Confirmar ${words[selected]}`,
                    'ft-next',
                    selected == null ? 'disabled' : '',
                  )
          }
        </div></div>`,
      act(action, id) {
        if (action === 'select' && !watching && !done) d.word = selected === id ? null : id
        else if (action === 'confirm' && (watching || selected != null) && !done) {
          d.guesses.push(watching ? blues[found] : selected)
          d.word = null
        } else if (action === 'result' && done) {
          finish({
            title: won ? 'Vitória da equipe azul!' : 'Vitória da equipe vermelha!',
            detail: message,
            won,
          })
          return
        } else return
        repaint()
      },
    }
  }

  const examples = [
    [8, 'Pato de borracha'],
    [92, 'Um vulto no quarto'],
    [31, 'Porta rangendo'],
    [76, 'Filme de terror'],
    [19, 'Um trovão'],
    [47, 'Elevador parado'],
    [99, 'Fantasma na cama'],
  ]
  const ghost = sketch(
    path('M7 49V27a22 22 0 1 1 44 0v22q-4 5-11-3-5-5-11 2-6 6-12-1-5-4-10 2Z', '#fffceb') +
      path('M20 23v5m16-5v5m-12 5q4 5 8 0M4 9 1 6m48 1 4-5'),
    '0 0 56 56',
  )
  function scale({ d, peers, person, watching, finish, repaint, clean, ic, me }) {
    const hand = `<div class="ft-title">${ghost}<span class="ft-label">Escala do medo</span><h2>Quanto medo dá?</h2></div>`
    if (!watching && !d.order) {
      return {
        html: `<div class="ft-deal"><div class="ft-private"><span>${ic('lock', 15)} Só você vê</span><strong>64</strong><b>de 100</b></div>
          <div class="ft-invite">${hand}
          <p>De 1, bem tranquilo, a 100, apavorante. Escreva algo que combine com a sua carta.</p>
          <label class="ft-field">Sua pista<input maxlength="40" placeholder="Sem dizer o número" value="${clean(d.note || '')}"></label>
          <p role="alert" class="ft-error"></p>
          ${move('send', 'Enviar pista')}${move('sample', 'Usar pista de exemplo', 'ft-alt')}</div></div>`,
        bind(el) {
          const input = el.querySelector('input')
          const error = el.querySelector('.ft-error')
          el.querySelector('[data-move=sample]').onclick = () => {
            d.note = input.value = 'Passos no sótão'
            error.textContent = ''
            input.focus()
          }
          el.querySelector('[data-move=send]').onclick = () => {
            d.note = input.value.trim()
            if (!d.note || /\d/.test(d.note)) {
              error.textContent = 'Escreva uma pista sem números.'
              input.focus()
              return
            }
            d.order = [me, ...peers]
            repaint()
          }
          input.onkeydown = (e) => {
            if (e.key === 'Enter' && !e.isComposing) el.querySelector('[data-move=send]').click()
          }
        },
      }
    }
    d.order ??= [...peers]
    const card = (id) => (id === me ? [64, d.note] : examples[peers.indexOf(id) % examples.length])
    const values = d.order.map((id) => card(id)[0])
    const index = d.order.indexOf(d.picked)
    const mistake = values.findIndex((n, i) => n < values[i - 1])
    const ok = mistake === -1
    const reversed = d.revealed && !ok
    const detail = ok
      ? 'A turma acertou a ordem de todas as cartas.'
      : `A carta ${values[mistake]} deveria vir antes da ${values[mistake - 1]}.`
    const cards = d.order
      .map((id, i) =>
        move(
          `pick:${id}`,
          `<b>${d.revealed ? values[i] : i + 1}</b><span>${person(id)}<strong>${clean(card(id)[1])}</strong></span>
        ${!watching && !d.revealed ? '<i>' + (i === index ? ic('check') : '') + '</i>' : ''}`,
          'ft-note' + (reversed && [mistake - 1, mistake].includes(i) ? ' ft-wrong' : ''),
          d.revealed || watching ? 'disabled' : `aria-pressed="${i === index}"`,
        ),
      )
      .join('')
    return {
      html: `<div class="ft-sort">${hand}
        <div class="ft-ruler"><b>1 · Tranquilo</b><i></i><b>100 · Apavorante</b></div>
        <div class="ft-notes">${cards}</div>
        <p role="status">${
          d.revealed
            ? detail
            : watching
              ? 'A turma está colocando as pistas em ordem.'
              : 'Toque em duas pistas para trocá-las ou mova a seleção pelas setas.'
        }</p>
        <div class="ft-controls">
          ${
            !d.revealed && !watching
              ? move(
                  'up',
                  tool('up'),
                  'ft-step',
                  `aria-label="Mover para cima" ${index < 1 ? 'disabled' : ''}`,
                ) +
                move(
                  'down',
                  tool('down'),
                  'ft-step',
                  `aria-label="Mover para baixo" ${index < 0 || index >= d.order.length - 1 ? 'disabled' : ''}`,
                )
              : ''
          }
          ${d.revealed ? move('result', 'Ver resultado') : move('reveal', watching ? 'Ver revelação' : 'Revelar cartas')}
        </div></div>`,
      act(action, id) {
        const swap = (n) => {
          if (index < 0 || n < 0 || n >= d.order.length) return
          const previous = d.order[index]
          d.order[index] = d.order[n]
          d.order[n] = previous
        }
        if (action === 'result') {
          finish({ title: ok ? 'Todo mundo em sintonia!' : 'Quase lá!', detail, won: ok })
          return
        }
        if (action === 'reveal') {
          if (watching) d.order.sort((a, b) => card(a)[0] - card(b)[0])
          d.revealed = true
        } else if (d.revealed || watching) return
        else if (action === 'pick') {
          if (index < 0) d.picked = id
          else {
            swap(d.order.indexOf(id))
            d.picked = null
          }
        } else if (action === 'up' || action === 'down') swap(index + (action === 'up' ? -1 : 1))
        else return
        repaint()
      },
    }
  }

  const stages = { 1: drawing, 2: impostor, 3: code, 8: scale }
  window.KallFesta = (api) => {
    const { g, me, clean, remote, portrait } = api
    const watching = !g.players.includes(me)
    if (g.demo.watching != null && g.demo.watching !== watching) g.demo = {}
    const d = g.demo
    d.watching = watching
    const name = (id) => clean(remote(id))
    const person = (id) => `<span class="ft-friend">${portrait(id, 26)}${name(id)}</span>`
    const peers = g.players.filter((id) => id !== me)
    const scene = stages[g.index]({ ...api, peers, d, name, person, watching })
    return {
      html: `<section class="festa ft-g${g.index}">${scene.html}</section>`,
      mount(node) {
        const el = node.querySelector('.festa')
        if (!el) return
        scene.bind?.(el)
        if (d.focus) {
          const { move, top } = d.focus
          delete d.focus
          node.scrollTop = top
          const next =
            el.querySelector(`[data-move="${move}"]:enabled`) || el.querySelector('[aria-pressed=true]')
          next?.focus({ preventScroll: true })
          next?.scrollIntoView({ block: 'nearest' })
        }
        el.addEventListener('click', (e) => {
          const button = e.target.closest('[data-move]')
          if (!button || button.disabled) return
          e.stopPropagation()
          const [action, id] = button.dataset.move.split(':')
          if (['pick', 'up', 'down', 'target', 'select'].includes(action)) {
            d.focus = { move: button.dataset.move, top: node.scrollTop }
          }
          scene.act?.(action, Number(id))
        })
        el.addEventListener('input', (e) => {
          e.stopPropagation()
          d.note = e.target.value
        })
      },
    }
  }
})()
