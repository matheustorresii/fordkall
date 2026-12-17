# Ford Kall · Experiência proposta

**[Implementação no app, capturas e testes](app/README.md)**

Os protótipos e o inventário abaixo documentam o estudo anterior à implementação.

**[Abrir a nova proposta por turmas](turmas/index.html)** · [Galeria dos dez jogos](turmas/galeria.html) · [Rádio em duas abas](turmas/index.html#musica) · [Como os fluxos mudam e o que exigem do produto](turmas/README.md)

A nova proposta começa na conversa e permite combinar um jogo antes de entrar na voz. A análise do app atual e o primeiro estudo, centrado nas salas, continuam abaixo para comparação.

[Escolher capa da call](turmas/index.html#capa) · [Trocar avatar](turmas/index.html#avatar) · [Assistir em tela cheia e PiP](turmas/index.html#tela)

[![Ford Kall no tema escuro](turmas/previas/noite/inicio.webp)](turmas/index.html)

## Primeira proposta · Salas

**Começaria pela entrada e pela continuidade da call.** Quem abre o Ford Kall quer descobrir onde os amigos estão, saber quem vai ouvir e continuar conversando enquanto joga ou troca de tela. A proposta mantém Salas, Conversas e Pessoas, coloca as salas recentes na primeira tela e deixa o microfone acessível durante toda a chamada.

[Abrir protótipo](index.html) · [Funcionalidades atuais](funcionalidades.md) · [Experimentos de desempenho](desempenho.md) · [Origem das ilustrações](arte/README.md)

![Salas propostas no desktop com chamadas públicas, histórico pessoal, conversas e presença](telas/salas.webp)

## Como experimentar

Abra `index.html` no navegador. O seletor **Ver tela** leva a 11 cenários. **Ver no celular** reduz a largura para 390 px. Também funciona ao abrir a página em uma janela estreita. Os controles simulam as ações localmente. As mensagens e as chamadas usam dados fictícios, sem conta, rede ou captura de mídia.

| Experimente | Observe |
| --- | --- |
| **Acesso pelo site** → **Simular senha incorreta** → **Entrar** | O formulário mantém o e-mail e o destino. Um convite para ativar a conta tem sua própria aba. |
| **Salas** → **Entrar** na Sala de Kaori | A prévia exibe a visibilidade, os participantes públicos e o dispositivo de entrada. Câmera e microfone começam desligados. |
| **Call** → digite no chat → abra **Música** → volte ao chat | O rascunho continua lá. A barra de voz e saída permanece disponível. No celular, o ícone de conversa abre o chat. |
| **Call** → seta de voltar → **Pessoas** → convite para Caio | A faixa da call continua visível. Quem já está na mesma sala tem um atalho de retorno. Os demais recebem um convite para o grupo. Veja também **Convite recebido**. |
| **Jogos** → **Truco Mineiro** → **Abrir mesa** → **Ver a galeria** | A próxima ação passa a ser **Retomar Truco Mineiro**. Entrando pela Sala de Bia, com três pessoas contando você, o filtro exclui Truco. |
| **Sem salas ativas** → **Criar sala** ou **Entrar com código** | Uma lista pública vazia preserva o histórico pessoal. O exemplo de código abre uma prévia. Um convite de conta colado aqui recebe uma orientação específica. |

A proposta explora a navegação e as decisões de cada fluxo. As partidas param na abertura da mesa. A reprodução, os convites, os dispositivos, a autenticação e o envio são simulados. O [inventário](funcionalidades.md) cobre também o que ficou fora destes mockups, como a administração, o editor completo de perfil, os dez jogos e os recursos exclusivos do desktop.

## Comparação das telas

| Salas no celular hoje | Salas propostas | Antes de entrar |
| --- | --- | --- |
| ![Lista atual com uma sala inteira](telas/atual-celular.webp) | ![Duas salas e início do histórico](telas/celular.webp) | ![Prévia da sala com microfone desligado](telas/entrada.webp) |

Na [home atual de desktop](telas/atual-salas.webp), duas salas ocupam parte da grade e as recentes ficam em outra aba. A proposta usa o espaço disponível para as salas em atividade e traz o histórico para baixo delas. A 390 px, duas salas inteiras ficam visíveis antes de rolar, mesmo com a barra do protótipo. As capturas usam conjuntos fictícios diferentes.

A identidade mantém o carro e o verde-lima do Ford Kall. Capas e avatares ajudam a reconhecer uma sala sem ler o código. O nome e a visibilidade continuam em texto. As ilustrações são uma direção em avaliação. As duas artes do protótipo somam cerca de 588 kB, por isso convém servir só as miniaturas necessárias na versão final. Salas privadas aparecem apenas no histórico autorizado, sem indicar ocupação. Para títulos de salas anteriores, usar um nome salvo localmente ou o código quando não houver nome disponível.

![Call com quatro participantes, microfone desligado, chat temporário e barra de controles](telas/call.webp)

A [galeria no celular](telas/call-celular.webp) divide o espaço com um painel de cada vez. A [central de jogos](telas/jogos.webp) considera quantas pessoas estão na call. Na implementação, o filtro deve considerar também quem optou por assistir. Com quatro participantes, os dez jogos aceitam o grupo. Com três, Codenames e Truco Mineiro deixam de aparecer no filtro.

## Problemas que vale corrigir primeiro

### 1. Mensagens marcadas como lidas sem aparecer

Reproduzido com uma conversa aberta, retorno à call e chegada simulada de uma mensagem. A conversa estava invisível e continuava com um elemento pai de layout. Cerca de quatro segundos depois, o cliente enviou a atualização de leitura ao banco simulado. A [verificação de visibilidade](../../src/components/Social/SocialMessageView.tsx#L85-L94) usa `offsetParent`, enquanto a [rota escondida](../../src/styles.css#L7702-L7705) usa `visibility: hidden`. A [consulta](../../src/services/social.ts#L133-L154) marca todas as pendências da dupla quando encontra uma mensagem nova.

**Critério de aceite.** Separar busca e confirmação de leitura. Com a call, outra conversa ou a janela em segundo plano, a DM permanece não lida. Ao voltar, marcar apenas as mensagens exibidas. Testar duas contas, reconexão e a chegada de outra mensagem entre a consulta e a confirmação.

### 2. Ações inacessíveis no celular

| Caso | Componente atual | Mockup |
| --- | --- | --- |
| Chat a 320 px | [Envio fora da largura](telas/atual-chat.webp) | [Botão visível e controles da call](telas/chat.webp) |
| Pessoas a 360 px | [Nome sobreposto e aviso de busca vazio](telas/atual-pessoas.webp) | [Nome, favorito, mensagem e ligação](telas/pessoas.webp) |

- **Chat.** O [painel recebe largura de 390 px](../../src/styles.css#L3653-L3657). O botão de 36 px começa em x = 344. Ficaram visíveis 0 px a 320, 16 px a 360 e 31 px a 375. A mensagem mede 9 px e o aviso de alcance, 7 px. A proposta usa 15 e 13 px, respectivamente, com envio de 44 px. O chat da sala explica a duração das mensagens. A conversa direta sinaliza o histórico salvo.
- **Pessoas.** Na simulação com ações habilitadas, a coluna do nome mediu 0 px entre 320 e 414 px nos quatro tamanhos testados. As [ações ocupam a linha](../../src/components/Social/DirectCalls.css#L225). A [busca](../../src/components/Social/SocialPeopleView.tsx#L101-L155) pode encontrar alguém online e exibir “Nenhum perfil encontrado” ao mesmo tempo. Reservar a coluna do nome e verificar as duas listas antes de mostrar o aviso.
- **Música.** A [regra móvel](../../src/styles.css#L3766-L3770) oculta a barra de controles ao expandir o player. Ao sair para a [comunidade](../../src/components/Social/SocialHome.tsx#L327-L354), a faixa atual só permite retornar ou desconectar.

**Critério de aceite.** Enviar uma mensagem, silenciar e sair sem rolar horizontalmente ou fechar a música. Verificar com o teclado virtual aberto, nomes longos, modo paisagem e ampliação de texto em Android e iOS.

### 3. Destino do convite e privacidade ao entrar

O [login e o cadastro](../../src/hooks/useAccount.ts#L65-L97) ativam o carregamento que [desmonta o formulário](../../src/App.tsx#L88-L108). No teste de senha inválida, o erro apareceu na etapa de convite. Manter a tela durante o envio e sinalizar a espera no botão.

O [campo de sala](../../src/services/livekit.ts#L23-L49) pode tratar um link de conta como código. O [servidor](../../supabase/functions/livekit-token/index.ts#L352-L366) pode criar uma sala ao receber um código válido ainda inexistente. Separar a intenção de criar da de entrar exige validar o fluxo também no servidor, inclusive para versões antigas do desktop.

A [ligação direta](../../supabase/migrations/20261024010000_direct_calls.sql#L38-L60) pode levar a pessoa até a sala atual de quem ligou. O [aviso de recebimento](../../src/components/Social/DirectCallOverlay.tsx#L81-L110) usa a mesma descrição para os dois casos e a [conexão](../../src/hooks/useLiveKitRoom.ts#L165-L212) tenta ativar o microfone.

**Critério de aceite.** Distinguir ligação privada e convite para uma sala. Mostrar apenas dados autorizados, sem revelar ocupantes de salas privadas. Um convite de conta nunca cria uma sala. Entrar com o mic desligado não pede permissão nem publica áudio até uma ação explícita. Se a pessoa recusar o acesso ao microfone, ela ainda consegue ouvir.

### 4. Retomar uma atividade

Abrir o [catálogo de jogos](../../src/components/Call/CallScreen.tsx#L859-L874) já pode [interromper a transmissão remota](../../src/components/Call/CallScreen.tsx#L309-L324). O retorno ao catálogo exige descobrir de novo onde está a mesa. Guardar a atividade ativa, indicar quando a transmissão estiver pausada e oferecer retorno explícito à mesa ou à transmissão.

**Critério de aceite.** Trocar entre galeria, música, conversa e jogo preserva o rascunho e a mesa. Retomar leva à mesma partida. Trocar de jogo exige confirmação quando encerrar a mesa anterior. Manter o controle local de escuta e as janelas separadas.

## Ordem sugerida para a implementação

| Etapa | Entregas | Como decidir se funcionou |
| --- | --- | --- |
| Correções independentes da identidade | Chat responsivo, leitura das DMs, nomes e busca, erro de senha e barra da call | Repetir as reproduções acima. Verificar navegação por teclado, retorno de foco, Escape e leitura dos botões por leitor de tela. |
| Entrada na call | Separar os convites, prévia de áudio, visibilidade, criação explícita e faixa persistente. Remover a gravação redundante do perfil quando nada mudou. | Observar usuários tentando entrar em silêncio e convidar uma pessoa. Medir do clique ao primeiro áudio remoto, incluindo a primeira visita. |
| Salas e atividades | Validar capas, histórico e filtros com grupos reais. Preservar busca, espectadores, recuperação, controles avançados, atalhos e instalação. | Comparar tempo para achar um amigo, entrar na sala certa e retomar uma partida. Verificar o custo das imagens e o uso em segundo plano. |
| Ajustes e administração | Organizar opções avançadas por tarefa. Pedir confirmação com o nome da pessoa para suspensão e mudanças de papel, e identificar o convite antes de revogar no [painel](../../src/components/Admin/AdminDashboard.tsx#L212-L237). | Testar perfis de membro, administrador e proprietário com contas descartáveis. Validar os limites de cada papel e a auditoria. |

**Escolhas para validar.** A prévia acrescenta uma etapa à entrada. O protótipo começa com mic e câmera desligados e sugere sala privada ao criar. A versão atual tenta ligar o mic e sugere sala pública. Comparar com um atalho de entrada silenciosa para quem volta com frequência. O [estudo de desempenho](desempenho.md) mostra por que vale medir essa jornada inteira antes de adiar o carregamento do LiveKit.

## Escopo da verificação

- Revisão local do Ford Kall 1.5.2 em `5eadc65`. Código do cliente e do servidor, PWA, Electron, Android, documentação e prévias de desenvolvimento. Nenhuma alteração em produção.
- Chromium com rede externa bloqueada. Para as reproduções de login, pessoas, chat e leitura, foram usados componentes e estilos reais com serviços, presença e estrutura externa da call simulados. A captura do chat atual mostra o componente nesse ambiente de teste.
- Protótipo testado a 320, 360, 390, 736, 1.024 e 1.440 px de largura. Os testes passaram por favoritos, busca, código, prévia, call, chat, música, jogos, rascunhos, convites, criação de sala e erro simulado de login.
- Ainda faltam testes com pessoas, chamadas reais, teclado virtual, aparelhos físicos e aplicativos nativos instalados. As medições de bytes não demonstram uma redução de latência.
