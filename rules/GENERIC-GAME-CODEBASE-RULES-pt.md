# Regras Genéricas de Código de Jogo

Regras de arquitetura reutilizáveis para projetos de jogos mantíveis. Estas regras são destinadas a serem lidas por um modelo de IA antes de implementar um recurso e novamente antes de revisar o resultado.

O objetivo é simples: o código do jogo deve ser fácil para humanos e agentes de IA lerem, raciocinarem, atualizarem, depurarem e estenderem sem regressões acidentais.

Estas regras são intencionalmente genéricas. Elas se aplicam a jogos singleplayer e multiplayer, 2D e 3D, projetos ECS e não-ECS, React/R3F e outros renderers. Quando um projeto tiver regras locais mais fortes, siga as regras locais primeiro.

---

## Filosofia Central

### Regra 1: Prefira Simulação Orientada por Dados, Efeitos Colaterais Orientados por Eventos

A simulação do jogo deve ser orientada por estado explícito. Fatos únicos e efeitos colaterais entre domínios devem ser orientados por eventos tipados.

Use sistemas/funções normais para simulação contínua:

- movimento
- física
- mistura de animação
- ticking de IA
- ticking de fome/stamina/recursos
- interpolação
- sincronização de transform
- streaming de chunk ou nível
- seguimento de câmera

Use eventos para fatos únicos e comunicação entre domínios:

- dano ocorreu
- entidade morreu
- item coletado
- som solicitado
- efeito visual solicitado
- prompt de UI alterado
- mensagem de rede enfileirada
- save solicitado
- conquista/progressão ativada

Não force tudo através de eventos. Jogabilidade totalmente orientada por eventos frequentemente se torna mais difícil de rastrear do que sistemas ordenados simples. A regra preferida é:

> Simulação orientada por dados. Efeitos colaterais orientados por eventos.

### Regra 2: O Código Deve Revelar a Propriedade

Cada peça importante de estado deve ter um proprietário claro.

Antes de mudar o estado, saiba:

- Qual módulo possui este estado?
- Qual sistema é permitido escrevê-lo?
- Quais sistemas podem apenas lê-lo?
- Este é estado de gameplay persistente, estado de tempo de execução transitório ou estado puro de visualização?

Se dois sistemas escreverem o mesmo campo, pare e defina a propriedade antes de adicionar mais código.

### Regra 3: O Caminho Feliz Deve Ser Fácil de Ler

O código do jogo se torna difícil quando cada recurso é uma pilha de casos especiais. Prefira:

- funções pequenas e nomeadas
- cláusulas de guarda
- fases explícitas
- formas de dados simples
- nomes específicos de domínio
- módulos de propósito único

Evite esperteza que salva algumas linhas mas esconde a intenção.

### Regra 4: Favoreça Abstrações Chata e Locais

Adicione abstrações apenas quando elas reduzirem complexidade real.

Abstrações boas:

- removem lógica repetida
- nomeiam um conceito de domínio
- centralizam uma regra arriscada
- facilitam os testes
- deixam a propriedade mais clara

Abstrações ruins:

- escondem código simples por trás de nomes genéricos
- misturam domínios não relacionados
- existem apenas porque "talvez precisemos depois"
- exigem pular por muitos arquivos para depurar

---

## Limites de Arquitetura

### Regra 5: Separe Core, View, Platform e Tools

Use camadas arquitetônicas claras.

Estrutura recomendada:

```
txt
src/
  core/
    traits-or-state/
    systems/
    actions/
    events/
    data/
    math/
    physics/
  view/
    renderers/
    components/
    hud/
    effects/
  platform/
    audio/
    input/
    networking/
    persistence/
    browser-or-native/
  tools/
    debug/
    editors/
    inspectors/
  app/
    startup/
    game-loop/
    providers/
```

Nomes podem variar por projeto, mas os limites devem permanecer claros.

O core não deve importar de view, UI, ferramentas de debug, clientes de rede, módulos específicos de navegador ou adaptadores específicos de plataforma.

A direção da dependência deve geralmente ser:

```
txt
app -> view -> core
app -> platform -> core
tools -> core/view/platform
core -> shared utilities/data only
```

