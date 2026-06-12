# Regras de Arquitetura de Jogo R3F

Regras para construir Hollowlands — um jogo de sobrevivência em terceira pessoa multiplayer com estética inspirada em BotW, geração procedural de mundo, construção, combate, furtividade e escalada. Construído com React Three Fiber + Koota ECS + Física Rapier WASM (headless, não react-three/rapier).

Veja [GAME-CONTEXT.md](GAME-CONTEXT.md) para o contexto completo do jogo, direção de arte e inspirações de sobrevivência.

**Princípios centrais: ECS completo via Koota, KISS, DRY, funções reutilizáveis, Rapier para mundo de colisão/física, sistemas ECS personalizados para máquinas de estado de movimento.**

---

## Regra 1: Koota É a Única Fonte de Verdade — Não Zustand, Não Refs

**O problema (jogo anterior):** O estado estava fragmentado entre um objeto `world` manual, lojas Zustand e refs espalhados. Sistemas iteravam com loops `for (const id in world.fighters)` que não escalavam.

**A regra:** Todo o estado do jogo vive em traits koota em entidades. Zustand é usado apenas para estado puro de UI que não tem nada a ver com o mundo do jogo (menu aberto/fechado, configurações). Nunca armazene estado do jogo em Zustand.

```ts
import { trait, createWorld } from 'koota'

// Traits definem dados
const Position = trait({ x: 0, y: 0, z: 0 })
const Velocity = trait({ vx: 0, vy: 0, vz: 0 })
const Health = trait({ current: 100, max: 100 })
const IsPlayer = trait()
const IsEnemy = trait()

// World é o container
const world = createWorld()

// Entidades compostas por traits
const player = world.spawn(Position({ x: 100, y: 0, z: 50 }), Velocity, Health, IsPlayer)
```

**Consultas substituem loops for:**

```ts
// RUIM (jogo antigo) — iteração manual, pesquisa O(n), sem otimização de arquétipo
for (const id in world.fighters) {
  const fighter = world.fighters[id]
  fighter.position.x += fighter.velocity.vx * delta
}

// BOM — consulta koota com iteração baseada em arquétipo
world.query(Position, Velocity).updateEach(([pos, vel]) => {
  pos.x += vel.vx * delta
  pos.z += vel.vz * delta
})
```

---

## Regra 2: Nunca Assine Zustand no Nível do Componente para Dados de Frame-Loop

**A regra:** Se os dados forem lidos dentro de `useFrame`, leia-os com `store.getState()` dentro do useFrame, não com o gancho no topo do componente. Isso impede re-renders em 60fps.

```ts
// RUIM — re-renderiza o componente 60x/seg
function CameraController() {
  const { rotation } = useCameraStore()
  useFrame(() => rotateCamera(rotation))
}

// BOM — zero re-renders
function CameraController() {
  useFrame(() => {
    const { rotation } = useCameraStore.getState()
    rotateCamera(rotation)
  })
}
```

**Quando você QUER a assinatura:** Componentes de UI (painel de inventário, exibição de saúde) que precisam ser re-renderizados. Use seletores com `shallow`:

```ts
import { shallow } from 'zustand/shallow'
const hp = usePlayerStore((s) => s.hp, shallow)
```

**Com koota:** Prefira `useTrait` de `koota/react` para dados de entidade em componentes React — ele lida com detecção de mudanças automaticamente:

```ts
import { useTrait } from 'koota/react'
function HealthBar({ entity }) {
  const health = useTrait(entity, Health) // re-renderiza apenas quando Health muda
  return <div style={{ width: `${(health.current / health.max) * 100}%` }} />
}
```

---

## Regra 3: Componentes São Wrappers Finos — Sistemas Posseem Toda a Lógica

**O problema:** Componentes contendo lógica de jogo como fechamentos, chamadas `useFrame` para física/movimento, e manipuladores de colisão com lógica inline.

