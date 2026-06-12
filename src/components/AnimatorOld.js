import { AnimationMixer } from 'three'
import { loadFBX } from '../utils/loader'

export class Animator {
  constructor(model) {
    this.mixer = new AnimationMixer(model)

    this.actions = {}
    this.activeAction = null
  }

  async loadAnimation(name, path, timeScale = 1) {
    const anim = await loadFBX(path)
    this.actions[name] = this.mixer.clipAction(anim.animations[0])
    this.actions[name].timeScale = timeScale
    this.actions[name].clampWhenFinished = true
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
