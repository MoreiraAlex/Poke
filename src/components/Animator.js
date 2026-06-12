import { AnimationMixer } from 'three'

export class Animator {
  constructor(model) {
    this.mixer = new AnimationMixer(model)
    this.actions = {}
    this.activeAction = null
  }

  // Preenche as ações usando as animações que vieram mastigadas pelo AssetManager
  setupActions(animClips) {
    // Configuração de escalas de tempo baseada nas regras do seu código antigo
    const timeScales = {
      roll: 1.8,
      cast: 2.5,
      spawn: 1.2,
      unspawn: 1.2,
      pick: 2.5,
    }

    for (const [name, clip] of Object.entries(animClips)) {
      const action = this.mixer.clipAction(clip)

      // Se a animação tiver uma escala de tempo especial definida acima, aplica
      action.timeScale = timeScales[name] || 1
      action.clampWhenFinished = true

      this.actions[name] = action
    }
  }

  play(name) {
    const action = this.actions[name]
    if (!action || this.activeAction === action) return

    if (
      this.activeAction &&
      this.activeAction.repetitions === 1 &&
      !this.isAnimationFinished(this.activeAction)
    ) {
      return
    }

    if (this.activeAction) {
      this.activeAction.fadeOut(0.15)
    }

    action.reset().fadeIn(0.15).play()
    this.activeAction = action
  }

  isAnimationFinished(action) {
    if (!action) return true
    return action.time >= action.getClip().duration
  }

  update(delta) {
    this.mixer.update(delta)
  }
}