**A regra:** Componentes fazem exatamente duas coisas:

1. Renderizam JSX (malha, geometria, material)
2. Sincronizam refs de entidade via `useEffect`

**Nenhuma lógica de jogo. Nenhum `useFrame`. Nenhuma leitura de estado além do que a view precisa.**

```ts
// CORRETO — wrapper fino, entidade koota impulsiona tudo
function PlayerView({ entity }: { entity: Entity }) {
  const groupRef = useRef<THREE.Group>(null)

  useEffect(() => {
    // Sincroniza a referência Three.js à entidade como um trait AoS
    entity.add(SceneRef(() => groupRef))
    return () => entity.remove(SceneRef)
  }, [entity])

  return (
    <group ref={groupRef}>
      <CharacterModel />
    </group>
  )
}

// ERRADO — lógica de jogo no componente
function PlayerView({ entity }: { entity: Entity }) {
  useFrame((_, delta) => {
    // Isso pertence a um sistema
    const pos = entity.get(Position)
    groupRef.current.position.set(pos.x, pos.y, pos.z)
  })
}
```

Sistemas são funções puras que consultam o mundo e mutam traits:

```ts
// systems/movement.ts
export function movementSystem(world: World, delta: number) {
  world.query(Position, Velocity).updateEach(([pos, vel]) => {
    pos.x += vel.vx * delta
    pos.z += vel.vz * delta
  })
}
```

---

## Regra 4: Apenas Um useFrame Orquestrador — Nunca em Componentes

**A regra:** `useFrame` existe em exatamente um lugar: `GameLoop.tsx`. Ele chama todos os sistemas em uma ordem definida e explícita.

```ts
// systems/game-loop.tsx — O ÚNICO arquivo com useFrame
export default function GameLoopSystem() {
  const accum = useRef(0)
  const TICK = 1 / 60

  useFrame((_, delta) => {
    accum.current += delta
    while (accum.current >= TICK) {
      accum.current -= TICK
      // Sistemas de taxa fixa — determinísticos, a ordem importa
      inputSystem(world, TICK)
      movementSystem(world, TICK)        // calcula velocidade desejada
      physicsStepSystem(world, TICK)     // avança o mundo Rapier, aplica controlador de personagem
      syncPhysicsSystem(world)           // copia posições do corpo Rapier de volta para traits Position
      climbingSystem(world, TICK)
      stealthSystem(world, TICK)
      combatSystem(world, TICK)
      projectileSystem(world, TICK)
      constructionSystem(world, TICK)
    }

    // Sistemas de taxa variável — apenas visual
    syncTransformSystem(world)
    animationSystem(world, delta)
    chunkLoadingSystem(world)            // também gerencia ciclo de vida de colisores de chunk
  })

  return null
}
```

**Se você sentir vontade de adicionar `useFrame` a um componente, pare.** Extraia a lógica para um sistema e chame-o do GameLoop.

---

## Regra 5: Substitua setTimeout por Temporizadores Baseados em Frame

**A regra:** Use um trait `Timer` tiqueado por um `timerSystem`, não `setTimeout`. Isso respeita a pausa, é determinístico (crucial para multiplayer) e nunca dispare em entidades destruídas.

```ts
const Timer = trait({ remaining: 0, action: '' })

// systems/timer.ts
export function timerSystem(world: World, delta: number) {
  world.query(Timer).updateEach(([timer], entity) => {
    timer.remaining -= delta
    if (timer.remaining <= 0) {
      handleTimerExpired(entity, timer.action)
      entity.remove(Timer)
    }
  })
}

// Uso — adicione o trait Timer à entidade
entity.add(Timer({ remaining: 2.0, action: 'respawn' }))
```

---

## Regra 6: Conecte Estado ECS à UI Via Hooks Koota React

**Para estado visual por entidade (barras de HP, barras de stamina):** Use `useTrait` de `koota/react` — ele re-renderiza apenas quando o trait muda.

