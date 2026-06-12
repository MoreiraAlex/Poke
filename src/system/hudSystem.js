export class HudSystem {
  constructor(player) {
    this.player = player
    this.inventory = this.player.bag
    this.abilities = this.player.inputAbilities

    this.hudSlots = {
      active: {
        image: document.getElementById('active-slot-image'),
        level: document.getElementById('active-slot-level'),
        hp: {
          bar: document.getElementById('active-slot-hp-bar'),
          text: document.getElementById('active-slot-hp-text'),
        },
        stamina: {
          bar: document.getElementById('active-slot-stamina-bar'),
          text: document.getElementById('active-slot-stamina-text'),
        },
        xpRing: document.getElementById('active-slot-xp-ring'),
      },

      party: Array.from({ length: 3 }, (_, index) => ({
        root: document.getElementById(`party-slot-${index}`),
        image: document.getElementById(`party-slot-${index}-image`),
        level: document.getElementById(`party-slot-${index}-level`),
        hp: document.getElementById(`party-slot-${index}-hp`),
        stamina: document.getElementById(`party-slot-${index}-stamina`),
        xp: document.getElementById(`party-slot-${index}-xp`),
      })),

      targets: document.getElementById('target-slots'),

      skills: {
        main: document.getElementById('skill-main'),
        first: document.getElementById('skill-first'),
        second: document.getElementById('skill-second'),
        third: document.getElementById('skill-third'),
      },
    }

    this.menuContainer = {
      root: document.getElementById('menu-container'),
      slots: Array.from({ length: 18 }, (_, index) =>
        document.getElementById(`inventory-slot-${index}`),
      ),
      popup: document.getElementById('inventory-item-popup'),
    }
  }

  update(entity) {
    const stats = entity.stats
    this.hudSlots.active.hp.text.textContent = `${Math.floor(stats.hp.current)} / ${stats.hp.max}`
    this.setBarWidth(
      this.hudSlots.active.hp.bar,
      stats.hp.current,
      stats.hp.max,
    )

    this.hudSlots.active.stamina.text.textContent = `${Math.floor(stats.stamina.current)} / ${stats.stamina.max}`
    this.setBarWidth(
      this.hudSlots.active.stamina.bar,
      stats.stamina.current,
      stats.stamina.max,
    )

    // const party = entity.party
    // party.forEach((pokemon, index) => {
    //   this.updatePartySlot(index, pokemon)
    // })

    // this.hudSlots.targets.innerHTML = ''
    // targets.forEach((target, index) => {
    //   const stats = target.stats
    //   this.updateTargetSlot(index, stats)
    // })

    // Object.keys(this.hudSlots.skills).forEach((skill) => {
    //   this.hudSlots.skills[skill].innerHTML = ''
    //   const content = entity.skills[skill]

    //   this.updateSkill(skill, content)
    // })
  }

  setBarWidth(element, current, max) {
    const percent = (current / max) * 100
    element.style.width = `${percent}%`
  }

  setActiveSlot(entityStats) {
    this.hudSlots.active.image.src = entityStats.image
    this.hudSlots.active.level.textContent = `Lv.${entityStats.level}`

    this.hudSlots.active.hp.text.textContent = `${Math.floor(entityStats.hp.current)} / ${entityStats.hp.max}`
    this.setBarWidth(
      this.hudSlots.active.hp.bar,
      entityStats.hp.current,
      entityStats.hp.max,
    )

    this.hudSlots.active.stamina.text.textContent = `${Math.floor(entityStats.stamina.current)} / ${entityStats.stamina.max}`
    this.setBarWidth(
      this.hudSlots.active.stamina.bar,
      entityStats.stamina.current,
      entityStats.stamina.max,
    )

    const progress = entityStats.xp.current / entityStats.xp.max
    const circumference = 289

    this.hudSlots.active.xpRing.style.strokeDashoffset =
      circumference - circumference * progress
  }

  updatePartySlot(index, entity) {
    const slot = this.hudSlots.party[index]
    slot.root.innerHTML = `
      <div id="party-slot-${index}-xp" class="absolute bottom-0 left-0 w-[${(entity.xp.current / entity.xp.max) * 100}%] h-[3px] bg-blue-400"></div>
      <div id="party-slot-${index}-stamina" class="absolute bottom-[3px] left-0 w-[${(entity.stamina.current / entity.stamina.max) * 100}%] h-[3px] bg-cyan-400"></div>
      <div id="party-slot-${index}-hp" class="absolute bottom-[6px] left-0 w-[${(entity.hp.current / entity.hp.max) * 100}%] h-[4px] bg-green-400"></div>

      <img id="party-slot-${index}-image" src="${entity.image}" class="w-full h-full object-contain p-1"/>
      <div id="party-slot-${index}-level" class="absolute top-1 right-1 text-[9px] font-bold text-white bg-black/60 px-1 rounded">${entity.level}</div>
    `
  }

  updateTargetSlot(index, entity) {
    this.hudSlots.targets.innerHTML += `
      <div id="target-slot-${index}" class="relative w-14 h-14 rounded-2xl overflow-hidden bg-white/10 border border-white/10">
        <div id="target-slot-${index}-xp" class="absolute bottom-0 left-0 w-[${(entity.xp.current / entity.xp.max) * 100}%] h-[3px] bg-blue-400"></div>
        <div id="target-slot-${index}-stamina" class="absolute bottom-[3px] left-0 w-[${(entity.stamina.current / entity.stamina.max) * 100}%] h-[3px] bg-cyan-400"></div>
        <div id="target-slot-${index}-hp" class="absolute bottom-[6px] left-0 w-[${(entity.hp.current / entity.hp.max) * 100}%] h-[4px] bg-green-400"></div>
        
        <img id="target-slot-${index}-image" src="${entity.image}" class="w-full h-full object-contain p-1"/>
        <div id="target-slot-${index}-level" class="absolute top-1 right-1 text-[9px] font-bold text-white bg-black/60 px-1 rounded">${entity.level}</div>
      </div>
    `
  }

  refreshAbilities() {
    const abilities = this.player.inputAbilities

    Object.entries(this.hudSlots.skills).forEach(([name, element]) => {
      const ability = abilities[name].ability

      if (ability.id || ability.id === 0) {
        element.innerHTML = `
          <img
            src="${ability.sprite}"
            class="w-full h-full object-contain p-3"
          />

          <span
            class="
              absolute
              bottom-2
              right-3
              text-lg
              font-bold
              text-white
              drop-shadow-lg
            "
          >
            x${ability.amount}
          </span>
        `

        return
      }

      element.innerHTML = ''
    })
  }

  refreshMenuContainer(inventory) {
    this.menuContainer.slots.forEach((slot, index) => {
      const item = inventory[index]

      if (item) {
        slot.classList.remove('border-dashed')
        slot.classList.add(
          'hover:border-green-400/50',
          'transition-all',
          'relative',
          'group',
        )

        slot.innerHTML = `
          <img
            src="${item.sprite}"
            class="w-full h-full object-contain p-3"
          />
          <span class="absolute bottom-2 right-2 text-sm font-bold text-white">x${item.amount}</span>
        `
        return
      }

      slot.classList.add('border-dashed')
      slot.classList.remove(
        'hover:border-green-400/50',
        'transition-all',
        'relative',
        'group',
      )
      slot.innerHTML = ''
    })
  }

  openPopupItem(item) {
    const popup = this.menuContainer.popup
    popup.classList.remove('hidden')

    popup.innerHTML = `
      <div class="w-[320px] rounded-3xl border border-white/10 bg-black/70 backdrop-blur-xl p-5 text-white shadow-2xl">
        <div class="flex justify-end mb-2">
          <button
            id="popup-close"
            class="w-7 h-7 flex items-center justify-center rounded-lg bg-white/10 hover:bg-red-500/80 transition"
          >✕</button>
        </div>

        <div class="flex items-center gap-4 mb-4">
          <div id="popup-item-image" class="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center">
            <img src="" alt="" class="w-12 h-12 object-contain">
          </div>

          <div class="flex-1">
            <h3 id="popup-item-name" class="font-bold text-lg">Iron Sword</h3>
            <p id="popup-item-amount" class="text-sm text-white/60">Quantidade: 12</p>
          </div>
        </div>

        <div id="popup-item-description" class="text-sm text-white/70 mb-5">
          Uma espada básica utilizada por aventureiros.
        </div>

        <div class="flex flex-col gap-2">
          <button id="popup-action-equip" class="h-12 rounded-xl bg-blue-500/80 hover:bg-blue-500 transition">Equipar</button>
          <button id="popup-action-use" class="h-12 rounded-xl bg-green-500/80 hover:bg-green-500 transition">Usar</button>
          <button id="popup-action-drop" class="h-12 rounded-xl bg-orange-500/80 hover:bg-orange-500 transition">Dropar</button>
          <button id="popup-action-destroy" class="h-12 rounded-xl bg-red-900/70 hover:bg-red-900 transition">Destruir</button>  
        </div>
      </div>
    `
  }

  closePopupItem() {
    const popup = this.menuContainer.popup
    popup.classList.add('hidden')
    popup.innerHTML = ''
  }
}
