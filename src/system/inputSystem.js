import { Vector2 } from 'three'

export class InputSystem {
  constructor() {
    this.move = { x: 0, z: 0 }

    this.camera = { isLocked: false, zoom: 0 }
    this.look = new Vector2()

    this.actions = {
      jump: false,
      dash: false,
      attack: false,
      pick: false,
      lockTarget: false,
      run: false,
    }

    this.skills = {
      first: false,
      second: false,
      third: false,
    }

    this.system = {
      debug: false,
      menu: false,
    }

    this.setupKeyboard()
    this.setupMouse()
  }

  setupKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyI') {
        this.system.menu = !this.system.menu

        if (this.system.menu) {
          document.exitPointerLock()
        }
      }

      if (!this.camera.isLocked || this.system.menu) return

      switch (e.code) {
        case 'KeyW':
          this.move.z = 1
          break

        case 'KeyS':
          this.move.z = -1
          break

        case 'KeyA':
          this.move.x = 1
          break

        case 'KeyD':
          this.move.x = -1
          break

        case 'ShiftLeft':
          this.actions.run = true
          break

        case 'Space':
          this.actions.dash = true
          break

        case 'KeyF':
          this.actions.pick = true
          break

        case 'KeyQ':
          this.skills.first = true
          break

        case 'KeyE':
          this.skills.second = true
          break

        case 'KeyR':
          this.skills.third = true
          break

        case 'F2':
          this.system.debug = !this.system.debug
          break
      }
    })

    document.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'KeyS':
          this.move.z = 0
          break

        case 'KeyA':
        case 'KeyD':
          this.move.x = 0
          break

        case 'ShiftLeft':
          this.actions.run = false
          break

        case 'Space':
          this.actions.dash = false
          break

        case 'KeyF':
          this.actions.pick = false
          break

        case 'KeyQ':
          this.skills.first = false
          break

        case 'KeyE':
          this.skills.second = false
          break

        case 'KeyR':
          this.skills.third = false
          break
      }
    })
  }

  setupMouse() {
    document.addEventListener('mousemove', (e) => {
      if (!this.camera.isLocked || this.system.menu) return
      this.look.x -= e.movementX * 0.002
      this.look.y -= e.movementY * 0.002
      this.look.y = Math.max(-0.8, Math.min(0.5, this.look.y))
    })

    document.addEventListener('mousedown', (e) => {
      if (!this.camera.isLocked || this.system.menu) return
      switch (e.button) {
        case 0:
          this.actions.attack = true
          break

        case 1:
          break

        case 2:
          break
      }
    })

    document.addEventListener('mouseup', (e) => {
      switch (e.button) {
        case 0:
          this.actions.attack = false
          break

        case 1:
          break

        case 2:
          break
      }
    })

    document.addEventListener('wheel', (event) => {
      if (!this.camera.isLocked || this.system.menu) return

      this.camera.zoom = event.deltaY * 0.01
    })

    document.addEventListener('click', () => {
      if (this.system.menu) return
      document.body.requestPointerLock()
    })

    document.addEventListener('pointerlockchange', () => {
      if (!this.system.menu) {
        this.camera.isLocked = document.pointerLockElement === document.body
      } else {
        this.camera.isLocked = false
      }
    })
  }
}