### Regra 6: A Lógica do Core Deve Ser Headless

A lógica de gameplay do core deve ser capaz de rodar sem o renderizador.

Módulos do core não devem depender de:

- imports de React ou framework de UI
- objetos de renderer a menos que sejam referências isoladas
- APIs do DOM como `window` ou `document`
- APIs de armazenamento do navegador
- APIs de áudio
- instâncias de clientes de rede
- painéis de debug

Se o core precisar dessas coisas, emita um evento ou chame um pequeno adaptador injetado.

### Regra 7: As Views Renderizam Estado, Elas Não Posseem Jogabilidade

Componentes de view devem:

- renderizar visuals
- inscrever-se em estado relevante para view
- registrar refs de cena ou refs de view
- chamar ações para comandos do usuário

Componentes de view não devem:

- conter regras de gameplay
- executar física
- mutar estado de jogo não relacionado diretamente
- possuir timers autoritativos
- duplicar lógica de sistema
- pesquisar estado de gameplay a cada frame, a menos que explicitamente necessário para um efeito visual-only

### Regra 8: Integrações de Plataforma São Adaptadores

Áudio, networking, persistência, analytics, APIs do navegador, APIs nativas e APIs de controlador são adapters de plataforma.

Adaptadores devem traduzir entre o mundo externo e conceitos de jogo. Eles não devem se tornar o local onde as regras de gameplay vivem.

Exemplos:

- Adaptador de rede recebe `player:hit` e o transforma em um evento de jogo tipado.
- Adaptador de áudio consome eventos `SoundRequested`.
- Adaptador de save consome eventos `SaveRequested` e lê um serializador.
- Adaptador de entrada escreve um `InputState` ou despacha comandos de entrada.

---

## Regras de ECS e Estado

Estas regras se aplicam diretamente a projetos ECS. Para projetos não-ECS, trate "trait/componente" como "objeto de estado" e "sistema" como "função de atualização de domínio".

### Regra 9: Estado Pertence a Um Só Lugar

Não divida o estado autoritativo de gameplay entre múltiplas armazenagens.

Bom:

- traits/components do ECS possuem o estado do jogo.
- armazenamento de UI possui estado de menu.
- adaptador de plataforma possui status de conexão.

Ruim:

- saúde do jogador no ECS, armazenamento de UI e cache de rede ao mesmo tempo
- inventário duplicado entre snapshot do servidor, armazenamento local e estado de entidade sem um proprietário de ponte
- refs de render usados como estado de gameplay

Se o estado for duplicado para desempenho ou networking, documente qual cópia é autoritativa e qual cópia é derivada.

### Regra 10: Mutações Vão Por Ações

Qualquer mutação de gameplay reutilizável deve ser uma ação.

Ações devem ser nomeadas após conceitos de jogador/jogo:

- `dealDamage`
- `healEntity`
- `pickupItem`
- `equipItem`
- `placeConstruction`
- `openContainer`
- `startAttack`
- `respawnPlayer`

Não embole lógica importante de mutação dentro de manipuladores de UI, manipuladores de rede ou sistemas aleatórios. Se mais de algumas linhas mutarem o estado do jogo, extraia uma ação.

### Regra 11: Sistemas Posseem Domínios

Um sistema deve ter um trabalho principal.

Sistemas bons:

- leiam um conjunto claro de estado
- escrevam apenas o estado que eles possuem
- rodem em uma fase conhecida
- tenham um comentário curto explicando dependências de ordem quando necessário

Sistemas ruins:

- atualizam movimento, áudio, UI, mensagens de rede e VFX em uma função
- escrevem campos possuídos por outro sistema
- dependem de estado oculto de módulo
- chamam diretamente camadas não relacionadas

### Regra 12: Modele Fases de Estado Explcitamente

Use fases ou tags explícitas em vez de pilhas de booleanos.

Bom:

```ts
type MotionPhase =
  | 'grounded'
  | 'jumping'
  | 'falling'
  | 'climbing'
  | 'attacking'
  | 'dead'
```

Ruim:

```ts
isGrounded
isJumping
isFalling
isClimbing
isAttacking
isDead
```

