# Ford Kall · Turmas

[Galeria dos dez jogos](galeria.html) · [Conversa](index.html) · [Rádio](index.html#musica) · [Simular celular](index.html#celular) · [Comparar com Salas](../index.html) · [Inventário atual](../funcionalidades.md)

**O que vale testar é se uma turma pode substituir o hábito de procurar uma sala.** A conversa continua de um dia para o outro. Quem chega vê o que está acontecendo ali. Cada pessoa decide separadamente se entra na voz, joga, assiste ou ouve música.

[![A turma Só mais uma com a capa noturna e a nova marca](previas/noite/inicio.webp)](index.html)

## A cara de cada turma

- **[Capa da call](index.html#capa)**. Quem cria a turma escolhe a ilustração. [Novas turmas](index.html#turma) começam com **Sem arte**. Dá para escolher **No sofá**, **Na pista** ou **Cineclube** e mudar depois pelo ícone de imagem junto à chamada ou em **Opções da conversa → Capa da call**. Ligue a voz e a área da capa passa a mostrar quem está presente. Os bichinhos na capa são ilustrações, e os círculos ao lado dos nomes identificam os participantes.
- **[Seu avatar](index.html#avatar)**. Os sete contatos sem foto recebem um bichinho por sorteio, sem repetição entre eles. A escolha é salva no navegador. Em **Preferências → Trocar avatar**, remova a foto de exemplo, escolha um dos sete ou toque em **Sortear**. Só **Salvar avatar** confirma. É possível restaurar a foto.
- **Tema**. O protótipo abre em modo escuro no primeiro acesso. Toque no sol ou na lua para mudar, ou escolha **Seguir o sistema** em **Preferências**. A cor é individual. O desenho da capa continua o mesmo para a turma e acompanha o tema de cada participante. Veja a [galeria](galeria.html) nas [versões clara](previas/galeria.webp) e [escura](previas/noite/galeria.webp).

| [Escolher capa](index.html#capa) | [Escolher avatar](index.html#avatar) |
| --- | --- |
| ![Prévia das quatro escolhas de capa](previas/noite/capas.webp) | ![As sete opções de avatar e o botão Sortear](previas/noite/avatar.webp) |

O protótipo assume que você criou as três turmas privadas de exemplo. As escolhas de capa delas ficam no navegador. Turmas recém-criadas duram até recarregar a página. O produto precisaria salvar a capa na turma, o bichinho no perfil e validar quem pode alterá-los.

## Compartilhar e assistir

1. Abra a [tela de Bia](index.html#tela) ou vá ao [Cineclube](index.html#cinema) e toque em **Assistir à tela**. Você pode entrar na call separadamente. Ajuste o volume individual, silencie ou use **Tela cheia**. Um clique duplo na cena também alterna a tela cheia.
2. Toque em **PiP**. Em navegadores com suporte a Document Picture-in-Picture, uma janela do sistema acompanha a transmissão. Se ela estiver indisponível, a miniatura fica dentro do protótipo. No PC ela começa na lateral, livre do placar, e pode ser arrastada. Abra uma conversa ou o Truco. Toque no ícone de ampliar para voltar.
3. Use **Parar de ver só pra mim** ou feche a miniatura. O cartão no chat passa a mostrar **Voltar a assistir**. A voz, a partida e a transmissão de quem compartilha continuam.
4. No chat, toque em **Tela**. Experimente a aba, a janela ou a tela inteira. Na mesma conversa, você pode transmitir e continuar assistindo à Bia. **Encerrar** na faixa de transmissão pede confirmação e encerra só o seu compartilhamento. Sair da call também encerra o que você compartilhou nela.

| [Tela de Bia](index.html#tela) | [Miniatura durante a partida](index.html#truco) |
| --- | --- |
| ![Controle de volume, PiP e tela cheia](previas/noite/tela.webp) | ![Transmissão na barra lateral do Truco](previas/noite/pip.webp) |

As fontes e o volume da transmissão são simulados. A prévia usa imagens fixas. Nenhum vídeo, tela ou áudio do computador é capturado. Quando o navegador bloqueia a tela cheia, a cena ocupa o espaço da janela do app.

## Até onde dá para ir

A [galeria](galeria.html) abre cada jogo no momento de tomar uma decisão. Para começar do convite, abra [Só mais uma](index.html). Este estudo cobre o ciclo completo de uma **rodada demonstrativa** em cada jogo. As ações dos outros participantes são roteirizadas. O inventário do produto completo está em [Funcionalidades atuais](../funcionalidades.md).

| Fluxo | O que experimentar | Limites do protótipo |
| --- | --- | --- |
| Mesa | Buscar por nome ou categoria, criar, chamar pessoas, completar vagas, jogar, assistir, voltar ao chat, retomar, sair, encerrar, ver resultado, pedir revanche e trocar de jogo | Uma mesa por conversa e uma participação por vez. As regras, os modos, a duração e os papéis são recortes. As outras abas não recebem a partida. |
| Música | Áudio de três instrumentais, fila, prioridade, remoção, seleção, avanço, retorno, pausa, posição, repetição, escuta e volume | Sincroniza abas do mesmo perfil e origem. Não há servidor de áudio para aparelhos distintos. Links do YouTube podem ser enviados como texto. |
| Conversa e call | Turmas, mensagens privadas, busca, rascunhos, reações, chamadas, telas, controles de mídia e convites | Dados de exemplo. Sem comunicação externa, captura de voz, câmera ou tela. |
| Conta e plataforma | A primeira proposta inclui telas de [acesso e configuração](../index.html). | A versão Turmas não cobre autenticação, coleção e perfil completos, administração, diagnóstico, sobreposição no desktop nem reconexão real. |

### Uma partida do convite ao resultado

1. Em **Só mais uma**, toque em **Jogar** e em **Iniciar partida**. No Truco, pedir truco altera a aposta. Toque numa carta para jogar a vaza.
2. Use **Conversa** para responder a uma mensagem. **Retomar** preserva a mão. O ícone de saída libera sua vaga após confirmação e simula um substituto. **Encerrar** termina a mesa para todos após confirmação.
3. No resultado, escolha **Revanche**, **Outro jogo** ou **Finalizar mesa**. A conversa registra o resultado. A escuta e a call continuam.
4. Abra [Jogos](index.html#jogo), escolha outro título e crie uma mesa. **Chamar** permite escolher quem participa. **Completar com a turma** preenche o mínimo exigido. **Só assistir** simula a partida com a turma quando há gente suficiente.

| [Truco Mineiro](index.html#truco) | [Resultado e revanche](index.html#truco) | [Rádio](index.html#musica) |
| --- | --- | --- |
| ![Cartas e duplas](mesa.webp) | ![Fim de uma mão](previas/resultado.webp) | ![Música e fila de duas abas](previas/radio.webp) |

### Câmeras durante a partida

Abra o [Truco](index.html#truco) e clique em um rosto. O círculo cresce no lugar e o segundo clique restaura o tamanho. Abra **Câmeras** no topo para escolher **Normal**, **Grande** ou **Só avatares**. Também dá para ocultar uma pessoa e mostrá-la de novo, sem mudar a rodada ou o áudio. As preferências de exibição valem apenas para quem as ajustou, durante a sessão.

[![Truco em notebook, com quatro câmeras de exemplo e a call aberta](previas/cameras.webp)](index.html#truco)

- No Truco, Poker e The Mind, os círculos ocupam os lugares dos jogadores. A identificação verde com onda exemplifica quem fala. No [Codenames](index.html#codenames) e nos outros jogos sem lugares fixos, os rostos ficam na lateral no PC ou acima do tabuleiro em telas estreitas.
- As câmeras dos colegas são [retratos fictícios estáticos](arte.md#câmeras-simuladas). Sua câmera começa desligada. Para demonstrar a sua, entre na call da mesma turma pelo telefone e toque no ícone de câmera da barra inferior. Nenhuma permissão é solicitada.
- O tamanho se adapta à área livre da mesa. A [prévia dos ajustes](previas/ajustes-cameras.webp) e o [exemplo com pistas](previas/cameras-pistas.webp) mostram os dois contextos.
- Para uma futura integração, a [faixa de câmeras atual](../../../src/components/Games/RoomGameStage.tsx) já recebe participantes da call. A proposta é associar o vídeo à [cadeira](../../../src/components/Games/GameTable.tsx) pela identidade do participante e reutilizar [CameraVideo](../../../src/components/Participants/CameraVideo.tsx). Manter o avatar quando a câmera estiver desligada ou indisponível. A simulação não mede consumo de vídeo nem testa transmissões ao vivo.

### Como testar a música com duas pessoas simuladas

1. Abra [Rádio da firma](index.html#musica). Toque em **Tocar para todos**. Se a fila estiver vazia, há um atalho para tocar as três faixas.
2. Use **Testar em outra aba** e toque em **Ouvir junto** na segunda aba. Se ambas usarem os mesmos alto-falantes, abaixe o volume de uma delas para evitar som duplicado.
3. Arraste o tempo ou troque a faixa. Confira a mudança nas duas abas. **Meu volume** e **Sair da escuta** afetam só a aba atual. **Encerrar música** para a reprodução e limpa a fila compartilhada.
4. Volte à primeira aba e abra um jogo. A nota musical permite voltar à escuta ativa. A fila de cada conversa é independente.

As faixas são sintetizadas localmente pela [rádio](radio.js). Um relógio partilhado orienta a entrada tardia e a correção de posição. O teste em Chromium com duas abas verificou áudio gerado, estado e sincronização do relógio no navegador. A latência dos alto-falantes e o comportamento em outros aparelhos exigem testes separados.

### Uma decisão em cada mesa

| Jogo | Recorte jogável |
| --- | --- |
| [Truco Mineiro](index.html#truco) | Uma mão com duplas, aumento de aposta e até três vazas. |
| [Exploding Kiwi](index.html#exploding) | Última compra, cartas de ação, defesa e devolução ao monte. |
| [ODIN](index.html#odin) | Formar uma dupla de cartas, superar a mesa, recolher e fechar a mão. |
| [Coup](index.html#coup) | Decidir se aceita, bloqueia ou contesta o roubo no duelo final. |
| [Gartic Kiwi](index.html#gartic) | Desenhar com o dedo ou mouse, desfazer, usar borracha e revelar a palavra. |
| [Impostor](index.html#impostor) | Consultar e ocultar a carta, dar uma pista e votar. |
| [Poker](index.html#poker) | Passar, apostar ou desistir no river com fichas fictícias. |
| [ITO](index.html#ito) | Dar uma pista sem revelar o número, reordenar e conferir a sequência. |
| [The Mind](index.html#mind) | Escolher entre esperar e jogar o menor número, com vidas compartilhadas. |
| [Codenames](index.html#codenames) | Interpretar a última pista de equipe e revelar duas palavras. |

[![Truco Mineiro no desktop com o tema claro](previas/truco-desktop.webp)](index.html#truco)

![Turma com voz em andamento e uma vaga de Truco](inicio.webp)

## Quatro situações para experimentar

| Intenção | Na primeira proposta | Nesta proposta |
| --- | --- | --- |
| Quero fechar a dupla | Encontrar uma sala, entrar na voz, abrir Jogos, procurar Truco | Tocar em **Jogar** no convite de Kaori. Para ver a partida, escolher **Assistir**. A call é opcional. |
| Quero reunir gente para jogar | Reunir pessoas na sala e só depois escolher o jogo | No **Geral**, tocar em **Jogos**, escolher a atividade e criar a mesa. Convide pessoas ou complete a mesa com participantes simulados. |
| Quero falar com uma pessoa no meio de uma call | “Ligar” podia significar trazer alguém para uma conversa em grupo | Abrir a mensagem direta e tocar em **Ligar**. A confirmação avisa se será preciso sair da voz atual. **Chamar** dentro da turma convida para o grupo. |
| Quero ver ou ouvir algo junto | Entrar na sala e abrir outro painel | Abrir o [Cineclube](index.html#cinema) e assistir à tela de Bia ou abrir a [Rádio da firma](index.html#musica) e tocar em **Tocar para todos**. Um link do YouTube pode ser enviado como texto ou permanecer no rascunho enquanto se abre a rádio. |

No celular, a seta no topo abre as outras conversas. Para criar uma turma, toque no **+** ao lado de **Turmas**. Para entrar com um código, abra **Calls públicas** e use o exemplo. O convite para uma conta continua tendo outra finalidade.

| Antes de entrar | Com a voz ativa | Mesa sem voz |
| --- | --- | --- |
| ![Conversa da turma](celular.webp) | ![Participantes e controles persistentes](voz.webp) | ![Mão de Truco](mesa.webp) |

## Decisões de produto

- **Uma conversa por turma.** O histórico de texto pertence aos membros. Uma conversa privada nunca muda de público ao iniciar uma ligação. A publicação de convites de jogo não registra cartas, palavras secretas ou mídia.
- **Voz independente.** O mic começa desligado. A faixa inferior identifica qual conversa recebe o áudio mesmo quando se abre uma mensagem direta. Uma transmissão tem aviso próprio com o destino e a ação de parar.
- **Uma atividade pode continuar em outra tela.** A mesa mantém o lugar do jogador. O vídeo e o player ganham atalhos de retorno. A voz pode ser encerrada sem sair da turma. Rascunhos ficam separados por conversa.
- **Atenção à turma nova.** Quem ainda não tem grupo precisa encontrar a comunidade, os contatos e os links recebidos. O protótipo começa com grupos de exemplo. Em uma conta nova, a abertura sugerida é o Geral. Para quem volta, a última conversa.

## O que exige implementação

| Etapa | Escopo e cuidados |
| --- | --- |
| Cliente atual | Testar a navegação unificada com o Geral e as DMs, a entrada sem enviar áudio, os rascunhos e os controles persistentes. Separar consulta de mensagens e confirmação de leitura. |
| Turmas fechadas | Criar associação de membros e permissões para histórico, convites, presença e voz. O acesso só por código do modelo atual é insuficiente. Validar associação ao emitir o token e revogar acesso após remoção. Não publicar a atividade privada no diretório. |
| Jogo antes da voz | Persistir convites com validade e uma resposta por pessoa. Reservar a última vaga em operação atômica. Duas pessoas tentando ao mesmo tempo devem ver o mesmo resultado. Separar presença na partida, transporte de dados e publicação do microfone. |
| Vídeo e música | Só assinar mídia após ação explícita. Manter o destino da transmissão inequívoco e respeitar volume local, pausa, privacidade e regras de reprodução automática. Medir consumo antes de manter vídeo ativo fora da conversa. |

Referências do produto atual incluem [mensagens](../../../src/services/social.ts), [emissão de tokens](../../../supabase/functions/livekit-token/index.ts), [participação nos jogos](../../../src/games/gameParticipation.ts), [transmissões](../../../src/components/ScreenShare/ScreenShareStage.tsx) e [música](../../../src/components/Music/MusicPanel.tsx).

## Como avaliar

Peça para alguém fechar uma dupla sem ativar o microfone, responder a uma DM sem perder a mesa e dizer quem está ouvindo sua voz. Depois, peça para reencontrar uma call pública. Compare acertos, tempo e enganos com a [primeira proposta](../index.html). A principal dúvida é se a turma torna o retorno mais fácil sem esconder o que acontece no restante da comunidade.

As mensagens, os convites e as mesas reiniciam ao recarregar. A fila de áudio pode persistir no armazenamento do navegador. O som sempre requer uma ação local. A [direção visual](arte.md) inclui a nova marca, capas dos dez jogos e as versões otimizadas das cartas.
