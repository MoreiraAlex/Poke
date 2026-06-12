export class ActionManager {
  constructor(owner) {
    this.owner = owner // A entidade que possui esse controlador (Player, NPC ou Pokémon)

    // Estrutura idêntica à que você pensou, mas organizada por slots
    this.slots = {
      main: null, // Ataque básico ou item na mão
      first: null, // Skill 1 (Pokémon) ou Pokébola 1 (Humano)
      second: null, // Skill 2 (Pokémon) ou Pokébola 2 (Humano)
      third: null, // Skill 3 (Pokémon) ou Pokébola 3 (Humano)
    }

    // Estados globais de uso (para impedir ações simultâneas)
    this.isActing = false
    this.actionTimer = 0
    this.currentDuration = 0
  }

  // Método para equipar uma ação em um slot (Muito fácil de configurar via JSON depois!)
  setSlot(slotName, actionInstance) {
    if (this.slots[slotName] !== undefined) {
      this.slots[slotName] = actionInstance
    }
  }

  // Chamado quando o jogador aperta o botão do slot correspondente
  triggerSlot(slotName) {
    const action = this.slots[slotName]
    if (!action) return

    // Se o personagem já estiver fazendo uma ação ou a habilidade estiver em cooldown, ignora
    if (this.isActing || action.isOnCooldown()) return

    // Executa a lógica específica daquela ação passando quem usou
    action.execute(this.owner)

    // Ativa a trava de animação/duração da ação atual
    this.isActing = true
    this.actionTimer = 0
    this.currentDuration = action.duration

    // Inicia o cooldown específico daquela habilidade
    action.startCooldown()
  }

  // Roda no update da Entity para atualizar os tempos de recarga
  update(delta) {
    // 1. Atualiza a trava da ação atual
    if (this.isActing) {
      this.actionTimer += delta
      if (this.actionTimer >= this.currentDuration) {
        this.isActing = false
      }
    }

    // 2. Atualiza o cooldown individual de cada slot ocupado
    for (const action of Object.values(this.slots)) {
      if (action) action.update(delta)
    }
  }
}