Quando as fases forem mutuamente exclusivas, represente-as como estado mutuamente exclusivo.

### Regra 13: Evite Grandes Sacolas de Estado de Propósito Misto

Se um objeto de estado tem campos possuídos por muitos sistemas, divida-o.

Sinais de aviso:

- muitos comentários não relacionados dentro de um objeto de estado
- campos válidos apenas durante uma fase
- muitos sistemas atualizando diferentes partes do mesmo objeto
- funções auxiliares difíceis de nomear porque a forma dos dados é muito ampla

Prefira formas de estado menores com propriedade clara.

---

## Regras de Eventos

### Regra 14: Eventos São Fatos Tipados, Não Sacolas de Strings

Eventos devem ser tipados e específicos de domínio.

Bom:

```ts
type GameEvent =
  | { type: 'entity_damaged'; target: EntityId; amount: number; source?: EntityId }
  | { type: 'entity_died'; entity: EntityId; cause: 'combat' | 'fall' | 'starvation' }
  | { type: 'sound_requested'; soundId: SoundId; position?: Vec3; volume?: number }
```

Ruim:

```ts
{ type: string; data: any }
```

Use strings para discriminantes, não para cargas úteis não tipadas.

### Regra 15: Eventos Devem Ter Uma Vida Clara

Cada fila de eventos deve responder:

- Quem emite este evento?
- Quem o consome?
- Quando ele é drenado?
- É consumido uma vez ou retido?
- O que acontece se nenhum consumidor existir?

Eventos únicos devem ser drenados exatamente uma vez em uma fase conhecida do loop de jogo.

### Regra 16: Eventos Cruzam Limites, Eles Não Substituem Estado

Eventos não devem ser usados como a única fonte de verdade para estado persistente.

Bom:

- `DamageEvent` acontece uma vez.
- `Health` armazena o estado resultante.

Ruim:

- replayando todos os eventos de dano a cada frame para determinar saúde atual.

Use eventos para dizer "isso aconteceu." Use estado para dizer "isso é verdade agora."

### Regra 17: O Core Emite Intenção, Os Adaptadores Executam Efeitos

Sistemas de core podem emitir:

- `SoundRequested`
- `VfxRequested`
- `NetworkMessageQueued`
- `CameraShakeRequested`
- `UiPromptChanged`
- `SaveRequested`

Sistemas de core não devem chamar diretamente:

- reprodução de áudio
- geração de partículas
- setters de estado do React
- métodos de envio de rede
- armazenamento do navegador
- mutação de gráfico de cena fora de refs possuídos

Módulos de ponte consomem eventos e chamam APIs de view/plataforma.

### Regra 18: Mantenha o Processamento de Eventos Ordenado

O loop de jogo deve mostrar a ordem de processamento de eventos claramente.

Exemplo:

```ts
inputPhase()
fixedSimulationPhase()
gameplayEventPhase()
networkOutboxPhase()
viewEventPhase()
visualSyncPhase()
audioPhase()
debugPhase()
```

Não drene eventos de lugares aleatórios. A ordem de eventos é parte do comportamento do jogo.

---

## Regras do Loop de Jogo

### Regra 19: O Loop de Jogo É Um Orquestrador, Não Um Aterro de Recursos

O loop de jogo deve principalmente chamar sistemas nomeados ou corredores de fase.

Bom:

```ts
runInputPhase(world, input)
runFixedSimulationPhase(world, fixedDelta)
runInteractionPhase(world, cameraSnapshot)
runPresentationPhase(world, frameDelta)
```

Ruim:

```ts
// 800 linhas de gameplay inline, prompts de UI, networking, áudio, debug e renderização
```

Se o loop de jogo crescer muito, extraia corredores de fase específicos de domínio.

### Regra 20: Use Ticks de Fase Explcitos

Separe simulação de taxa fixa de apresentação de taxa variável.

Taxa fixa:

- consumo de entrada
- movimento
- física
- timers de gameplay
- resolução de combate
- IA determinística

Taxa variável:

- suavização de câmera
- interpolação visual
- atualizações do mixer de animação
- atualizações de partículas
- fades de áudio
- tempo de shader
- renderização de debug

