# Desempenho do Ford Kall

Veja as [medições da implementação e o roteiro de validação](app/README.md). O restante deste documento registra a referência histórica. O script atual compara a importação sob demanda com uma compilação do mesmo código que antecipa o LiveKit.

**Começaria pela entrada na call.** Hoje, mesmo quem acabou de salvar o perfil precisa aguardar uma nova gravação para pedir acesso à sala. Em seguida, reduziria as consultas do chat e o peso das artes dos jogos.

Estudo local da versão 1.5.2, revisão `5eadc65`. Os experimentos medem bytes em memória. O tempo até ouvir alguém, o consumo em dispositivos físicos e o custo nos servidores ainda precisam de validação. O app publicado continua igual.

## Primeiras mudanças

1. **Entrar sem regravar o perfil.** A [entrada](../../src/App.tsx#L52) espera [consultar o usuário, atualizar o perfil e relê-lo](../../src/services/supabase.ts#L114). Salvar só quando houver edição e manter a [validação da conta no servidor](../../supabase/functions/livekit-token/index.ts#L112). Comparar do clique até os controles responderem e até o primeiro áudio remoto, com uma segunda pessoa falando. Testar convite, ligação direta e perfil recém-editado.
2. **Evitar baixar a conversa inteira repetidamente.** Além das atualizações em tempo real, a [conversa visível](../../src/components/Social/SocialMessageView.tsx#L80) consulta até 100 mensagens a cada 4 segundos. Em uma simulação com 100 mensagens de uma pessoa, 15 ciclos geraram 45 operações em um minuto, entre [mensagens, perfis e cosméticos](../../src/services/social.ts#L77). Buscar mudanças desde a última mensagem e reaproveitar perfis por sessão. Medir requisições e bytes por minuto com a conversa parada. Ao reconectar, conferir mensagens ausentes, duplicatas e contadores de leitura.
3. **Servir imagens por tamanho de uso.** A [capa de Exploding Kiwi](../../src/components/Games/RoomGamesHub.tsx#L123) usa um PNG de 1.254 × 1.254 px para ocupar [até 140 × 115 px](../../src/components/Games/RoomGamesHub.css#L305). A economia ocorre quando a arte é exibida. Conferir transparência e nitidez no catálogo, no lobby e ao ampliar uma carta.

| Artes de Exploding Kiwi | PNG atual | WebP experimental |
| --- | ---: | ---: |
| Capa do catálogo em resolução dupla | 2.423.984 B | 33.702 B |
| Sete artes na resolução original | 14.277.535 B | 2.391.960 B |
| Sete cartas, capa e lobby em tamanhos próprios | 14.277.535 B | 722.412 B |

Cada linha é uma comparação independente. Na última, as sete artes originais dão origem a nove arquivos, com redução total de **94,9%**. O teste usou qualidade 82, canal alfa 100, esforço 5 e redimensionamento proporcional até 490 × 700 px para cartas, 280 × 230 px para a capa e 860 × 1.040 px para o lobby.

## Carregamento do site e do aplicativo

Experimentei separar as funções de convite em [livekit.ts](../../src/services/livekit.ts#L18), usadas por [App](../../src/App.tsx#L8) e [SocialHome](../../src/components/Social/SocialHome.tsx#L9), e carregar o SDK de chamadas só ao [entrar na sala](../../src/hooks/useLiveKitRoom.ts#L82).

| JavaScript e CSS, em bytes com gzip | Atual | LiveKit adiado |
| --- | ---: | ---: |
| Abertura | 302.786 | 174.765 |
| Início social além da abertura | 18.036 | 18.045 |
| Call além da abertura | 117.833 | 255.952 |
| Todos os arquivos JS e CSS | 542.795 | 552.896 |

A abertura fica **42,3% menor**, mas a primeira call passa a depender de um download maior. Cada rota foi comparada separadamente com a abertura. O [cache do PWA](../../scripts/build-pwa.mjs#L10) ainda inclui todo o JS e CSS [após o carregamento](../../src/pwa/store.ts#L218). Testar o pré-carregamento ao abrir a prévia da sala e o comportamento se o download falhar. Comparar a primeira visita e o retorno com cache, inclusive no [Android](../../android/app/src/main/java/dev/elevena3/fordkall/FordKallActivity.java#L8), que abre a versão web.

## Segunda etapa

| Frente | Mudança proposta e verificação |
| --- | --- |
| Jogos | A [call monta dez controladores](../../src/components/Call/CallScreen.tsx#L215), mesmo sem partida. Medir [mensagens de sincronização](../../src/hooks/useRoomGameProtocol.ts#L318) ao entrar. Carregar o jogo ativo sob demanda e validar espectadores, entradas tardias e recuperação. |
| Salas | O [diretório](../../supabase/functions/call-directory/index.ts#L16) lê todos os códigos públicos antes de [verificar se precisa atualizar o cache](../../supabase/functions/_shared/callDirectory.ts#L33). Adiar essa leitura até obter a reserva. Contar consultas com vários usuários simultâneos e garantir que salas privadas continuem fora da lista pública. |
| Windows instalado | A [verificação de atualização](../../electron/main.cjs#L891) pode aguardar 15 s se a consulta demorar. Testar abrir a versão atual durante a busca e medir até a janela responder. Preservar a proteção contra reinício durante a call. |

## Como reproduzir

Na raiz do projeto, com as dependências instaladas, execute os comandos abaixo. A referência usou Node 23.7.0, Vite 8.2.1 e Sharp 0.35.3.

```sh
node docs/experiencia/medir.mjs
node --experimental-strip-types --test scripts/performance.test.mjs
```

O [script](medir.mjs) compara duas compilações em memória e as variantes de imagem. Ele soma cada arquivo estático do manifesto do Vite uma única vez por rota, comprimindo cada um com gzip. A transformação experimental depende da estrutura do código nessa revisão. A simulação do chat foi separada, com respostas fictícias do banco.

Os [cinco testes de desempenho](../../scripts/performance.test.mjs) passaram. Na próxima rodada, registrar a mediana e o percentil 95 nas mesmas condições de rede e dispositivo. Usar o [painel de diagnóstico](../../src/components/Settings/PerformancePanel.tsx#L20) para comparar voz, câmera e tela compartilhada, inclusive após minimizar e retornar.
