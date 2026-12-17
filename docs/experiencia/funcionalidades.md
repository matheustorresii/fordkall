# Ford Kall · Funcionalidades atuais

O Ford Kall reúne uma comunidade fechada por convite. Cada pessoa pode conversar por texto, ligar para alguém ou reunir o grupo em uma sala com voz, câmera, transmissão de tela, música e jogos.

Este inventário descreve a [versão 1.5.2](../../package.json#L4) a partir da interface, das regras do servidor e da documentação do repositório. A leitura do código não confirma a configuração dos serviços publicados nem o comportamento em aparelhos físicos. Veja também a [cobertura da proposta Turmas](turmas/README.md) e a [galeria de jogos](turmas/galeria.html).

## Como entrar e circular pelo app

| Ponto de entrada | O que acontece hoje |
| --- | --- |
| Site ou app com sessão ativa | Abre a área **Salas**. A navegação principal também oferece **Conversas** e **Pessoas**. |
| Sem sessão | A primeira tela pede um convite. **Já tenho uma conta** abre o login com e-mail e senha. A tela não oferece recuperação de senha. |
| Convite de conta `?invite=…` | Preenche a chave de uso único. Após a validação, a pessoa informa e-mail, senha de pelo menos oito caracteres e confirmação. O nome inicial vem da parte do e-mail anterior ao `@`. |
| Link de sala `?room=…` | Após a autenticação, abre **Entrar com código** com a sala preenchida. A pessoa confirma a entrada. O link de sala exige uma conta ativa. |
| Call em andamento | Tocar na marca abre a comunidade mantendo a conexão. A faixa na home mostra sala, visibilidade e estado de conexão, com ações para voltar ou desconectar. Sair da conta encerra a call. |

O app usa a mesma página para a comunidade, a call e o painel administrativo. As telas de prévia como `?design-preview` e `?game-preview` só existem no ambiente de desenvolvimento.

[Navegação](../../src/App.tsx#L88-L177) · [Entrada e cadastro](../../src/components/Auth/AuthScreen.tsx#L28-L178) · [Links de sala](../../src/services/livekit.ts#L20-L89) · [Prévias](../../src/main.tsx#L14-L89)

## Salas e convites

- **Públicas** ficam visíveis para contas do Ford Kall enquanto há pessoas conectadas. A lista ordena as salas por ocupação e mostra código, avatares e participantes. O título usa o nome da primeira pessoa listada.
- **Recentes** reúne até 30 salas acessadas pela própria conta, inclusive privadas e vazias, em ordem de último acesso. A lista pública não revela participantes de salas privadas.
- **Favoritas** filtra as salas públicas e recentes pelos códigos salvos. Cada conta guarda até 30 salas favoritas. Uma sala salva que esteja fora das duas listas fica ausente dessa aba.
- **Buscar** filtra por código ou nome de participante disponível na lista. Há atualização manual, avisos de atraso, nova tentativa após erro e mensagens para listas vazias.
- **Criar sala** oferece as opções pública, marcada inicialmente, e privada. O app gera um código no formato `ABC-DEFG-HIJ` e inicia a conexão. A sala privada pode ser acessada por quem tem o código ou link e uma conta ativa.
- **Entrar com código** aceita o código, um link com `?room=` ou um endereço `fordkall://`. Só há uma call ativa por vez. Para trocar de sala, é preciso sair da atual.

[Diretório e busca](../../src/components/Social/SocialRoomsView.tsx#L56-L168) · [Ordem e histórico](../../src/services/roomDirectoryPolicy.ts#L19-L66) · [Entrada e criação](../../src/components/Social/SocialHome.tsx#L561-L666) · [Limites de favoritos](../../supabase/migrations/20261024010000_direct_calls.sql#L2-L14)

## Pessoas, perfil e chamadas diretas

**Pessoas** mostra quem está online e permite buscar membros pelo nome. Cada cartão oferece ações para favoritar, enviar mensagem e ligar por voz. É possível falar com outro membro sem adicionar como amigo. A seção online exibe até 30 perfis e cada conta pode favoritar até 30 pessoas.

**Ligar por voz** aparece no cartão da pessoa e na conversa direta. O destino depende do estado de quem liga.

| Situação de quem liga | Destino quando a outra pessoa atende |
| --- | --- |
| Fora de uma call | O servidor cria uma sala privada para a ligação. |
| Em uma call | A pessoa convidada entra na sala que já está em andamento, inclusive se for pública ou tiver outros participantes. |

A tela de recebimento mostra quem ligou e oferece **Atender** e **Recusar**. Quem liga pode cancelar. O convite expira em 45 segundos. O servidor recusa chamadas para quem está ocupado ou em **Não perturbe** e limita cada conta a cinco tentativas em cinco minutos. As notificações opcionais de chamada dependem do app aberto e da permissão do dispositivo.

**Meu perfil** permite adicionar, trocar ou remover foto, editar o nome de até 48 caracteres e escrever uma bio de até 96. A prévia mostra tipografia, cores, tema e aro. A coleção tem 20 molduras e 20 fundos de call. A conta guarda o perfil, os favoritos e a preferência **Não perturbe**. A ativação de notificações fica no dispositivo.

[Diretório de pessoas](../../src/components/Social/SocialPeopleView.tsx#L19-L162) · [Regras das ligações](../../supabase/migrations/20261024010000_direct_calls.sql#L16-L89) · [Recebimento](../../src/components/Social/DirectCallOverlay.tsx#L69-L130) · [Notificações](../../src/hooks/useDirectCalls.ts#L178-L222) · [Perfil](../../src/components/Profile/ProfileStudio.tsx#L116-L460) · [Coleção](../../src/services/cosmetics.ts#L1-L30)

## Três espaços de conversa

| Espaço | Quem recebe | Conteúdo e histórico |
| --- | --- | --- |
| Conversa geral | A comunidade com conta ativa | Texto. O servidor guarda as mensagens e a tela carrega as 100 mais recentes. |
| Mensagem direta | As duas contas da conversa | Texto, histórico no servidor e contagem de não lidas. A tela carrega as 100 mensagens mais recentes da dupla. |
| Chat da call | Quem está conectado à sala no momento do envio | Texto e imagens JPG, PNG, WebP ou GIF de até 4 MB. A sessão mantém até 120 itens em memória. Quem chega depois não recebe o histórico anterior. |

O texto aceita até 2.000 caracteres nos três espaços. A caixa de conversas reúne até 30 contatos com base nas 300 mensagens diretas mais recentes. A busca usa o nome do contato. As conversas exibem datas e horários e tentam recuperar mensagens após perda de conexão. **Enter** envia e **Shift + Enter** insere uma linha.

[Caixa de conversas](../../src/components/Social/SocialInbox.tsx#L22-L118) · [Envio e sincronização](../../src/components/Social/SocialMessageView.tsx#L58-L218) · [Consultas e limites](../../src/services/social.ts#L115-L209) · [Chat da call](../../src/hooks/useRoomChat.ts#L6-L42)

## Dentro da call

Ao **entrar na sala**, o app primeiro conecta e então tenta ativar o microfone. A câmera começa desligada. Se faltar permissão, a pessoa permanece na call e pode tentar novamente. Há avisos de áudio bloqueado, falha de captura, reconexão e encerramento da conexão.

Na **galeria**, a câmera ocupa o lugar do avatar. Quem fala recebe destaque. Cada pessoa escolhe entre **Preencher** e **Priorizar 16:9**, pode focar uma pessoa ou transmissão e voltar à grade. O cabeçalho permite copiar o link da sala, consultar participantes e abrir música, jogos ou chat.

O **menu de cada participante** permite silenciar ou ajustar a voz só para quem está ouvindo. Voz e áudio da transmissão têm controles separados de 0% a 600%. Ganhos altos podem distorcer. **Deafen** silencia a escuta local e preserva os volumes individuais. O microfone tem controle próprio.

O **compartilhamento de tela** oferece 720p30, 1080p30 e 1080p60. O padrão é 1080p30. É possível transmitir várias telas na mesma sala. Cada espectador escolhe **Assistir**, alterna entre transmissões e pode parar de receber áudio e vídeo individualmente. Há tela cheia, janela separada e picture-in-picture quando disponíveis. A captura de áudio depende do sistema e do navegador.

[Conexão e microfone](../../src/hooks/useLiveKitRoom.ts#L82-L258) · [Controles da call](../../src/components/Call/CallScreen.tsx#L764-L925) · [Volume individual](../../src/components/Participants/ParticipantContextMenu.tsx#L72-L92) · [Qualidade](../../src/services/livekit.ts#L132-L153) · [Transmissões](../../src/components/ScreenShare/ScreenShareStage.tsx#L142-L230)

### Música da sala

O player aceita links do YouTube e YouTube Music, incluindo faixas, playlists públicas e links com tempo inicial. A fila comporta **20 links e até 200 faixas resolvidas**. Cada pessoa reproduz o conteúdo no próprio dispositivo pelo player incorporado do YouTube.

| Alcance | Ações |
| --- | --- |
| Toda a sala | Adicionar ou remover itens, selecionar faixa, tocar, pausar, avançar, voltar, mudar posição e repetir. |
| Só neste dispositivo | Ajustar o volume de 0% a 100%, interromper a escuta ou voltar a ouvir. Minimizar mantém o miniplayer visível, inclusive na comunidade. Fechar interrompe a escuta local. |

A fila continua enquanto houver participantes na sala. Ao entrar ou reconectar, o player recebe a posição compartilhada. O navegador pode exigir um toque para liberar o áudio. Restrições de incorporação e anúncios podem afetar a reprodução.

[Player e fila](../../src/components/Music/MusicPanel.tsx#L218-L633) · [Limites](../../src/music/model.ts#L1-L5) · [Sincronização](../../README.md#L296-L307)

### Central de jogos

Dentro da call, a central permite buscar por título ou subtítulo, filtrar por categoria e percorrer páginas de seis jogos. A mesa ativa mostra a quantidade de jogadores e a ação **Retomar**.

| Jogo | Pessoas na mesa | Experiência |
| --- | --- | --- |
| [ODIN · Clãs Kiwi](../../src/components/Games/OdinStage.tsx) | 2–6 | Combinar cartas, superar a jogada anterior e esvaziar a mão. |
| [Gartic Kiwi](../../src/components/Games/GarticStage.tsx#L101-L168) | 2–12 | Desenho e palpites no modo clássico ou por equipes. Telefone sem fio exige pelo menos 3 pessoas. Aceita palavras personalizadas. |
| [Impostor](../../src/components/Games/ImpostorStage.tsx) | 3–12 | Palavras privadas parecidas ou papel explícito de impostor, discussão e votação. |
| [Codenames](../../src/components/Games/CodenamesStage.tsx) | 4–12 | Duas equipes, pistas e uma chave secreta para identificar palavras. |
| [Coup · Corte Kiwi](../../src/components/Games/CoupStage.tsx) | 2–6 | Blefes, contestações, bloqueios, influências e tempo de decisão configurável. |
| [Poker](../../src/components/Games/PokerStage.tsx) | 2–6 | Texas Hold’em com fichas fictícias, apostas obrigatórias e tempo configuráveis, guia de mãos e resultado. |
| [Exploding Kiwi](../../src/components/Games/ExplodingKiwiStage.tsx) | 2–5 | Compra de cartas, defesas, eliminação e escolha de baralho e expansões. |
| [Truco Mineiro](../../src/components/Games/TrucoMineiroStage.tsx#L49-L63) | 4 | Duas duplas, manilhas fixas e partida até 12 pontos. |
| [ITO](../../src/components/Games/ItoGameStage.tsx#L147-L151) | 2–8 | Temas da mesa, dicas, ordenação coletiva, votação e revelação de números. |
| [The Mind](../../src/components/Games/TheMindStage.tsx) | 2–4 | Grupo cooperativo que joga cartas em ordem crescente sem revelar os números. |

Cada pessoa pode optar por **assistir a um jogo** mantendo a call. Quem organiza pode mover jogadores para a plateia. Só a própria pessoa pode voltar a participar. A saída durante uma partida pede confirmação e informa a consequência específica do jogo.

A mesa tem avisos de turno e câmeras recolhíveis. Em caso de queda, a **recuperação da partida** pode pausar o jogo e aguardar até 90 segundos pelo retorno. Abrir a central interrompe a recepção das transmissões remotas, exceto as mantidas em visualização externa. Iniciar outro jogo aciona o encerramento da mesa anterior.

[Catálogo](../../src/components/Games/RoomGamesHub.tsx#L159-L425) · [Limites e participação](../../src/games/gameParticipation.ts#L1-L42) · [Recuperação](../../src/components/Games/GameRecoveryStatus.tsx#L29-L48) · [Efeito nas transmissões](../../src/components/Call/CallScreen.tsx#L309-L324) · [Troca de jogo](../../src/components/Call/CallScreen.tsx#L663-L717)

## Configurações e diagnóstico

A página de configurações fica na barra de controles da call. As escolhas de dispositivos, tratamento de voz, qualidade, layout e atalhos ficam salvas localmente.

| Seção | Controles disponíveis |
| --- | --- |
| Voz e áudio | Entrada, perfis Voz natural, Reduzir ruído e Sem tratamento, ajustes independentes de ruído, eco e ganho, sensibilidade, medidor e retorno local. Saídas separadas para voz e transmissão quando o dispositivo permite. |
| Vídeo e transmissão | Webcam e qualidade da próxima transmissão. |
| Atalhos | Microfone, deafen, câmera, tela e saída. Todos começam sem combinação definida. |
| Desempenho | **Economizar enquanto jogo** vem ativado por padrão. Suspende vídeos remotos e animações quando a call fica oculta, preservando voz, áudio das transmissões e vídeos em janelas externas. |
| Aplicativo | Efeitos sonoros, instalação, atualizações e, no Windows, sobreposição de participantes em jogos compatíveis. |

O diagnóstico aberto coleta amostras a cada dois segundos enquanto a página está visível. Mostra latência, perda de pacotes, taxas de envio e recebimento. O desktop acrescenta CPU e memória dos processos. É possível copiar o relatório localmente.

[Configurações](../../src/components/Settings/SettingsModal.tsx#L198-L559) · [Preferências locais](../../src/storage/preferences.ts#L31-L34) · [Suspensão de vídeo](../../src/hooks/useDesktopPerformanceMode.ts#L8-L68) · [Diagnóstico](../../src/components/Settings/PerformancePanel.tsx#L20-L136)

## Administração e moderação

- **Administradores e proprietário** têm acesso a Visão geral, Usuários, Convites e Atividade. O painel mostra contas ativas, convites disponíveis, salas com credenciais emitidas e eventos das calls nas últimas 24 horas.
- **Convites de conta** podem ser vinculados a um e-mail, valer por 1, 3, 7 ou 30 dias ou ficar sem vencimento. Cada chave permite uma ativação. É possível copiar o link ao criar, consultar o histórico e revogar chaves disponíveis.
- **Contas** podem ser suspensas e reativadas. Só o proprietário pode promover ou remover administradores. A conta do proprietário fica protegida contra alteração de papel e suspensão.
- **Desconectar da call** exige que o proprietário ativo esteja na mesma sala e confirme a ação. A pessoa removida volta à home e pode entrar novamente. A conta continua ativa. O servidor registra as ações administrativas em auditoria.

[Painel](../../src/components/Admin/AdminDashboard.tsx#L155-L249) · [Permissões e auditoria](../../supabase/functions/admin/index.ts#L44-L137) · [Moderação da call](../../supabase/functions/_shared/roomModeration.ts#L45-L85)

## Plataformas e distribuição

| Plataforma | Como funciona |
| --- | --- |
| Site e PWA | O app pode ser instalado pelo navegador compatível. O cache permite abrir a interface pública offline. Conversas, calls e partidas dependem de internet. A atualização aguarda o fim das calls e verifica se outras abas estão ocupadas. |
| Celular | A navegação principal passa para a base da tela até 700 px. A lista de conversas e a conversa aberta ocupam telas separadas. Na call, o player expandido oculta a barra de controles até 720 px. |
| Android | O APK para Android 8 ou superior abre o site pelo navegador do sistema em uma Trusted Web Activity. Aceita links HTTPS do Ford Kall e `fordkall://`. Áudio em segundo plano, tela bloqueada, Bluetooth e captura de tela dependem do aparelho e navegador. |
| iPhone e iPad | A instalação orientada usa o Safari e a opção **Adicionar à Tela de Início**. A comunicação segue as capacidades do navegador. |
| Windows | Electron com instalador x64 ou versão portátil, bandeja, seletor de tela ou janela, áudio do sistema opcional, atalhos globais e sobreposição em jogos compatíveis. A atualização automática está disponível na versão instalada pelo Setup. A portátil exige troca manual do executável. |
| macOS | Electron universal para Intel e Apple Silicon. Atualização manual por nova versão. O seletor próprio restringe a captura de áudio do sistema ao Windows. |

O site oferece a instalação antes do login e pelo menu da home. Os atalhos do navegador funcionam com a página em foco. No desktop, o registro global fica ativo durante a call.

[Downloads](../../src/components/ui/DesktopDownloads.tsx#L24-L95) · [PWA](../../src/pwa/store.ts#L95-L117) · [Layout móvel](../../src/components/Social/SocialHome.css#L1451-L1648) · [Player móvel](../../src/styles.css#L3737-L3770) · [Android](../../android/app/src/main/AndroidManifest.xml#L3-L42) · [Áudio no desktop](../../electron/main.cjs#L341) · [Atalhos e atualizações](../../electron/main.cjs#L705-L738)

## Diferenças em relação ao README

| Tema | O que o código atual confirma |
| --- | --- |
| Jogos | A [lista inicial](../../README.md#L24-L25) cita sete jogos. [A central na call](../../src/components/Call/CallScreen.tsx#L943-L974) também oferece ODIN, Gartic Kiwi e Impostor, totalizando dez. |
| Ganho de áudio | O [resumo](../../README.md#L16) fala em 400%. O [controle atual](../../src/components/Participants/ParticipantContextMenu.tsx#L75-L86) chega a 600%, como já indica a [nota de versão](../../README.md#L72). |
| Histórico do chat | A [limitação de histórico](../../README.md#L321-L325) se aplica ao chat da call. [Geral e mensagens diretas](../../src/services/social.ts#L115-L169) têm armazenamento no servidor. |
| Chamadas e favoritos | O resumo de funcionalidades não detalha as [chamadas diretas, favoritos e Não perturbe](../../supabase/migrations/20261024010000_direct_calls.sql#L1-L62). Esses recursos estão conectados à home atual. |
| Desktop | A [lista de tecnologias](../../README.md#L43-L52) identifica Electron com Windows. A [distribuição do site](../../src/components/ui/DesktopDownloads.tsx#L60-L84) também oferece macOS universal. |
