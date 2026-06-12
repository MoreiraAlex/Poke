import { PerspectiveCamera, Vector3 } from 'three'

export class CameraSystem {
  constructor({ input, followTarget, lookTarget = followTarget }) {
    this.input = input

    this.followTarget = followTarget
    this.lookTargetObject = lookTarget

    this.camera = new PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    )

    this.distance = 5
    this.distanceTarget = 5
    this.sideOffset = -0.8

    this.followPosition = new Vector3()
    this.cameraPosition = new Vector3()
    this.lookAtPosition = new Vector3()

    this.lockedTarget = null
  }

  update(delta) {
    const zoomDamping = 1 - Math.exp(-8 * delta)
    const moveDamping = 1 - Math.exp(-12 * delta)
    const rotationDamping = 1 - Math.exp(-10 * delta)

    this.distanceTarget += this.input.camera.zoom
    this.distanceTarget = Math.max(2, Math.min(10, this.distanceTarget))

    this.distance += (this.distanceTarget - this.distance) * zoomDamping

    const yaw = this.input.look.x
    const pitch = this.input.look.y

    const zoomAlpha = (this.distance - 2) / (10 - 2)

    const cameraHeight = 0.6 + zoomAlpha * 2.5
    const cameraTilt = 0 - zoomAlpha * 0.3

    this.followPosition.copy(this.followTarget.position)
    this.followPosition.y += cameraHeight

    let rotation = yaw

    if (this.lockedTarget) {
      const dx = this.lockedTarget.position.x - this.followTarget.position.x
      const dz = this.lockedTarget.position.z - this.followTarget.position.z

      rotation = Math.atan2(dx, dz)
      // this.input.look.x += (rotation - this.input.look.x) * rotationDamping
      this.input.look.x += rotation - this.input.look.x
    }

    const direction = new Vector3(
      Math.sin(rotation),
      Math.sin(pitch) + cameraTilt,
      Math.cos(rotation),
    ).normalize()

    const right = new Vector3(direction.z, 0, -direction.x).normalize()

    this.cameraPosition
      .copy(this.followPosition)
      .sub(direction.clone().multiplyScalar(this.distance * 1.5))

    this.camera.position.lerp(this.cameraPosition, moveDamping)

    // this.lookAtPosition.copy(this.lookTargetObject.position)
    this.lookAtPosition
      .copy(this.lookTargetObject.position)
      .add(right.clone().multiplyScalar(this.sideOffset))

    this.lookAtPosition.y += cameraHeight

    if (this.lockedTarget) {
      this.lookAtPosition.lerp(
        new Vector3(
          this.lockedTarget.position.x,
          this.lockedTarget.position.y + 1,
          this.lockedTarget.position.z,
        ),
        0.12,
      )
    }

    this.lookAtPosition.y += zoomAlpha * 1.2
    this.camera.lookAt(this.lookAtPosition)

    this.camera.fov = 55 + zoomAlpha * 20
    this.camera.updateProjectionMatrix()

    this.input.camera.zoom = 0
  }

  lock(target) {
    this.lockedTarget = target
  }

  unlock() {
    this.lockedTarget = null
  }

  toggleLock(target) {
    if (this.lockedTarget) {
      this.unlock()
    } else {
      this.lock(target)
    }
  }

  getForwardVector() {
    const yaw = this.input.look.x

    return new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize()
  }

  getCameraRotation() {
    return this.input.look.x
  }

  setFollowTarget(target) {
    this.followTarget = target
  }

  setLookTarget(target) {
    this.lookTargetObject = target
  }
}