```ts
import { useTrait } from 'koota/react'

function HealthBar({ entity }: { entity: Entity }) {
  const health = useTrait(entity, Health)
  if (!health) return null
  const ratio = health.current / health.max
  return <div className="health-bar" style={{ width: `${ratio * 100}%` }} />
}
```

**Para UI em lote que o React possui (placar, chat):** Envie snapshots para o Zustand em uma taxa throttled (10Hz máximo), nunca do loop de tick fixo.

**Para eventos únicos (morte, level up):** Use ações koota que disparam uma vez — elas são orientadas por eventos, não por frame.

---

## Regra 7: Use Ações Para Todas as Mutações de Estado — Mantenha-as Reutilizáveis

**O problema (jogo anterior):** A lógica estava embutida no local de chamada — o mesmo cálculo de dano aparecia em 3 sistemas diferentes. Nenhuma reutilização.

**A regra:** Toda mutação de estado é uma ação. Ações são funções puras que recebem o mundo e parâmetros, e mutam traits. Elas são reutilizáveis de qualquer local de chamada — sistemas, manipuladores de eventos, processadores de mensagens de rede.

```ts
// actions/combat.ts
export function dealDamage(attacker: Entity, target: Entity, baseDamage: number) {
  const armor = target.get(Defense)?.armor ?? 0
  const finalDamage = calculateDamage(baseDamage, armor)

  target.set(Health, (h) => ({ current: Math.max(0, h.current - finalDamage) }))

  if (target.get(Health)!.current <= 0) {
    target.add(IsDead)
  }
}

// actions/spawn.ts
export function spawnEnemy(world: World, x: number, z: number) {
  return world.spawn(
    Position({ x, y: 0, z }),
    Velocity,
    Health({ current: 50, max: 50 }),
    IsEnemy,
    AIController({ state: 'patrol' }),
  )
}

// actions/equipment.ts
export function equipItem(entity: Entity, item: Entity) {
  const slot = item.get(ItemSlot)?.slot
  if (!slot) return
  entity.add(Equipped(item))  // relação
  applyStatModifiers(entity, item)
}
```

**Regra prática:** Se você estiver prestes a escrever mais de 2 linhas de lógica de mutação inline em um sistema, extraia-a para uma ação.

---

## Regra 8: Sistemas Posseem Seus Domínios — Sem Sobreposição

Cada sistema tem posse exclusiva de traits específicos. Quando dois sistemas poderiam escrever o mesmo campo, atribua-o a exatamente um e tenha o outro se abstendo.

| Sistema | Posse |
| --- | --- |
| `inputSystem` | Lê dispositivos de entrada, escreve o trait `InputState` |
| `movementSystem` | Calcula o `Velocity` desejado a partir da entrada + direção da câmera |
| `physicsStepSystem` | Avança o mundo Rapier, executa o controlador de personagem com velocidade desejada |
| `syncPhysicsSystem` | Copia as posições dos corpos rígidos Rapier de volta para os traits `Position` |
| `chunkColliderSystem` | Cria/destroi colisores Rapier (terreno, rochas, árvores) quando chunks carregam/descarregam |
| `climbingSystem` | `ClimbState`, dreno de stamina durante escalada |
| `stealthSystem` | Trait `Visibilidade`, detecção de matos |
| `combatSystem` | `AttackState`, detecção de acertos, emite eventos de dano |
| `projectileSystem` | Posição de seta/projétil, vida útil, colisão |
| `constructionSystem` | Posicionamento de estrutura, progresso de construção |
| `aiSystem` | Transições de estado `AIController`, pathfinding |
| `syncTransformSystem` | Copia traits `Position`/`Rotation` para refs Three.js |
| `animationSystem` | Cruzamento de `AnimationAction` Three.js |
| `chunkLoadingSystem` | Carrega/descarrega chunks do mundo + dispara `chunkColliderSystem` |

