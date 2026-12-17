// Três finais de rodada fictícios. O estado sobrevive à troca de conversa.
;(() => {
  const art = 'cartas/'
  const button = (move, text, variant = '', attrs = '') =>
    `<button type="button" data-move="${move}" class="cl-${variant || 'action'}" ${attrs}>${text}</button>`
  const caption = (tag, title, hint) => `
    <div class="cl-caption" role="status">
      <span class="cl-tag">${tag}</span><h2>${title}</h2><p>${hint}</p>
    </div>`
  const actions = (...items) => `<div class="cl-actions">${items.join('')}</div>`

  // Emblemas e horizonte vetoriais da mesa de ODIN.
  const emblems = {
    sol: '<path d="M50 2 56 20 68 8 66 29 90 20 77 40 98 50 77 60 90 80 66 71 68 92 56 80 50 98 44 80 32 92 34 71 10 80 23 60 2 50 23 40 10 20 34 29 32 8 44 20Z"/><circle cx="50" cy="50" r="23" fill="var(--cl-card)"/><circle cx="50" cy="50" r="18"/>',
    folha:
      '<path d="M48 94C14 73 24 35 51 4q33 40-3 90ZM33 94Q0 85 7 38q11 4 16 17-4 21 10 39Zm30 0q36-8 31-56-14 6-20 18 1 22-11 38Z"/><path d="m49 32 1 61m-1-27L38 52m11 3 12-14" fill="none" stroke="var(--cl-card)" stroke-width="3"/>',
    maré: '<path d="M4 63C24 55 21 15 62 19Q83 19 90 46C75 31 53 37 58 55Q61 66 77 57C67 77 51 75 40 67Q32 60 14 69ZM9 76q17-12 32-1t55-11Q67 99 41 84 32 76 9 82Z"/>',
  }
  const odinCard = ([n, suit]) => `
    <span class="cl-rune cl-${suit === 'maré' ? 'tide' : suit}" aria-label="${n} de ${suit}">
      <b>${n}</b><svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${emblems[suit]}</svg>
      <i>${suit}</i><b>${n}</b>
    </span>`
  const peaks = `<svg class="cl-peaks" viewBox="0 0 900 460" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#2e6481" d="M0 176 81 130 164 199 201 179 317 233 478 252 523 215 614 175 678 201 778 100 865 163 900 141V460H0Z"/>
    <path fill="#c2edf3" opacity=".67" d="M41 153 81 130 143 182 83 154 74 164 77 147ZM717 161 778 100 836 142 779 122 784 145 758 134 748 155 746 144ZM564 197 614 175 662 195 614 187 604 197 598 190Z"/>
    <path fill="#164563" d="M0 177 66 230 123 206 295 273 492 318 628 226 657 242 797 161 900 219V460H0Z"/>
    <path fill="#102e48" d="M0 184 115 242 183 230 312 274 448 301 623 277 708 218 789 220 900 163V460H0Z"/>
    <path fill="#091d32" d="M0 232 150 274 230 317 526 362 748 286 900 205V460H0Z"/>
    ${Array.from({ length: 40 }, (_, i) => {
      const x = i * 24
      return `<path fill="#091d32" transform="translate(${x} ${235 + Math.sin(i * 4) * 12 + Math.sin(x / 286) * 141}) scale(${0.4 + ((i * 13) % 10) / 10})" d="M0-87 13-43 7-47 20-22 10-26 24 8H-24L-10-26-20-22-7-47-13-43Z"/>`
    }).join('')}
  </svg>`

  function odin({ d, friend, hero, spectating, result, showResult, ic, portrait, opponent }) {
    const desk = [
      [5, 'maré'],
      [5, 'folha'],
    ]
    d.hand ??= [
      [8, 'sol'],
      [5, 'sol'],
      [8, 'folha'],
    ]
    d.selected ??= []
    const picked = d.selected.map((i) => d.hand[i]).sort((a, b) => b[0] - a[0])
    const total = picked.map((card) => card[0]).join('')
    const pair = picked.length === 2 && (picked[0][1] === picked[1][1] || picked[0][0] === picked[1][0])
    const opening = d.step === 'open'
    const valid = opening ? pair || picked.length === 1 : pair && Number(total) > 55
    const taking = d.step === 'take'
    const cards = d.final || (opening ? d.played : desk)
    const row = `<div class="cl-row cl-desk">${cards
      .map((c, i) =>
        taking && !spectating
          ? button('take-' + i, odinCard(c), 'draw', `aria-label="Pegar ${c.join(' de ')}"`)
          : odinCard(c),
      )
      .join('')}</div>`
    const hand = `<div class="cl-row cl-hand">${d.hand
      .map((c, i) =>
        spectating
          ? '<span class="cl-rune cl-back" aria-hidden="true">✦</span>'
          : button(
              'pick-' + i,
              odinCard(c),
              'draw',
              `aria-label="Selecionar ${c.join(' de ')}" aria-pressed="${d.selected.includes(i)}" ${taking ? 'disabled' : ''}`,
            ),
      )
      .join('')}</div>`
    const move = (m) => {
      if (m.startsWith('pick-')) {
        const i = Number(m.slice(5))
        d.selected = d.selected.includes(i)
          ? d.selected.filter((n) => n !== i)
          : [...d.selected, i].slice(-2)
      } else if ((m === 'play' && valid && !opening) || m === 'cover') {
        const indices = spectating ? [0, 2] : d.selected
        d.played = indices.map((i) => d.hand[i]).sort((a, b) => b[0] - a[0])
        d.hand = d.hand.filter((_, i) => !indices.includes(i))
        d.selected = []
        d.step = 'take'
      } else if (m.startsWith('take-')) {
        d.hand.push(desk[Number(m.slice(5))])
        d.step = 'open'
      } else if (m === 'pass' || (opening && (m === 'play' || m === 'watch'))) {
        const canClose = d.hand[0][1] === d.hand[1][1] || d.hand[0][0] === d.hand[1][0]
        const victory = m !== 'pass' && (pair || (spectating && canClose))
        d.final = victory ? d.hand : [[9, 'maré']]
        result(
          victory,
          victory ? 'esvaziou a mão!' : 'fechou com o 9!',
          victory
            ? 'As duas últimas cartas combinavam. Zero pontos de penalidade.'
            : m === 'pass'
              ? 'A mesa passou e a última carta saiu na abertura.'
              : 'O 9 de maré cobriu a carta de abertura e encerrou a mão.',
        )
      }
    }
    const tag = spectating ? 'Vez de ' + hero : 'Sua vez'
    let title = spectating ? hero + ' precisa superar 55' : 'Supere 55 com duas cartas'
    let text = 'Combine cartas da mesma cor ou do mesmo número.'
    if (taking) {
      title = spectating
        ? hero + ' jogou ' + d.played.map((c) => c[0]).join('')
        : 'Pegue uma carta da mesa'
      text = spectating
        ? 'Uma das cartas anteriores vai para a mão.'
        : 'Você jogou ' + d.played.map((c) => c[0]).join('') + '. Escolha um dos dois 5 acima.'
    } else if (opening) {
      title = 'A mesa passou!'
      text = spectating
        ? hero + ' abre a última disputa.'
        : 'Abra com uma carta ou use as duas se combinarem.'
    }
    if (!spectating && !taking && picked.length === 2 && !pair)
      text = opening
        ? 'As cartas são diferentes. Abra com uma só.'
        : 'Use a mesma cor ou o mesmo número.'
    return {
      theme: 'odin',
      move,
      content:
        peaks +
        `<div class="cl-medal">${d.final ? ic('cards', 16) + ' Fim da mão' : opening ? 'Última jogada' : portrait(opponent, 20) + friend + ' jogou · resta 1 carta'} </div>` +
        row +
        (d.final
          ? showResult()
          : caption(tag, title, text) +
            hand +
            (spectating
              ? actions(
                  button(
                    opening ? 'watch' : taking ? 'take-1' : 'cover',
                    'Próxima jogada ' + ic('arrow', 16),
                  ),
                )
              : taking
                ? ''
                : actions(
                    opening ? '' : button('pass', 'Passar', 'muted'),
                    button(
                      'play',
                      (opening ? 'Abrir' : 'Jogar') + (valid ? ' · ' + total : ''),
                      '',
                      valid ? '' : 'disabled',
                    ),
                  ))),
    }
  }

  const roles = { captain: 'Capitão', ambassador: 'Embaixador', duke: 'Duque', assassin: 'Assassino' }
  const coin = '<span class="cl-coin" aria-hidden="true">✦</span>'
  const courtCard = (role, label, player, coins) => `
    <div class="cl-noble">
      <span class="cl-balance">${player} ${coin} ${coins}</span>
      <div class="cl-portrait ${!role ? 'cl-sealed' : ''}">
        ${role ? `<img src="${art}coup/${role}.webp" alt=""><b>${roles[role]}</b>` : '<span aria-hidden="true">♛</span>'}
      </div><span class="cl-legend">${label}</span>
    </div>`
  function coup({ d, friend, hero, spectating, result, showResult, ic }) {
    d.coins ??= [7, 5]
    const turn = d.step === 'turn'
    const bluff = d.step === 'block'
    const move = (m) => {
      if (m === 'block') d.step = 'block'
      if (m === 'back') d.step = 'start'
      if (m === 'challenge') {
        d.reveal = 'duke'
        result(
          true,
          'desmascarou o blefe!',
          friend + ' alegou ter o Capitão, mas revelou o Duque e perdeu a última influência.',
        )
      }
      if (m === 'captain') {
        d.reveal = 'assassin'
        result(
          false,
          'venceu a contestação!',
          'O bloqueio era um blefe. O Assassino foi revelado e a última influência caiu.',
        )
      }
      if (m === 'ambassador' || m === 'accept') {
        d.step = 'turn'
        d.blocked = m === 'ambassador'
        if (!d.blocked) d.coins = [5, 7]
      }
      if (m === 'income') {
        d.coins = [6, 0]
        d.reveal = 'assassin'
        result(
          false,
          'deu o golpe!',
          'Depois da renda, ' +
            friend +
            ' pagou 7 moedas e tirou a última influência de ' +
            (spectating ? hero : 'você') +
            '.',
        )
      }
      if (m === 'coup' || m === 'assassin') {
        d.coins[0] -= m === 'coup' ? 7 : 3
        d.reveal = 'duke'
        result(
          true,
          m === 'coup' ? 'conquistou a corte!' : 'venceu o duelo!',
          friend +
            ' revelou o Duque e perdeu a última influência. Custo da ação de ' +
            (m === 'coup' ? 7 : 3) +
            ' moedas.',
        )
      }
    }
    const opposing = d.reveal === 'duke' ? 'duke' : turn || d.reveal ? null : 'captain'
    const ally = spectating ? null : 'assassin'
    const tableau = `
      <div class="cl-row cl-duel">
        ${courtCard(ally, spectating ? 'Carta oculta' : d.reveal === 'assassin' ? 'Revelada' : 'Só você vê', hero, d.coins[0])}
        <div class="cl-vs" aria-hidden="true"><span>✧</span>VS<span>✧</span></div>
        ${courtCard(opposing, d.reveal === 'duke' ? 'Revelada' : opposing ? 'Papel alegado' : 'Carta oculta', friend, d.coins[1])}
      </div>`
    let title = friend + ' quer roubar 2 moedas'
    let text = friend + ' diz ter o Capitão. Se for blefe, uma contestação vence o duelo.'
    let options = actions(
      button('accept', 'Aceitar', 'muted'),
      button('block', 'Bloquear', 'muted'),
      button('challenge', 'Contestar'),
    )
    if (bluff) {
      title = 'Com qual papel você blefa?'
      text = 'Se ' + friend + ' contestar seu bloqueio, você perde a última influência.'
      options = actions(
        button('back', 'Voltar', 'muted'),
        button('captain', 'Capitão'),
        button('ambassador', 'Embaixador'),
      )
    } else if (turn) {
      title = d.blocked ? friend + ' aceitou seu bloqueio' : friend + ' levou 2 moedas'
      text = d.blocked
        ? 'Agora você pode pagar pelo golpe. Ele não pode ser bloqueado.'
        : 'É sua vez. Com 7 moedas, ' + friend + ' pode dar um golpe no próximo turno.'
      options = actions(
        d.blocked
          ? button('coup', 'Golpe · 7 ' + coin)
          : button('income', 'Renda · +1 ' + coin, 'muted'),
        button('assassin', 'Assassinar · 3 ' + coin),
      )
    }
    if (spectating) {
      title = turn ? 'Vez de ' + hero : friend + ' tenta roubar 2 moedas'
      text = turn
        ? 'Resta uma influência para cada pessoa.'
        : hero + ' precisa decidir se acredita no Capitão.'
      options = actions(
        button(turn ? 'assassin' : 'challenge', 'Ver reação de ' + hero + ic('arrow', 15)),
      )
    }
    return {
      theme: 'coup',
      move,
      content:
        '<div class="cl-crest" aria-hidden="true">♛</div>' +
        tableau +
        (d.outcome
          ? showResult()
          : caption(turn && !spectating ? 'Sua vez' : 'Duelo final · 1 influência cada', title, text) +
            options),
    }
  }

  const fruit = {
    peek: ['spyglass', 'Ver o futuro', '#9fdafa'],
    gift: ['kiwi-gift', 'Favor', '#f5be80'],
    skip: ['skip-nap', 'Pular', '#d9c0ff'],
    leaf: ['leaf-helmet', 'Folha-Segura', '#c0f284'],
    burst: ['kiwi-burst', 'Kiwi Explosivo', '#ff884a'],
    mix: ['shuffle', 'Embaralhar', '#ffadc6'],
    attack: ['double-turn', 'Ataque', '#ffce42'],
  }
  const kiwiCard = (id, i = 0) => {
    const [file, title, color] = fruit[id]
    return `<span class="cl-fruit" style="--cl-fruit:${color};--cl-tilt:${i}deg"><img src="${art}exploding-kiwi/${file}.webp" alt=""><b>${title}</b></span>`
  }
  function kiwi({ d, friend, hero, spectating, result, showResult, ic }) {
    d.deck ??= ['burst', 'gift', 'mix']
    d.hand ??= ['peek', 'skip', 'leaf']
    const discard = (card) => {
      d.hand = d.hand.filter((id) => id !== card)
      d.last = card
      d.card = ''
    }
    const buy = (mine) => {
      const next = d.deck.shift()
      if (next === 'burst') {
        if (mine && d.hand.includes('leaf')) {
          d.step = 'defend'
          d.card = 'leaf'
        } else {
          const victim = mine ? (spectating ? hero : 'Você') : friend
          result(!mine, 'sobreviveu!', victim + ' comprou o Kiwi Explosivo sem uma Folha-Segura.')
        }
      } else if (!mine) {
        d.step = 'start'
        d.note = friend + ' comprou uma carta e passou a vez.'
      } else {
        // Só resta uma compra segura neste recorte. A última vai para o rival.
        buy(false)
      }
    }
    const move = (m) => {
      if (m === 'watch') {
        d.step = 'watch'
        d.last = 'leaf'
      } else if (m === 'reveal') {
        result(true, 'sobreviveu!', friend + ' comprou o Kiwi Explosivo e ficou sem defesa.')
      } else if (m === 'buy' || m === 'buy-pack') {
        d.card = ''
        buy(true)
      } else if (m.startsWith('card-')) {
        const id = m.slice(5)
        d.card = d.card === id ? '' : id
      } else if (m === 'peek') {
        discard(m)
        d.step = 'peek'
      } else if (m === 'return') {
        d.note = 'A ordem do monte continua igual.'
        d.step = 'start'
      } else if (m === 'skip') {
        discard(m)
        buy(false)
      } else if (m === 'defend') {
        discard('leaf')
        d.step = 'place'
      } else if (m.startsWith('put-')) {
        d.deck.splice(Number(m.slice(4)), 0, 'burst')
        buy(false)
      }
    }
    const future = d.step === 'peek'
    const place = d.step === 'place'
    const danger = d.step === 'defend'
    let title = 'Vai arriscar a compra?'
    let hint = !d.hand.length
      ? 'Sua mão está vazia. Compre do monte.'
      : d.note || 'Selecione uma carta da mão ou compre do monte.'
    let tag = 'Sua vez · contra ' + friend
    const pack = `<span class="cl-pack">${ic('fruit', 50)}<b>KIWI</b></span>`
    let cards = `<div class="cl-row cl-piles">
      <div>${spectating ? pack : button('buy-pack', pack, 'draw', 'aria-label="Comprar do monte"')}<i>Monte · ${d.deck.length}</i></div>
      <div>${kiwiCard(d.last || 'attack', 6)}<i>Descarte</i></div></div>`
    let hand = ''
    let options = ''
    if (d.outcome) {
      cards = `<div class="cl-row cl-burst">${kiwiCard('burst', -6)}</div>`
    } else if (spectating) {
      tag = 'Duelo final'
      title = d.step === 'watch' ? hero + ' usou a defesa' : hero + ' vai comprar'
      hint = d.step === 'watch' ? 'Agora é a vez de ' + friend + '.' : 'Só restam duas pessoas na mesa.'
      options = actions(
        button(d.step === 'watch' ? 'reveal' : 'watch', 'Próxima jogada ' + ic('arrow', 16)),
      )
    } else if (future) {
      tag = 'Só você vê'
      title = 'O futuro do monte'
      hint = 'A primeira carta à esquerda é a próxima compra.'
      cards = `<div class="cl-row cl-peek">${d.deck.map((id) => kiwiCard(id)).join('')}</div>`
      options = actions(button('return', 'Voltar à mão'))
    } else if (danger || place) {
      tag = danger ? 'Você comprou' : 'Defesa usada'
      title = danger ? 'Kiwi Explosivo!' : 'Onde esconder o Kiwi?'
      hint = danger ? 'Use a Folha-Segura para continuar na mesa.' : friend + ' vai comprar em seguida.'
      cards = `<div class="cl-row cl-burst">${kiwiCard('burst', -6)}${danger ? kiwiCard('leaf', 6) : ''}</div>`
      options = danger
        ? actions(button('defend', 'Usar Folha-Segura'))
        : actions(button('put-0', 'No topo'), button('put-1', 'No meio'), button('put-2', 'No fundo'))
    } else {
      if (d.card === 'peek') hint = 'Espie as próximas cartas em segredo. Sua vez continua.'
      if (d.card === 'skip') hint = 'Passe a compra para ' + friend + '.'
      if (d.card === 'leaf') hint = 'Guarde a defesa para quando comprar um Kiwi Explosivo.'
      hand = `<div class="cl-row cl-hand">${d.hand.map((id, i) => button('card-' + id, kiwiCard(id, (i - (d.hand.length - 1) / 2) * 6), 'draw', `aria-pressed="${d.card === id}"`)).join('')}</div>`
      options = actions(
        button('buy', 'Comprar', d.card && d.card !== 'leaf' ? 'muted' : ''),
        d.card && d.card !== 'leaf' ? button(d.card, 'Jogar · ' + fruit[d.card][1]) : '',
      )
    }
    return {
      theme: 'kiwi',
      move,
      content: cards + (d.outcome ? showResult() : caption(tag, title, hint) + hand + options),
    }
  }

  window.KallClas = ({ g, me, remote, portrait, ic, clean, finish, repaint }) => {
    const spectating = !g.players.includes(me)
    const lead = spectating ? g.players[0] : me
    const hero = clean(remote(lead))
    const opponent = g.players.find((id) => id !== lead)
    const friend = clean(remote(opponent))
    const d = (g.demo.clas ??= { step: 'start' })
    const result = (victory, label, detail) => {
      d.outcome = { title: (victory ? hero : friend) + ' ' + label, detail, won: victory && !spectating }
    }
    const showResult = () =>
      caption('Fim da rodada', d.outcome.title, d.outcome.detail) +
      actions(button('score', 'Ver resultado ' + ic('arrow', 16)))
    const render = { 0: odin, 4: coup, 6: kiwi }[g.index]
    const { theme, content, move } = render({
      d,
      hero,
      friend,
      spectating,
      result,
      showResult,
      ic,
      portrait,
      opponent,
    })
    return {
      html: `<section class="clas cl-${theme}">${content}</section>`,
      mount(node) {
        node.querySelector('.clas').addEventListener('click', (event) => {
          const target = event.target.closest('button[data-move]')
          if (!target || target.disabled) return
          if (target.dataset.move === 'score') return finish(d.outcome)
          move(target.dataset.move)
          repaint()
          if (event.detail === 0) {
            const stage = document.querySelector('#kall-turmas .arena-body .clas')
            const same = stage?.querySelector(`[data-move="${target.dataset.move}"]:enabled`)
            ;(same || stage?.querySelector('button:enabled'))?.focus()
          }
        })
      },
    }
  }
})()