Nunca esconda simulação fixa dentro de componentes de view.

### Regra 21: Apenas Arquivos Aprovados Podem Ter Callbacks de Frame

Callbacks de frame devem ser centralizados.

Para projetos R3F:

- `useFrame` deve existir apenas no módulo de loop de jogo ou em módulos aprovados de render-only.
- Qualquer exceção deve ser apenas visual, documentada e revisada.

Para outros mecanismos:

- centralize o registro de atualização.
- evite componentes registrando lógica de gameplay por frame oculto.

---

## Tempo, Aleatoriedade E Determinismo

### Regra 22: Nenhum Tempo Bruto Nos Sistemas de Gameplay

Sistemas de gameplay devem receber tempo do loop de jogo.

Bom:

```ts
movementSystem(world, fixedDelta)
```

Ruim:

```ts
const now = Date.now()
```

Relógios brutos são aceitáveis apenas em adaptadores de plataforma, profiling, telemetria e timestamps de persistência.

### Regra 23: Nenhuma Aleatoriedade Bruta Nos Sistemas de Gameplay

Use fontes de RNG nomeadas.

Categorias recomendadas de RNG:

- RNG de gameplay com seed
- RNG de geração procedural com seed
- RNG autoritativo do servidor
- RNG apenas cosmético

`Math.random()` é aceitável apenas para efeitos cosméticos que não afetam gameplay, networking, saves ou reprodutibilidade. Mesmo assim, prefira um helper nomeado como `randomCosmetic()`.

### Regra 24: Geração Procedural Deve Ser Reprodutível

A geração de mundo procedural deve tomar entradas explícitas:

- seed
- coordenadas de chunk/nível
- parâmetros de biome/domínio
- versão de geração se necessário

As mesmas entradas devem produzir as mesmas saídas.

---

## Estrutura de Arquivo e Módulo

### Regra 25: Organize Por Responsabilidade

Use pastas que comuniquem responsabilidade.

Responsabilidades comuns:

- `data`: definições estáticas e registros
- `actions`: mutações reutilizáveis
- `systems`: lógica por tick
- `events`: eventos tipados e filas
- `renderers`: mapeamento de entidade para view
- `components`: peças reutilizáveis de UI/view
- `adapters`: pontes de plataforma
- `debug`: ferramentas apenas para desenvolvimento
- `utils`: helpers genéricos sem propriedade de domínio

Não coloque lógica de domínio em `utils` apenas porque é compartilhada. Se um helper conhece sobre inventory, combate, física ou quests, ele pertence a esse domínio.

### Regra 26: Arquivos Devem Ter Uma Razão Clara Para Existir

Um arquivo deve geralmente responder a uma pergunta.

Bom:

- `inventory-actions.ts`: como o inventory muda
- `movement-system.ts`: como a velocidade é produzida
- `damage-events.ts`: tipos de evento de dano e fila
- `audio-bridge.ts`: como eventos de som se tornam reprodução de áudio

Ruim:

- `helpers.ts`
- `misc.ts`
- `game-stuff.ts`
- arquivos massivos que misturam muitos domínios

### Regra 27: Divida Arquivos Antes Que Eles Se Tornem Difíceis de Revisar

Arquivos grandes não são automaticamente ruins, mas precisam de estrutura mais forte.

Considere dividir quando:

- um arquivo passa de 300 a 500 linhas
- múltiplos domínios compartilham o arquivo
- exportações são usadas por módulos não relacionados
- revisão requer rolar por seções não relacionadas
- comentários são usados para criar muitos mini-arquivos dentro de um arquivo

---

## Regras de Nomeação

### Regra 28: Nomes Devem Ser Específicos de Domínio

Prefira nomes que descrevam o conceito do jogo.

Bom:

- `startAttack`
- `enterClimbing`
- `canPlaceWall`
- `consumeFood`
- `syncRemotePlayers`

Ruim:

- `handleThing`
- `processData`
- `updateStuff`
- `doAction`
- `manager`

### Regra 29: Nomes Booleanos Devem Ler Como Perguntas

Bom:

- `isGrounded`
- `hasLineOfSight`
- `canPlace`
- `shouldRespawn`

Ruim:

- `groundedFlag`
- `placement`
- `valid`

### Regra 30: Evite Formas de Objeto Sem Nome

Formas de objeto reutilizáveis devem ser nomeadas.

Bom:

```ts
interface CameraSnapshot {
  position: Vec3
  forward: Vec3
}
```

Ruim:

```ts
function update(x: { a: number; b: number; c: number }) {}
```

Formas inline são boas para código local tiny, não para contratos de domínio.

---

## Regras de UI e HUD

### Regra 31: UI Lê Estado Através de Ganchos Ou Pontes

UI não deve pesquisar estado de gameplay a cada frame por padrão.

Preferido:

- inscreva-se em estado com ganchos/framework/ECS
- leia snapshots enviados por uma ponte throttled
- renderize de estado explícito de UI

Evite:

- loops de `requestAnimationFrame` em componentes de HUD
- duplicar cálculos de gameplay na UI
- armazenar verdade de gameplay no estado da UI

### Regra 32: Comandos de UI Chamam Ações

UI deve expressar intenção do usuário:

- craft item
- mover slot
- fechar menu
- respawn
- equipar item

A UI não deve implementar a mutação de gameplay em si mesma.

---

## Regras de Depuração e Ferramentas

### Regra 33: Ferramentas de Depuração Devem Ser Isoladas

Ferramentas de depuração devem viver em uma área de debug/tools e ser fáceis de excluir da produção.

Código de debug não deve:

- ser montado por padrão em produção
- mutar config através de `any`
- deixar grandes seções comentadas em arquivos de runtime
- introduzir loops de frame ocultos
- tornar-se necessário para gameplay

### Regra 34: Ajuste em Tempo de Execução Deve Ter Um Caminho de Promoção

Se um painel de debug altera valores de ajuste, deve haver um caminho claro para promover esses valores para config/dados.

Bom:

- painel de debug edita um objeto de ajuste em rascunho
- valores finais são copiados para config
- config permanece tipado

Ruim:

- painel de debug muta config global com conversões não verificadas
- valores ajustados só existem em variáveis de nível de módulo

---

## Regras de Segurança de Tipo

### Regra 35: `any` É Uma Ferramenta de Limite Apenas

Evite `any` na lógica de domínio.

Usos permitidos:

- limites de bibliotecas de terceiros
- saída de carregador de ativos não tipados
- análise de payload de rede antes da validação
- código de migração temporária com um comentário e follow-up

Se `any` for necessário, contenha-o em um adaptador pequeno e converta-o para um tipo nomeado antes de entrar na lógica de domínio.

### Regra 36: Analise Dados Externos Antes de Confiar NelEles

Dados externos incluem:

- mensagens de rede
- arquivos de save
- parâmetros de URL
- armazenamento local
- JSON autorizado pelo editor
- payloads de analytics

Valide ou normalize dados externos na fronteira. Não deixe formas não confiáveis se espalharem pela base de código.

---

## Regras de Performance

### Regra 37: Otimize a Propriedade Antes da Micro-Otimização

Problemas de performance são frequentemente problemas de arquitetura primeiro.

Antes de micro-otimizar, verifique:

- Isso está rodando mais vezes do que necessário?
- Este estado está causando renders desnecessários?
- Esta lógica está na camada errada?
- Esta alocação está dentro de um laço quente?
- Isso pode ser movido para um sistema, worker, pool ou cache?

### Regra 38: Caminhos Quentes Evitam Alocações

Laços por-frame e por-entidade devem evitar alocações desnecessárias.

Prefira:

- vetores/arrays reutilizáveis
- pools de objetos para efeitos frequentes
- consultas em cache onde suportado
- referências de config estáveis

Mas não sacrifique clareza sem uma razão medida.

### Regra 39: Efeitos Que Aparecem Often Use Pools

Efeitos visuais frequentes devem usar pooling.

Exemplos:

- números de dano
- faíscas
- passos
- flashes de impacto
- projéteis
- partículas

UI e menus infrequentes não precisam de pooling.

---

## Regras de Multiplayer e Persistência