Pontos de entrega claros, sem conflitos. `combatSystem` nunca escreve `Position`; `movementSystem` nunca escreve `Health`.

---

## Regra 9: Ciclo de Vida de Entidade Via Koota — Não Listas de ID no Zustand

**O jeito antigo:** O Zustand tinha `enemyIds[]`, o React renderizava da lista, o objeto world mantinha estado separado.

**O novo jeito:** O Koota gerencia o ciclo de vida completo. Consultas substituem listas de ID. Componentes React observam o mundo.

```ts
// Gerando
const enemy = world.spawn(Position({ x: 10, y: 0, z: 20 }), Health, IsEnemy, AIController)

// Destruindo
enemy.destroy() // o koota lida com a limpeza, as consultas atualizam automaticamente

// Renderizando no React — use useQuery de koota/react
function EnemyRenderer() {
  const enemies = useQuery(IsEnemy, Position)
  return enemies.map((entity) => <EnemyView key={entity} entity={entity} />)
}
```

Nenhuma sincronização manual de lista de ID. Nenhum `delete world.enemies[id]` + `set(state => ...)` em duas etapas.

---

## Regra 10: Manipuladores de Colisão Despacham Eventos, Não Lógica

**A regra:** Callbacks de colisão apenas registram o que aconteceu. Sistemas processam eventos no próximo tick.

```ts
// Traits de colisão
const CollisionEvent = trait({ type: '', targetEntity: 0 as Entity, data: {} as Record<string, unknown> })

// Em um componente — apenas adicione o trait, sem lógica
onCollisionEnter={(other) => {
  world.spawn(CollisionEvent({ type: 'hit', targetEntity: other.entity, data: { damage: 10 } }))
}}

// Em um sistema — processe e destrua entidades de evento
export function collisionProcessingSystem(world: World) {
  world.query(CollisionEvent).forEach((eventEntity) => {
    const event = eventEntity.get(CollisionEvent)
    if (event.type === 'hit') dealDamage(event.targetEntity, event.data.damage)
    eventEntity.destroy()
  })
}
```

---

## Regra 11: Modele Fases de Entidade Como Traits de Tag — Não Flags Planas

**O problema (jogo anterior):** Flags booleanas planas (`isDead`, `isStunned`, `isPushed`) com verificações de pulo crescentes em cada sistema.

**A regra:** Use traits de tag mutuamente exclusivos para fases de entidade. Sistemas filtram pela presença/ausência dessas tags.

```ts
// Tags de fase — mutuamente exclusivas
const PhaseIdle = trait()
const PhaseMoving = trait()
const PhaseCombat = trait()
const PhaseClimbing = trait()
const PhaseStunned = trait()
const PhaseDead = trait()

// Dados para estado específico de fase
const StunData = trait({ remaining: 0 })
const ClimbData = trait({ surface: '', stamina: 0 })

// Sistemas filtram naturalmente
export function movementSystem(world: World, delta: number) {
  // Apenas move entidades que estão na fase movendo
  world.query(PhaseMoving, Position, Velocity).updateEach(([pos, vel]) => {
    pos.x += vel.vx * delta
    pos.z += vel.vz * delta
  })
}

// Transições de fase via ações
export function stunEntity(entity: Entity, duration: number) {
  // Remova quaisquer tags de fase existentes
  clearPhase(entity)
  entity.add(PhaseStunned, StunData({ remaining: duration }))
}
```

---

## Regra 12: Todas as Constantes do Jogo Vivem em game-config.ts

**A regra:** Toda constante ajustável pertence ao objeto `GAME_CONFIG` em `src/game-config.ts`. Nenhum número mágico em sistemas, componentes ou inicializadores de traits.

