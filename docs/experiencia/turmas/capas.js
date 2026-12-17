// O criador escolhe uma única capa para a turma. Cada pessoa vê a versão do seu tema.
window.KallCapas = ({ s, c, pop, btn, ic }) => {
  const options = ['Sem arte', 'No sofá', 'Na pista', 'Cineclube']
  let selection = 0
  const storageKey = (t) => `fordkall.turmas.capa.${t.pic}`
  function load(t) {
    if (t.art === undefined) return
    try {
      const saved = localStorage.getItem(storageKey(t))
      if (saved !== null && options[Number(saved)]) t.art = Number(saved)
    } catch {}
  }
  function choices() {
    return `<div class="cover-options" role="group" aria-label="Capa da call">${options
      .map((name, i) =>
        btn(
          'chooseCover:' + i,
          `<span aria-hidden="true" class="sample cover-${i}">${i === 0 ? ic('wave', 32) : ''}</span>${name}${selection === i ? `<i>${ic('check', 15)}</i>` : ''}`,
          'cover-choice',
          name,
          `aria-pressed="${selection === i}"`,
        ),
      )
      .join('')}</div>`
  }
  function panel() {
    return pop(
      `<p>Quem cria a turma escolhe a capa que aparece antes de entrar na call. Em cada aparelho, a arte acompanha o tema claro ou escuro.</p>
       ${choices()}
       <div class="hero cover-${selection} cover-preview"><div class="headline">${ic('wave', 20)}<strong>${c().name}</strong></div><span>Prévia da call</span></div>
       ${btn('saveCover', 'Salvar capa', 'primary')}`,
      'Capa da call',
    )
  }
  function run(op, n) {
    if (op === 'newGroup') {
      selection = 0
      return false
    }
    if (op === 'chooseCover') {
      selection = n
      return true
    }
    if (c().art === undefined) return false
    if (op === 'cover') {
      selection = c().art
      s.dialog = op
      return true
    }
    if (op === 'saveCover') {
      c().art = selection
      if (c().pic !== 10) {
        try {
          localStorage.setItem(storageKey(c()), selection)
        } catch {}
      }
      s.dialog = ''
      return true
    }
    return false
  }
  return { load, choices, panel, run, value: () => selection }
}