### Regra 40: A Autoridade do Servidor Deve Ser Explícita

Para recursos multiplayer, documente qual lado possui a verdade.

Exemplos:

- saúde autoritativa do servidor
- movimento predito pelo cliente
- cosméticos apenas do cliente
- alterações de inventário aprovadas pelo servidor

Nunca esconda decisões de autoridade em código aleatório do cliente.

### Regra 41: Código de Rede É Uma Ponte, Não Gameplay

Manipuladores de rede devem:

- validar mensagens
- converter mensagens para ações/eventos
- sincronizar estado autoritativo

Manipuladores de rede não devem:

- duplicar regras de gameplay
- disparar diretamente efeitos apenas de renderer a partir do estado central
- mutar muitos domínios não relacionados inline

### Regra 42: Salvos Usam Serializadores

Persistência deve usar serializadores/desserializadores explícitos.

Não deixe a lógica de save percorrer estado arbitrário sem propriedade nomeada. Cada domínio persistido deve possuir como ele salva e restaura seus dados.

---

## Regras de Teste e Revisão

### Regra 43: Build, Lint e Testes São Portas

Trabalho de IA não está completo até que as verificações relevantes passem.

Portas mínimas:

```txt
npm run build
npm run lint
npm test, se disponível
```

Comandos equivalentes devem ser usados para projetos não-JavaScript.

Se uma porta não puder rodar, a resposta final deve dizer por quê.

### Regra 44: Adicione Testes Onde Insetos Seriam Caros

Priorize testes para:

- regras puras
- ações
- serializadores
- geração procedural
- inventory/crafting
- matemática de combate
- validação de mensagens de rede
- migração de save/load

Visuais pesados de renderer podem usar testes de fumaça, screenshots ou verificação manual quando testes unitários não forem práticos.

### Regra 45: Revise Por Arquitetura, Não Apenas Por Insetos

A revisão de código deve verificar:

- Isso preserva os limites de camada?
- A propriedade está clara?
- O estado de gameplay ficou fora de armazenamentos de UI/platform?
- Os efeitos colaterais são orientados por eventos onde apropriado?
- O loop de jogo ainda é legível?
- Os tipos são nomeados e úteis?
- Tempo e aleatoriedade estão controlados?
- O código de debug está isolado?
- Build/lint/testes estão passando?

---

## Fluxo de Trabalho de Implementação de Recurso Para Agentes de IA

Ao implementar um recurso:

1. Leia as regras locais e este documento.
2. Identifique o proprietário do domínio.
3. Identifique o estado que já existe.
4. Decida se o recurso precisa de estado, ações, sistemas, eventos, código de view, adaptadores de plataforma ou testes.
5. Mantenha a simulação orientada por dados.
6. Use eventos tipificados para efeitos colaterais únicos e cruzamentos de fronteiras.
7. Mantenha o núcleo sem interface gráfica (headless).
8. Adicione ou atualize ações reutilizáveis em vez de embutir mutações.
9. Atualize o loop do jogo apenas adicionando sistemas ou corredores de fase nomeados.
10. Execute as verificações necessárias.

Ao revisar um recurso:

1. Procure por violações de limite primeiro.
2. Verifique a propriedade do estado.
3. Verifique se o uso de eventos e a vida útil dos eventos estão corretos.
4. Verifique se o código de UI/view possui acidentalmente jogabilidade.
5. Verifique se o loop de jogo cresceu demais.
6. Verifique a segurança de tipo nas fronteiras externas.
7. Verifique testes e verificação.
8. Recomende novas regras se o problema provavelmente se repetirá.

---

## Versão Resumida

Use isso como modelo mental:

- Núcleo é headless.
- Estado tem um proprietário.
- Sistemas executam simulação contínua.
- Ações executam mutações reutilizáveis.
- Eventos comunicam fatos únicos e efeitos colaterais.
- Views renderizam estado.
- Adaptadores de plataforma lidam com o mundo externo.
- Ferramentas de debug são isoladas.
- O loop de jogo orquestra fases nomeadas.
- Tempo e aleatoriedade são controlados.
- Build, lint e testes são portas.