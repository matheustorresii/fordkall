# Ford Kall com turmas

Estas capturas mostram os componentes do app rodando localmente no Chromium com perfis e participantes de teste. O [estudo de navegação](../turmas/README.md) continua disponível para comparação.

[![Uma turma com capa, participantes na call, mensagens e atividades](turma.webp)](turma.webp)

| [Catálogo dos doze jogos](catalogo.webp) | [Uma mão de Truco Mineiro](truco.webp) |
| --- | --- |
| ![Catálogo no tema claro](catalogo.webp) | ![Truco em duplas no tema escuro](truco.webp) |

[The Mind no celular](mesa-celular.webp) · [Música durante a partida](musica.webp)

## Jogar em uma turma grande

| [Vira-Cor com 15 pessoas](viracor.webp) | [Votação em Sintonia](sintonia.webp) |
| --- | --- |
| ![Mesa com a mão individual e a quantidade de cartas de cada pessoa](viracor.webp) | ![Pergunta com duas opções e sete rodadas](sintonia.webp) |

- **Vira-Cor** aceita de 2 a 15 pessoas. Comece com sete cartas e descarte uma por vez combinando cor, número ou ação. Cada cor tem um símbolo. Comprar passa a vez. Há ações de pular, inverter, comprar duas e jogar outra vez, além de coringas. Com 20 segundos sem jogar, a compra é automática. Vence quem esvaziar a mão, ficar sozinho ou tiver menos cartas ao final de 180 turnos.
- **Sintonia** aceita de 3 a 15 pessoas. Em sete perguntas sorteadas de um conjunto de 64, todos votam ao mesmo tempo. Um voto na maioria vale um ponto. Em caso de empate, todos que votaram pontuam. A votação dura até 18 segundos e a revelação, cinco. A vitória pode ser compartilhada.
- **Prévia local** — Com o servidor de desenvolvimento aberto, acesse `?design-preview&players=15`. Entre em Jogos, escolha Vira-Cor ou Sintonia, entre na call e clique em Começar. Os 14 participantes simulados jogam automaticamente nesses dois jogos. Acrescente `&manual` para controlar todos os lugares pelo seletor. O seletor e os participantes simulados só existem em desenvolvimento.

## O que muda ao usar

- **Turmas** guardam o histórico e a sala da call. Quem cria escolhe a capa e pode adicionar pessoas. A turma começa sem arte. A capa de Geral é No sofá. Conversas de duas pessoas usam uma sala reservada ao par.
- **Perfil** permite escolher um dos sete bichinhos, sortear outro ou usar foto. Sem foto, o identificador da conta determina o bichinho. Ele continua igual em outros dispositivos e duas pessoas podem receber o mesmo. O tema escuro é o padrão e também há claro e automático.
- **Chamadas** começam com a câmera desligada. A capa permite ligar o microfone antes de entrar. Os convites de atividade começam com o microfone desligado ao abrir uma nova call. Quem já está na mesma call conserva os controles atuais. Trocar de sala pede confirmação.
- **Jogos** têm controles separados para voltar à call, assistir, participar e encerrar para a mesa. Quem organiza deve encerrar a partida já em andamento antes de iniciar outro jogo. Se duas pessoas iniciarem jogos diferentes juntas, a primeira gravação confirmada reserva a mesa. A câmera de cada pessoa pode aparecer no assento ou na faixa de vídeo. As opções de tamanho, foco e ocultação afetam apenas quem as usa.
- **Música** usa a fila e o relógio compartilhados da sala. O volume, o bloqueio de áudio pelo navegador e a opção de sair da escuta são individuais. O player precisa de conteúdo que o YouTube permita incorporar.
- **Transmissões** permitem tela cheia, PiP, volume e parar de assistir localmente. A janela disponível depende do navegador e do sistema. Encerrar a própria transmissão pede confirmação. O convite de tela só é enviado após o início da transmissão. Quem recebe o convite vai para a tela de quem o enviou.
- **Mensagens** usam atualizações em tempo real e consultas incrementais. A leitura das mensagens diretas é confirmada pelos identificadores visíveis enquanto a conversa está em primeiro plano. Os rascunhos ficam na memória da sessão.

## Publicação

Para ativar a versão 1.6.0 em um ambiente, use esta ordem.