```ts
export const GAME_CONFIG = {
  WORLD: {
    SEED: 42,
    CHUNK_SIZE: 64,
    RENDER_DISTANCE: 3,
  },
  CHARACTER: {
    MOVEMENT_SPEED: 5.0,
    CLIMB_SPEED: 2.0,
    CLIMB_STAMINA_DRAIN: 10, // por segundo
    STEALTH_DETECTION_RADIUS: 3.0,
  },
  COMBAT: {
    SWORD_DAMAGE: 25,
    ARROW_DAMAGE: 15,
    ARROW_SPEED: 20,
    ATTACK_COOLDOWN: 0.6,
    CRIT_MULTIPLIER: 1.5,
  },
  CONSTRUCTION: {
    GRID_SIZE: 1.0,
    WALL_HP: 200,
    FLOOR_HP: 150,
  },
  CAMERA: {
    DEFAULT_HEIGHT: 15,
    MIN_ZOOM: 8,
    MAX_ZOOM: 25,
    ROTATION_SPEED: 2.0,
  },
}
```

```ts
// RUIM — número mágico
if (dist < 3.0) detectPlayer()

// BOM — fonte única de verdade
if (dist < GAME_CONFIG.CHARACTER.STEALTH_DETECTION_RADIUS) detectPlayer()
```

---

## Regra 13: Efeitos Visuais Usam Pooling de Objetos — Nunca Zustand

**A regra:** Efeitos visuais (números de dano flutuantes, trilhas de seta, faíscas de impacto) que disparam várias vezes por segundo usam um pool de tamanho fixo como um array de trait koota. Componentes pré-montam todos os slots do pool. Um sistema de renderização dirige visibilidade e transformações diretamente nos refs.

```ts
// Trait para efeitos em pool
const FloatingText = trait({ active: false, text: '', x: 0, y: 0, z: 0, progress: 0 })

// Pré-gere o pool na inicialização
for (let i = 0; i < 20; i++) {
  world.spawn(FloatingText)
}

// Ação para ativar um slot
export function spawnFloatingText(world: World, text: string, x: number, y: number, z: number) {
  const slot = world.queryFirst(FloatingText, Not(IsActive))
  if (!slot) return // pool cheio
  slot.set(FloatingText, { active: true, text, x, y, z, progress: 0 })
  slot.add(IsActive)
}

// Sistema conduz a animação
export function floatingTextSystem(world: World, delta: number) {
  world.query(IsActive, FloatingText).updateEach(([ft], entity) => {
    ft.progress += delta / 1.0
    ft.y += delta * 2
    if (ft.progress >= 1) {
      ft.active = false
      entity.remove(IsActive)
    }
  })
}
```

**Quando NÃO fazer pool (Zustand/React state está bem):** UI de início/fim de rodada, atualizações de placar, interações de menu — qualquer coisa orientada por evento e infrequente.

---

## Regra 14: Geração Procedural Deve Ser Determinística e Baseada em Seed

**A regra:** Toda função de geração procedural toma a semente do mundo (ou uma sub-semente derivada) como entrada e produz saída idêntica para entrada idêntica. Nenhum `Math.random()` — use um PRNG com seed.

```ts
// RUIM — não determinístico, quebra multiplayer
const treeX = Math.random() * chunkSize

// BOM — determinístico, cada cliente gera o mesmo mundo
const rng = createSeededRNG(GAME_CONFIG.WORLD.SEED, chunkX, chunkZ)
const treeX = rng.next() * chunkSize
```

Isso é não-negociável para multiplayer. Se dois clientes gerarem terrenos diferentes, o jogo está quebrado.

---

## Regra 15: Escreva Funções Reutilizáveis — Nenhuma Duplicação Inline

**O problema (jogo anterior):** Código gerado por IA embutia a mesma lógica repetidamente em vez de extrair funções. Cálculos de distância, pesquisas de posição e fórmulas de dano eram copiados e colados entre sistemas.

**A regra:** Se uma lógica aparecer (ou puder aparecer) em mais de um lugar, extraia-a para uma função nomeada imediatamente. Não espere pela terceira ocorrência.

