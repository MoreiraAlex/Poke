import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'

export class TargetSystem {
  constructor({ player, world, scene, input, cameraController }) {
    this.player = player
    this.world = world
    this.scene = scene

    this.input = input
    this.cameraController = cameraController

    this.currentTarget = null
    this.currentResouce = null

    this.possibleTargets = []
    this.possibleResouces = []

    this.searchTimer = 0

    this.debug = {
      targetAreaLine: null,
      resourceAreaLine: null,
    }
  }

  update(delta) {
    this.searchTimer += delta

    if (this.searchTimer > 0.05) {
      this.searchTimer = 0

      this.updatePossibleTargets()
      this.updatePossibleResources()
    }

    this.updateDebug()
  }

  updatePossibleTargets() {
    const maxDistance = 10
    const maxAngle = 70

    if (this.input.system.debug) {
      this.updateAreaLine({
        key: 'targetAreaLine',
        maxDistance,
        maxAngle,
      })
    }

    this.possibleTargets = []

    /*
     * HIDE OLD DEBUGS
     */
    for (const entity of this.world.entities) {
      entity.targetDebugMesh && (entity.targetDebugMesh.visible = false)

      entity.currentTargetDebugMesh &&
        (entity.currentTargetDebugMesh.visible = false)
    }

    const cameraRotation = this.cameraController.getCameraRotation()
    const cameraDirection = new Vector3(
      Math.sin(cameraRotation),
      0,
      Math.cos(cameraRotation),
    ).normalize()

    // this.world.entities = this.world.entities.filter((p) => p.alive)

    for (const entity of this.world.entities) {
      if (!entity || entity === this.player || !entity.model) {
        continue
      }

      const distance = this.player.position.distanceTo(entity.position)
      if (distance > maxDistance) continue

      const directionToTarget = entity.position
        .clone()
        .sub(this.player.position)
        .normalize()

      const dot = cameraDirection.dot(directionToTarget)
      const angle = Math.acos(Math.max(-1, Math.min(1, dot))) * (180 / Math.PI)
      if (angle > maxAngle) continue

      entity.targetScore = angle + distance * 0.9
      entity.targetAngle = angle
      entity.targetDistance = distance

      this.possibleTargets.push(entity)

      this.createTargetTriangle({
        entity,
        key: 'targetDebugMesh',
        size: 0.05,
        color: 0xffffff,
        opacity: 0.5,
      })
    }

    this.possibleTargets.sort((a, b) => a.targetScore - b.targetScore)
    this.possibleTargets = this.possibleTargets.slice(0, 5)
    const bestTarget = this.possibleTargets[0]

    const stillValid = this.possibleTargets.includes(this.currentTarget)
    // const diffScore =
    //   this.currentTarget.targetScore - bestTarget?.targetScore > 5

    // if (stillValid) {
    //   this.currentTarget = bestTarget || null
    // }
    this.currentTarget = bestTarget || null

    if (this.currentTarget) {
      this.createTargetTriangle({
        entity: this.currentTarget,
        key: 'currentTargetDebugMesh',
        size: 0.08,
        color: 0xffffff,
      })
    }
  }

  updatePossibleResources() {
    const maxDistance = 0.5
    const maxAngle = 180

    /*
     * DEBUG
     */
    if (this.input.system.debug) {
      this.updateAreaLine({
        key: 'resourceAreaLine',
        maxDistance,
        maxAngle,
      })
    }

    /*
     * RESET
     */
    this.possibleResouces = []

    /*
     * HIDE OLD DEBUGS
     */
    for (const resource of this.world.resources) {
      resource.targetDebugMesh && (resource.targetDebugMesh.visible = false)
    }

    /*
     * CAMERA DIRECTION
     */
    const cameraRotation = this.cameraController.getCameraRotation()

    const cameraDirection = new Vector3(
      Math.sin(cameraRotation),
      0,
      Math.cos(cameraRotation),
    ).normalize()

    /*
     * SEARCH
     */
    for (const resource of this.world.resources) {
      if (this.possibleResouces.includes(resource)) {
        continue
      }

      /*
       * DISTANCE
       */
      const distance = this.player.position.distanceTo(resource.position)

      if (distance > maxDistance) continue

      /*
       * DIRECTION
       */
      const directionToTarget = resource.position
        .clone()
        .sub(this.player.position)
        .normalize()

      /*
       * ANGLE
       */
      const dot = cameraDirection.dot(directionToTarget)

      const angle = Math.acos(Math.max(-1, Math.min(1, dot))) * (180 / Math.PI)

      if (angle > maxAngle) continue

      /*
       * SCORE
       */
      resource.targetScore = angle + distance * 0.5

      this.possibleResouces.push(resource)

      /*
       * DEBUG
       */
      this.createTargetTriangle({
        entity: resource,
        key: 'targetDebugMesh',
        size: 0.15,
        color: 0xff0000,
        opacity: 0.5,
      })
    }

    /*
     * SORT
     */
    this.possibleResouces.sort((a, b) => a.targetScore - b.targetScore)

    /*
     * LIMIT
     */
    this.possibleResouces = this.possibleResouces.slice(0, 5)
    const bestResouce = this.possibleResouces[0]

    this.currentResouce = bestResouce || null
  }

