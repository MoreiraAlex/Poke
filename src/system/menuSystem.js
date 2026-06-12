export class MenuSystem {
  constructor(hud, inventory, abilities) {
    this.inventory = inventory
    this.hud = hud
    this.abilities = abilities

    this.selectedItem = null

    this.hud.menuContainer.root.addEventListener('click', (e) => {
      this.openPopupItem(e)

      if (e.target.id === 'popup-close') {
        this.hud.closePopupItem()
      }

      if (e.target.id === 'popup-action-equip') {
        this.equipItem(this.selectedItem)
      }

      if (e.target.id === 'popup-action-use') {
        // this.useItem(this.selectedItem)
      }
    })

    this.refreshInventory()
    this.hud.refreshAbilities()
  }

  update(MenuToggle) {
    this.toggleMenu(MenuToggle)
  }

  toggleMenu(MenuToggle) {
    if (MenuToggle) this.hud.menuContainer.root.classList.remove('hidden')
    else this.hud.menuContainer.root.classList.add('hidden')
  }

  openPopupItem(e) {
    const slot = e.target.closest('[id^="inventory-slot-"]')
    if (!slot) return

    const slotId = slot.id[slot.id.length - 1]
    const item = this.inventory[slotId]
    if (!item) return

    this.selectedItem = item
    this.hud.openPopupItem(item)
  }

  equipItem(item) {
    const oldItem = this.abilities.main.ability
    this.abilities.main.ability = { ...item, amount: item.amount }

    if (oldItem.amount && oldItem?.amount > 0) {
      this.addItemInventory(oldItem, oldItem.amount)
    }

    this.removeItemInventory(item.id, item.amount)

    this.refreshInventory()
    this.hud.refreshAbilities()
  }

  addItemInventory(item, amount = 1) {
    const inventoryItem = this.getItemInventory(item.id)

    if (inventoryItem) {
      inventoryItem.amount += amount
    } else {
      if (this.abilities.main.ability.id === item.id) {
        this.abilities.main.ability.amount += amount
      } else {
        this.inventory.push({
          ...item,
          amount,
        })
      }
    }

    this.refreshInventory()
    this.hud.refreshAbilities()
  }

  getItemInventory(id) {
    return this.inventory.find((i) => i.id === id)
  }

  getItemsInventory() {
    return this.inventory
  }

  hasItemInventory(id, amount = 1) {
    const item = this.getItemInventory(id)
    return item && item.amount >= amount
  }

  updateItemInventory(id, data) {
    const item = this.getItemInventory(id)
    if (!item) return false

    Object.assign(item, data)

    this.refreshInventory()
    return true
  }

  removeItemInventory(id, amount = 1) {
    const index = this.inventory.findIndex((i) => i.id === id)
    if (index === -1) return false

    this.inventory[index].amount -= amount
    if (this.inventory[index].amount <= 0) {
      this.inventory.splice(index, 1)
    }

    this.refreshInventory()
    return true
  }

  removeItemAbility(name, amount = 1) {
    const ability = this.abilities[name]?.ability
    if (!ability) return

    ability.amount -= amount
    if (ability.amount <= 0) {
      // this.abilities[name] = {}
    }

    this.hud.refreshAbilities()
  }

  removeAllItemInventory(id) {
    this.inventory = this.inventory.filter((i) => i.id !== id)
    this.refreshInventory()
  }

  clearInventory() {
    this.inventory = []
    this.refreshInventory()
  }

  refreshInventory() {
    this.hud.refreshMenuContainer(this.inventory)
  }
}