```ts
// RUIM — mesmo cálculo embutido em 4 sistemas
const dx = pos1.x - pos2.x
const dz = pos1.z - pos2.z
const dist = Math.sqrt(dx * dx + dz * dz)

// BOM — uma função, usada em todos os lugares
export function distance2D(a: { x: number; z: number }, b: { x: number; z: number }): number {
  const dx = a.x - b.x
  const dz = a.z - b.z
  return Math.sqrt(dx * dx + dz * dz)
}

// BOM — ação reutilizável
export function isInRange(a: Entity, b: Entity, range: number): boolean {
  const posA = a.get(Position)
  const posB = b.get(Position)
  if (!posA || !posB) return false
  return distance2D(posA, posB) <= range
}
```

Isso se aplica a:
- Utilitários de matemática (distância, lerp, clamp, normalize)
- Consultas de entidade (findNearestEnemy, getEquippedWeapon)
- Transições de estado (clearPhase, enterCombat)
- Validação (canAttack, canBuild, canClimb)

---

## Regra 16: Relações Para Grafos de Entidade

**A regra:** Use relações koota para modelar propriedade, hierarquia, alvo e contenção — não IDs de string armazenados em traits.

```ts
import { relation } from 'koota'

const ChildOf = relation({ autoDestroy: 'orphan' })  // Partes de estrutura → estrutura pai
const Equipped = relation()                            // Item → personagem usando-o
const Targeting = relation({ exclusive: true })        // Entidade → seu alvo atual
const Contains = relation({ store: { amount: 0 } })   // Slot de inventário → item com quantidade
```

```ts
// Construir hierarquia: parede pertence a uma base
const base = world.spawn(IsStructure, Position)
const wall = world.spawn(IsWall, Position, Health, ChildOf(base))

// Consulta: todos os itens equipados pelo jogador
const items = player.targetsFor(Equipped)

// Consulta: quem está apontando para esta entidade?
const attackers = world.query(Targeting(enemy))
```

---

## Regra 17: Nomeie Cada Formato de Dados — Nenhum Tipo de Objeto Inline

**A regra:** Toda forma de objeto reutilizável deve ser uma interface nomeada ou usar o tipo `TraitRecord` do koota, não anotações de tipo inline.

```ts
// RUIM — formas inline
const Position = trait({ x: 0 as number, z: 0 as number })

// BOM — nomeado via TraitRecord
const Position = trait({ x: 0, y: 0, z: 0 })
type PositionData = TraitRecord<typeof Position>

// Use em assinaturas de função
export function distance2D(a: PositionData, b: PositionData): number { ... }
```

---

## Regra 18: Separe Core da View

**A regra:** Lógica core (traits, sistemas, actions, world) é TypeScript puro com ZERO imports de React/R3F. A camada de view lê do mundo e muta via ações.

```
txt
src/
  core/                 # TypeScript puro — NENHUM import de React
    traits/             # Todas as definições de traits
    systems/            # Todos os sistemas (funções puras)
    actions/            # Todas as ações de mutação de estado
    physics/            # Mundo Rapier, fábricas de colisor, wrapper do controlador de personagem
    world.ts            # Criação do mundo koota + config de semente
    game-config.ts      # Todas as constantes ajustáveis
  features/             # Camada de view — React + R3F
    player/
    inimigos/
    mundo-gen/
    construção/
    combate/
    ui/
  game-loop.tsx         # O ÚNICO useFrame orquestrador
```

Esta separação significa:
- Sistemas podem rodar headless (servidor, worker, testes)
- Views podem ser trocadas (visão 2D de debug, visão 3D do jogo)
- Lógica core é testável sem React

---

## Regra 19: Rapier Trata o Mundo Físico — Sistemas ECS Dirigem a Lógica do Jogo

**A regra:** Use `@dimforge/rapier3d-compat` (WASM headless, NÃO `@react-three/rapier`) para detecção de colisão, ray-casting, shape-casting e o controlador de personagem cinemático. Sistemas ECS personalizados calculam movimento desejado; Rapier resolve colisões e fornece a posição final.