  createTargetTriangle({
    entity,
    key,
    size = 0.2,
    color = 0xffffff,
    opacity = 1,
  }) {
    if (!entity[key]) {
      const geometry = new BufferGeometry()
      const vertices = new Float32Array([
        0,
        -size,
        0,
        -size,
        size,
        0,
        size,
        size,
        0,
      ])

      geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
      geometry.computeVertexNormals()

      entity[key] = new Mesh(
        geometry,

        new MeshBasicMaterial({
          color,
          transparent: opacity < 1,
          opacity,
          side: DoubleSide,
        }),
      )
      this.scene.add(entity[key])
    }

    entity[key].material.color.set(color)
    entity[key].material.opacity = opacity

    entity[key].visible = true

    entity[key].position.copy(entity.position)
    entity[key].position.y += 1.8

    entity[key].lookAt(this.cameraController.camera.position)

    return entity[key]
  }

  updateAreaLine({ key, maxDistance, maxAngle }) {
    const line = this.debug[key]

    if (!line) return

    const origin = this.player.position.clone()
    const rotation = this.cameraController.getCameraRotation()

    const points = []
    const segments = 24

    for (let i = 0; i <= segments; i++) {
      const t = i / segments

      const angle = (-maxAngle + t * (maxAngle * 2)) * (Math.PI / 180)

      const direction = new Vector3(
        Math.sin(rotation + angle),
        0,
        Math.cos(rotation + angle),
      ).normalize()

      points.push(origin.clone().add(direction.multiplyScalar(maxDistance)))
    }

    line.geometry.setFromPoints([origin, ...points, origin])

    line.visible = true
  }

  updateDebug() {
    const enabled = this.input.system.debug

    if (enabled) {
      /*
       * AREA LINE
       */
      if (!this.debug.targetAreaLine) {
        this.debug.targetAreaLine = new Line(
          new BufferGeometry(),

          new LineBasicMaterial({
            color: 0x00ff00,
            depthTest: false,
            transparent: true,
            opacity: 1,
          }),
        )

        this.debug.targetAreaLine.renderOrder = 999
        this.debug.targetAreaLine.frustumCulled = false
        this.scene.add(this.debug.targetAreaLine)
      }

      if (!this.debug.resourceAreaLine) {
        this.debug.resourceAreaLine = new Line(
          new BufferGeometry(),

          new LineBasicMaterial({
            color: 0x00ff00,
            depthTest: false,
            transparent: true,
            opacity: 1,
          }),
        )

        this.debug.resourceAreaLine.renderOrder = 999
        this.debug.resourceAreaLine.frustumCulled = false
        this.scene.add(this.debug.resourceAreaLine)
      }

      /*
       * VISIBILITY
       */
      this.debug.targetAreaLine.visible = true
      this.debug.resourceAreaLine.visible = true

      /*
       * HUD
       */
      let str = ''
      str += `TARGETS: ${this.possibleTargets.length}`
      str += `<br>`
      str += `RESOURCES: ${this.possibleResouces.length}`
      str += `<br>`

      document.getElementById('target-info').innerHTML = str
    } else {
      /*
       * AREA LINE
       */
      if (this.debug.targetAreaLine) {
        this.debug.targetAreaLine.visible = false
      }
      if (this.debug.resourceAreaLine) {
        this.debug.resourceAreaLine.visible = false
      }

      /*
       * HUD
       */
      document.getElementById('target-info').innerHTML = ''
    }
  }
}