1. Atualize [livekit-token](../../../supabase/functions/livekit-token/index.ts) para conferir os membros das salas reservadas. Se a tabela ainda estiver ausente, a função recusa a emissão nesses códigos. Mantenha essa validação em qualquer reversão que preserve as turmas.
2. Aplique [turmas](../../../supabase/migrations/20261217000000_turmas.sql) e depois, em ordem, [ligações diretas](../../../supabase/migrations/20261217010000_direct_group_calls.sql), [uma mesa por call](../../../supabase/migrations/20261217020000_single_game.sql) e [jogos para turmas grandes](../../../supabase/migrations/20261217030000_large_tables.sql). O cliente usa as novas colunas de atividade nas mensagens.
3. Confirme com duas contas da turma que ambas entram na mesma sala. Uma terceira conta de fora, mesmo com o link, deve receber a recusa de acesso. Faça o mesmo com uma ligação direta.
4. Distribua o cliente web e atualize os aplicativos instalados. Antes de começar outra partida, todos devem reabrir a versão nova. Os comandos de encerramento passaram a conferir a partida de origem e mensagens de versões antigas podem ser recusadas.

## Verificação local

Execute na raiz do repositório. A suíte de banco inicia PostgreSQL temporário e requer os binários locais em `FK_POSTGRES_BIN` ou na instalação padrão do Homebrew para PostgreSQL 17.

```sh
npm run build
npm run test:games
npm run test:drawing
npm run test:sessions
npm run test:sessions:db
npm run test:music
npm run test:microphone
npm run test:media
npm run test:moderation
npm run test:rooms
npm run test:pwa
node docs/experiencia/medir.mjs
```

Passaram 372 testes de Node, incluindo 212 de jogos, 13 de desenho e 12 de recuperação. O teste de banco aplica a sequência de migrações a uma base separada e verifica permissões, reações, ligações, mensagens, 13 tópicos de recuperação e tentativas simultâneas de iniciar partidas em sessões PostgreSQL distintas.

Com o servidor de desenvolvimento local, abra as rotas abaixo e use o botão de verificação de cada página. Os testes de integração conectam instâncias dos controladores do app por um transporte em memória.

| Cenário | Consulta da URL |
| --- | --- |
| Exploding Kiwi | `?game-preview=checks` |
| ITO, The Mind, Poker, Truco, Coup, Codenames, ODIN | `?game-preview=ito-checks`, trocando `ito` por `mind`, `poker`, `truco`, `coup`, `codenames` ou `odin` |
| Vira-Cor e Sintonia, 15 jogadores e um espectador | `?game-preview=large-checks` |
| Recuperação e participação | `?game-preview=recovery-checks` e `?game-preview=participation-checks` |
| Gartic Kiwi e Impostor | `?party-preview=gartic` → Teste dos novos jogos → Rodar teste de rede |

As 12 verificações de integração passaram. Com 15 jogadores e um espectador, houve 105 cartas distintas na distribuição inicial do Vira-Cor e um placar de 8 a 7 no Sintonia. O espectador ficou sem mão e os votos só apareceram na revelação. No Chromium, a tela da call com quatro participantes simulados também passou pelo início, encerramento e reinício do Truco e pela troca para The Mind. Abrir outra mesa durante o Truco preservou as cartas.

## Verificação do servidor

Após publicar a função de acesso e as quatro migrações, testamos uma turma e uma sala de conversa direta com três contas temporárias. Duas contas entraram na mesma sala pelo LiveKit e trocaram um pacote de dados direcionado. A terceira recebeu uma recusa de acesso nas duas salas, mesmo com os códigos. As contas e salas temporárias foram removidas. O teste não capturou microfone nem câmera.

## O que medir com dispositivos reais

- Fazer uma call com 15 pessoas e um espectador. Conferir convites, uso de câmera, atraso dos comandos, transição de turnos, votos simultâneos, retomada após perda de rede e disponibilidade de áudio.
- Entrar em momentos diferentes na mesma música. Verificar posição depois de pausar, avançar, mudar de controlador e reconectar. Conferir o desbloqueio de áudio em cada dispositivo.
- Compartilhar tela e áudio, abrir PiP, trocar entre conversa e jogo e parar de assistir em apenas um dispositivo. Testar também os aplicativos instalados e a restauração após minimizar.
- Abrir uma sala privada com quatro contas. Testar câmeras durante o Truco, reconexão de um jogador, encerramento, partida seguinte e acesso do espectador sem receber cartas.
- Medir do clique ao primeiro áudio. Com o mesmo código, carregar o SDK de chamadas sob demanda reduziu o JS e CSS inicial de 312.551 para 184.800 bytes com gzip. Parte desse custo é paga na primeira call. O cache posterior do PWA continua ativo. As imagens WebP de Exploding Kiwi usadas no jogo somam 688.710 bytes. Os PNGs originais continuam no pacote.