**Por quê:** O jogo usa terreno suave estilo BotW com escalada e paragliding. Terreno suave requer colisão de heightfield, particionamento espacial broadphase e ray/shape-casting — tudo o qual o Rapier fornece em velocidade WASM. Usar o Rapier headlessly (não através de um wrapper React) mantém a física portátil para um servidor para autoridade multiplayer.

**Como funciona:**

- **Uma instância única do Mundo Rapier** — criada na inicialização, avançada a cada tick fixo pelo `physicsStepSystem`
- **Colisores são por chunk** — quando um chunk carrega, crie colisor de heightfield do terreno + colisor trimesh de rocha + colisor cápsula de árvore. Quando ele descarrega, destrua-os
- **Jogador usa `KinematicCharacterController`** — `movementSystem` calcula velocidade desejada, `physicsStepSystem` chama `controller.computeColliderMovement()`, `syncPhysicsSystem` escreve a posição corrigida de volta ao trait `Position`
- **Máquinas de estado personalizadas no topo** — escalada, paragliding, natação contornam o controlador de personagem padrão e usam ray-casts/shape-casts do Rapier diretamente
- **Rapier nunca importado na camada de view** — todo acesso Rapier vive em `src/core/physics/`

```ts
// core/physics/physics-world.ts — singleton, headless
import RAPIER from '@dimforge/rapier3d-compat'

let rapierWorld: RAPIER.World
let characterController: RAPIER.KinematicCharacterController

export async function initPhysics() {
  await RAPIER.init()
  rapierWorld = new RAPIER.World({ x: 0, y: -9.81 * 4, z: 0 })
  characterController = rapierWorld.createCharacterController(0.01)
  characterController.enableSnapToGround(0.5)
  characterController.setMaxSlopeClimbAngle(Math.PI * 0.35)
  characterController.enableAutostep(0.7, 0.3, false)
}

// core/systems/physics-step-system.ts
export function physicsStepSystem(world: World, delta: number) {
  // Aplicar velocidade desejada através do controlador de personagem
  world.query(IsPlayer, Velocity, RapierBodyRef).readEach(([vel, bodyRef]) => {
    const desired = { x: vel.vx * delta, y: vel.vy * delta, z: vel.vz * delta }
    characterController.computeColliderMovement(bodyRef.collider, desired)
    const corrected = characterController.computedMovement()
    const pos = bodyRef.body.translation()
    bodyRef.body.setNextKinematicTranslation({
      x: pos.x + corrected.x,
      y: pos.y + corrected.y,
      z: pos.z + corrected.z,
    })
  })
  rapierWorld.step()
}
```

**Tipos de colisor por objeto:**

| Objeto | Colisor | Observações |
| --- | --- | --- |
| Terreno | `HeightfieldCollider` por chunk | Construído a partir do array Float32Array `heights` do chunk |
| Rochas | `TrimeshCollider` por instância | Usa a geometria real da malha da rocha para colisão precisa |
| Árvores | `CapsuleCollider` por tronco | Simples e barato, apenas o tronco bloqueia movimento |
| Jogador | `CapsuleCollider` + `KinematicCharacterController` | Corpo cinemático, não dinâmico |

---

## Regras Extras

1. Arquivos usam kebab-case: `player-view.tsx`, `movement-system.ts`
2. Evite `if {} else {}` — use retornos antecipados e cláusulas de guarda
3. Use `updateEach`/`readEach` em vez de `for...of` + `entity.get()` para consultas com dados
4. Nunca use `Math.random()` na lógica de jogo — sempre PRNG com seed
5. Todo sistema recebe `world` como primeiro argumento — nenhum import de mundo de nível de módulo em sistemas
6. Estilo visual visa estética BotW — cel-shaded, estilizado, paleta quente. Nenhum fotorealismo
