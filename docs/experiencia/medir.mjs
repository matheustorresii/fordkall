// Na raiz do projeto, com as dependências instaladas, execute
// node docs/experiencia/medir.mjs
// Medimos apenas bytes em memória, sem publicar ou substituir arquivos.
// Compara o app com uma compilação que antecipa a importação do SDK de chamadas.
import { readFile, readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import sharp from 'sharp'

async function medirImagens() {
  const pasta = 'public/assets/exploding-kiwi'
  const nomes = (await readdir(pasta)).filter((nome) => nome.endsWith('.png'))
  async function medir(png, caixa) {
    const arte = sharp(png)
    if (caixa)
      arte.resize(...caixa, {
        fit: 'inside',
        withoutEnlargement: true,
        kernel: 'lanczos3',
      })
    const webp = await arte.webp({ quality: 82, alphaQuality: 100, effort: 5 }).toBuffer()
    return webp.length
  }
  const imagens = []
  for (const nome of nomes) {
    const png = await readFile(pasta + '/' + nome)
    imagens.push({
      nome,
      original: png.length,
      webp: await medir(png),
      carta2x: await medir(png, [490, 700]),
      capa2x: nome === 'kiwi-burst.png' ? await medir(png, [280, 230]) : 0,
      lobby2x: nome === 'shuffle.png' ? await medir(png, [860, 1040]) : 0,
    })
  }
  const total = (coluna) => imagens.reduce((soma, item) => soma + item[coluna], 0)
  console.log('Imagens em bytes', {
    sharp: sharp.versions.sharp,
    libvips: sharp.versions.vips,
    webp: sharp.versions.webp,
  })
  console.table(imagens)
  console.log({
    png: total('original'),
    webp: total('webp'),
    cartas2x: total('carta2x'),
    cartasComCapaELobby2x: total('carta2x') + total('capa2x') + total('lobby2x'),
  })
}

function anteciparLiveKit() {
  let mudou = false
  return {
    name: 'eager-livekit-trial',
    enforce: 'pre',
    transform(codigo, id) {
      if (!id.endsWith('/src/hooks/useLiveKitRoom.ts')) return
      const antes = "const liveKit = await import('../services/livekit').catch(() => null)"
      if (!codigo.includes(antes)) throw Error('Revisar importação de livekit em useLiveKitRoom')
      mudou = true
      return "import * as liveKit from '../services/livekit'\n" + codigo.replace(antes, '')
    },
    buildEnd(erro) {
      if (!erro && !mudou) throw Error('Não foi possível medir a referência.')
    },
  }
}

async function medirBuild(experimento) {
  const { output } = await build({
    configFile: false,
    plugins: experimento ? [anteciparLiveKit(), react()] : [react()],
    base: './',
    logLevel: 'error',
    build: { write: false, manifest: true },
  })
  const manifesto = JSON.parse(output.find((r) => r.fileName === '.vite/manifest.json').source)
  const pesos = new Map()
  for (const arquivo of output) {
    if (!/\.(js|css)$/.test(arquivo.fileName)) continue
    const bytes = Buffer.from(arquivo.type === 'chunk' ? arquivo.code : arquivo.source)
    pesos.set(arquivo.fileName, { bruto: bytes.length, gzip: gzipSync(bytes).length })
  }
  // A abertura inclui somente dependências estáticas. Calculamos cada rota
  // em relação à abertura, sem cobrar novamente um arquivo compartilhado.
  function estaticos(chave, vistos = new Set()) {
    if (vistos.has(chave)) return []
    vistos.add(chave)
    const entrada = manifesto[chave]
    return [
      entrada.file,
      ...(entrada.css || []),
      ...(entrada.imports || []).flatMap((dep) => estaticos(dep, vistos)),
    ]
  }
  const abertura = new Set(estaticos('index.html'))
  const adicional = (chave) => estaticos(chave).filter((caminho) => !abertura.has(caminho))
  function somar(lista) {
    const itens = [...new Set(lista)].map((chave) => pesos.get(chave))
    return {
      bruto: itens.reduce((soma, item) => soma + item.bruto, 0),
      gzip: itens.reduce((soma, item) => soma + item.gzip, 0),
    }
  }
  console.log(experimento ? 'Comparação com LiveKit na abertura' : 'App com importação sob demanda')
  console.table({
    abertura: somar(abertura),
    homeAlemDaAbertura: somar(adicional('src/components/Social/SocialHome.tsx')),
    callAlemDaAbertura: somar([
      ...adicional('src/components/Call/CallScreen.tsx'),
      ...(experimento ? [] : adicional('src/services/livekit.ts')),
    ]),
    totalJsCss: somar(pesos.keys()),
  })
}

await medirBuild(false)
await medirBuild(true)
await medirImagens()
