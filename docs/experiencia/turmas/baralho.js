;(() => {
  const action = (move, text, style = '') =>
    `<button type="button" class="deal-action ${style}" data-move="${move}">${text}</button>`
  const suitName = { '♣': 'paus', '♦': 'ouros', '♥': 'copas', '♠': 'espadas' }
  const card = (code, move = '', style = '') => {
    const rank = code[0],
      suit = code[1],
      tag = move ? 'button' : 'span'
    return `<${tag} class="pip ${'♥♦'.includes(suit) ? 'hot' : ''} ${style}" ${move ? `data-move="${move}" type="button"` : ''} aria-label="${rank} de ${suitName[suit]}"><b>${rank}<i>${suit}</i></b><em>${suit}</em><b>${rank}<i>${suit}</i></b></${tag}>`
  }
  const backs = (n) =>
    `<span class="concealed" aria-label="${n} cartas na mão">${'<i></i>'.repeat(n)}</span>`
  function truco({ d, peers, seat, watch, remote, lead, finish }) {
    // O exemplo começa com três cartas na mesa, imediatamente antes da decisão de quem joga.
    const plays = [
      ['K♣', 'A♥', '3♦'],
      ['7♥', '2♦', 'Q♣'],
      ['J♥', 'K♦', '6♠'],
    ]
    const power = (c) =>
      ({ '4♣': 14, '7♥': 13, 'A♠': 12, '7♦': 11 })[c] || '4567QJKA23'.indexOf(c[0]) + 1
    const hand = (d.hand ??= ['7♦', 'Q♠', '4♣'])
    d.points ??= [0, 0]
    const round = (d.round ??= 0)
    const stake = d.raised ? 4 : 2
    const [us, them] = d.points
    const over = us === 2 || them === 2
    const won = us === 2
    const teams = watch ? ['Verdes', 'Laranjas'] : ['Nós', 'Eles']
    const played = [...plays[round], ...(d.played ? [d.played] : [])]
    const high = played.reduce((best, code, i) => (power(code) > power(played[best]) ? i : best), 0)
    const actors = [...peers, lead]
    const caption = d.played
      ? `${remote(actors[high])} levou a ${round + 1}ª vaza`
      : watch
        ? `Vez de ${remote(lead)}`
        : d.raised
          ? 'Aceitaram o truco! Jogue uma carta.'
          : 'Sua vez · Jogue uma carta'
    const score = (label, n, style = '') => `<div class="tr-score ${style}">${label}<b>${n}</b></div>`
    const html = `<div class="deal green">
 <div class="tr-info">${score(teams[0], us)}<span>${round + 1}ª vaza <i>·</i> Vale ${stake}</span>${score(teams[1], them, 'them')}</div>
 <div class="tr-desk">
 <div class="tr-cloth"><div class="tr-stamp">✦</div></div>
 ${peers.map((p, i) => `<div class="tr-seat tr-s${i}">${seat(p, i === 1 ? 'mate' : '')}${backs(2 - round)}</div>`).join('')}
 <div class="tr-cards">${played.map((c, i) => card(c, '', `tr-p${i} ${d.played && i === high ? 'high-card' : ''}`)).join('')}</div>
 </div>
 <div class="tr-self">${seat(lead, 'mate')}<strong role="status">${caption}</strong></div>
 <div class="tr-play">
 ${watch ? backs(hand.length) : `<div class="tr-fan">${hand.map((c, i) => card(c, d.played ? '' : 'card:' + i)).join('')}</div>`}
 ${d.played ? action('continue', over ? 'Ver resultado' : 'Próxima vaza') : watch ? action('card:0', 'Avançar jogada') : !d.raised ? action('raise', 'Pedir truco', 'raise') : ''}
 </div></div>`
    const move = (type, i) => {
      if (type === 'raise') d.raised = true
      if (type === 'card') {
        if (d.played || !hand[i]) return
        d.played = hand.splice(i, 1)[0]
        const winning = [...plays[round], d.played].reduce(
          (best, c, i, a) => (power(c) > power(a[best]) ? i : best),
          0,
        )
        d.points[winning % 2 === 1 ? 0 : 1]++
      }
      if (type === 'continue' && d.played) {
        if (over)
          return finish({
            won,
            title: watch
              ? `${teams[won ? 0 : 1]} venceram!`
              : won
                ? 'A mão é de vocês!'
                : 'Eles levaram a mão',
            detail: `${teams[0]} ${us} × ${them} ${teams[1]} em vazas. ${remote(actors[high])} fechou a mão de ${stake} pontos.`,
          })
        d.round++
        d.played = null
      }
    }
    return { html, move }
  }
  function poker({ d, peers, seat, watch, lead, remote, finish }) {
    const pot = 240 + (d.bet || 0) * 2
    const hand = (cards) => `<div class="pk-cards">${cards.map((c) => card(c)).join('')}</div>`
    const hero = watch ? remote(lead) : 'Você'
    const html = `<div class="deal velvet">
 <div class="pk-top"><b>River</b><span>Texas Hold’em · Última decisão</span></div>
 <div class="pk-rivals">${peers.map((p, i) => `<div>${seat(p)}${i > 0 ? '<span>Desistiu</span>' : d.shown ? hand(['K♣', 'Q♥']) : backs(2)}</div>`).join('')}</div>
 <div class="pk-desk">
 <div class="pk-pot"><i></i><i></i><i></i><b>Pote · ${pot}</b></div>
 ${hand(['A♦', '8♣', '5♥', 'K♠', '8♦'])}
 <span>${d.shown ? 'Dois pares · Ases e oitos' : 'Cartas da mesa'}</span>
 </div>
 <div class="pk-self">${d.shown || !watch ? hand(['A♠', 'J♣']) : backs(2)}
 <div>${seat(lead)}<strong>${d.shown ? `${remote(peers[0])} mostrou reis e oitos` : watch ? 'Decidindo a aposta' : 'Sua vez · 860 fichas'}</strong></div></div>
 <div class="deal-options">${d.shown ? action('score', 'Ver resultado') : watch ? action('bet', 'Revelar cartas') : action('fold', 'Desistir', 'subtle') + action('check', 'Passar', 'subtle') + action('bet', 'Apostar 40')}</div>
 </div>`
    return {
      html,
      move(type) {
        if (type === 'fold')
          return finish({
            won: false,
            title: 'Você desistiu da mão',
            detail: `${remote(peers[0])} ficou com as 240 fichas do pote.`,
          })
        if (type === 'score')
          return finish({
            won: true,
            title: `${hero} ganhou ${pot} fichas!`,
            detail: `Dois pares de ases e oitos venceram os reis e oitos de ${remote(peers[0])}.`,
          })
        d.bet = type === 'bet' ? 40 : 0
        d.shown = true
      },
    }
  }
  function mind({ d, peers, seat, watch, lead, remote, finish, selfCam }) {
    const others = (d.others ??= peers
      .flatMap(
        (_, i) =>
          [
            [12, 58],
            [19, 70],
            [46, 89],
          ][i],
      )
      .sort((a, b) => a - b))
    const hand = (d.hand ??= [34, 81])
    d.lives ??= 2
    d.pile ??= []
    const over = !d.lives || (!hand.length && !others.length)
    const result = d.lives > 0
    const face = (n, move = '') =>
      move
        ? `<button class="mind-card" data-move="${move}" type="button">${n}</button>`
        : `<div class="mind-card">${n}</div>`
    const html = `<div class="deal night">
 <div class="mind-top"><span>Nível 2</span><span aria-label="${d.lives} vidas">${'♥ '.repeat(d.lives)}${'♡ '.repeat(2 - d.lives)}</span></div>
 <div class="mind-peers">${peers.map((p) => seat(p)).join('')}${!watch && selfCam ? seat(lead) : ''}</div>
 <div class="mind-planet"><div class="orbit"></div>${face(d.pile.at(-1) ?? '☾')}</div>
 <div class="mind-text"><h2>${over ? (result ? 'Em sintonia!' : 'Acabaram as vidas') : 'Do menor para o maior'}</h2>
 <p role="status">${d.text || 'Sem falar os números. Jogue ou espere alguém começar.'}</p>
 <div class="mind-steps">${d.pile.map((n) => `<b>${n}</b>`).join('')}</div></div>
 <div class="mind-self">${watch ? seat(lead) : hand.map((n, i) => face(n, !over && !i ? 'place' : '')).join('')}</div>
 <div class="deal-options">${over ? action('score', 'Ver resultado') : watch ? action('auto', 'Avançar jogada') : (others.length ? action('wait', 'Esperar', 'subtle') : '') + (hand.length ? action('place', 'Jogar ' + hand[0]) : '')}</div>
 </div>`
    return {
      html,
      move(type) {
        if (type === 'score')
          return finish({
            won: result,
            title: result ? 'Nível concluído!' : 'Faltou sintonia',
            detail: `A sequência terminou em ${d.pile.at(-1)}. ${result ? `Vidas restantes · ${d.lives}` : 'Tentem esperar um pouco mais na próxima.'}`,
          })
        const mine = type === 'place' || (type === 'auto' && (!others.length || hand[0] < others[0]))
        const value = (mine ? hand : others).shift()
        const pending = mine ? others : hand
        let skipped = 0
        while (pending[0] < value) {
          pending.shift()
          skipped++
        }
        if (skipped) d.lives--
        d.pile.push(value)
        d.text = skipped
          ? `Passou por ${skipped} carta${skipped > 1 ? 's' : ''} menor${skipped > 1 ? 'es' : ''}. A equipe perdeu uma vida.`
          : mine
            ? `${remote(lead)} jogou ${value}.`
            : `A turma jogou ${value}.`
      },
    }
  }
  window.KallBaralho = ({ g, me, remote, seat, selfCam, finish, repaint }) => {
    const watch = !g.players.includes(me)
    const lead = watch ? g.players.at(-1) : me
    const peers = g.players.filter((p) => p !== lead)
    const game = { 7: truco, 5: poker, 9: mind }[g.index]({
      d: g.demo,
      peers,
      lead,
      seat,
      selfCam,
      remote,
      watch,
      finish,
    })
    return {
      html: game.html,
      mount(node) {
        node.addEventListener('click', (event) => {
          const key = event.target.closest('button[data-move]')?.dataset.move
          if (!key) return
          const [type, i] = key.split(':')
          game.move(type, Number(i))
          if (!g.result) repaint()
        })
      },
    }
  }
})()
