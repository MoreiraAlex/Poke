import { Group } from 'three'
import { CharacterModel } from '../components/CharacterModel'
import { items } from '../items'

export class Trainer extends Group {
  constructor(position, biology, skin, rapier, physicsWorld) {
    super()

    /*
     * STATS
     */

    this.stats = {
      name: 'Alex',
      image: 'https://play.pokemonshowdown.com/sprites/trainers/red.png',
      level: 0,
      hp: {
        curent: 100,
        max: 100,
        regen: {
          percent: 0.05,
          // percent: 0.0015, // 0.15% da hp máxima por segundo
          delay: 5, // segundos até começar regenerar
          timer: 0,
        },
      },
      stamina: {
        curent: 100,
        max: 100,
        regen: {
          percent: 0.45, // 45% da hp máxima por segundo
          delay: 2, // segundos até começar regenerar
          timer: 0,
        },
      },
      xp: {
        curent: 0,
        max: 1000,
      },
      attack: 10,
      defense: 10,
    }

    this.pokemons = [
      {
        name: 'charmander',
        image:
          'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/4.png',
        level: 0,
        hp: {
          curent: 100,
          max: 100,
          regen: {
            percent: 0.0015, // 0.15% da hp máxima por segundo
            delay: 5, // segundos até começar regenerar
            timer: 0,
          },
        },
        stamina: {
          curent: 100,
          max: 100,
          regen: {
            percent: 0.45, // 45% da hp máxima por segundo
            delay: 2, // segundos até começar regenerar
            timer: 0,
          },
        },
        xp: {
          curent: 0,
          max: 1000,
        },
        attack: 10,
        defense: 10,
      },
    ]

    this.party = [...this.pokemons.slice(0, 3)]
    this.projectiles = []
    this.inventory = [{ ...items.fruit, amount: 50 }]

    /*
     * MODEL
     */
    this.model = null
    const model = new CharacterModel()

    model.load(biology, position, skin).then(() => {
      this.model = model
      this.model.mesh.position.set(0, 0, 0)
      this.add(this.model.mesh)

      this.model.animator.play('idle')

      if (this.onLoad) {
        this.onLoad()
      }
    })

    /*
     * PHYSICS
     */
    const bodyDesc = rapier.RigidBodyDesc.dynamic().setTranslation(
      position.x,
      position.y,
      position.z,
    )

    this.body = physicsWorld.createRigidBody(bodyDesc)
    this.body.lockRotations(true)

    this.radius = 0.3
    this.height = 1.5

    const colliderDesc = rapier.ColliderDesc.capsule(
      this.height / 2 - this.radius,
      this.radius,
    )

    colliderDesc.setFriction(0)
    colliderDesc.setRestitution(0)

    this.collider = physicsWorld.createCollider(colliderDesc, this.body)
  }

  update(delta) {
    this.updateStats('hp', delta)
    this.updateStats('stamina', delta)

    this.projectiles = this.projectiles.filter((p) => p.alive)
    this.projectiles.forEach((p) => p.update(delta))
  }

  updateStats(targetStat, delta) {
    const stat = this.stats[targetStat]
    if (stat.curent >= stat.max) return

    stat.regen.timer += delta
    if (stat.regen.timer < stat.regen.delay) return

    const regenSpeed = stat.max * stat.regen.percent

    stat.curent += regenSpeed * delta
    stat.curent = Math.min(stat.curent, stat.max)
  }

  takeStat(targetStat, value) {
    const stat = this.stats[targetStat]

    stat.curent = Math.max(0, stat.curent - value)
    stat.regen.timer = 0
  }

  takeDamage(value, criticalChance = 0.05, criticalMultiplier = 1.5) {
    const isCritical = Math.random() < criticalChance

    let damage = Math.max(1, value - this.stats.defense)

    if (isCritical) {
      damage = Math.floor(damage * criticalMultiplier)
    }

    this.takeStat('hp', damage)

    /*
     * DEAD
     */
    if (this.stats.hp.curent <= 0) {
      this.destroy()
    }

    return {
      damage,
      isCritical,
    }
  }

  destroy() {
    /*
     * BODY
     */
    if (this.body) {
      this.physicsWorld.removeRigidBody(this.body, true)
      this.body = null
    }

    /*
     * MODEL
     */
    if (this.model) {
      this.scene.remove(this.model.mesh)
      this.model = null
    }
  }
}
