export class CharacterStats {
  constructor({
    image,
    level = 0,
    hp = 100,
    stamina = 100,
    attack = 10,
    defense = 10,
  }) {
    this.image = image
    this.level = level
    this.attack = attack
    this.defense = defense

    this.hp = {
      current: hp,
      max: hp,
      regen: { percent: 0.05, delay: 5, timer: 0 },
    }

    this.stamina = {
      current: stamina,
      max: stamina,
      regen: { percent: 0.45, delay: 2, timer: 0 },
    }

    this.xp = {
      current: 0,
      max: 1000,
    }
  }

  update(delta) {
    this.updateRegen('hp', delta)
    this.updateRegen('stamina', delta)
  }

  updateRegen(targetStat, delta) {
    const stat = this[targetStat]
    if (stat.current >= stat.max) return

    stat.regen.timer += delta
    if (stat.regen.timer < stat.regen.delay) return

    const regenSpeed = stat.max * stat.regen.percent
    stat.current = Math.min(stat.max, stat.current + regenSpeed * delta)
  }

  takeDamage(value, criticalChance = 0.05, criticalMultiplier = 1.5) {
    let damage = Math.max(1, value - this.defense)

    const isCritical = Math.random() < criticalChance
    if (isCritical) {
      damage = Math.floor(damage * criticalMultiplier)
    }

    this.hp.current = Math.max(0, this.hp.current - damage)

    return {
      damage,
      isCritical,
    }
  }

  takeStat(targetStat, value) {
    const stat = this[targetStat]

    stat.current = Math.max(0, stat.current - value)
    stat.regen.timer = 0
  }
}
