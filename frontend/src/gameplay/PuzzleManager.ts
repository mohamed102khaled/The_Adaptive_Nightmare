import type { Inventory } from './Inventory'

export class PuzzleManager {
  generatorOn = false
  exitUnlocked = false

  restoreGenerator(inventory: Inventory): boolean {
    if (this.generatorOn) return false
    if (!inventory.has('Generator Key') || !inventory.has('Generator Fuse')) return false
    if (!inventory.consume('Generator Key')) return false
    inventory.consume('Generator Fuse')
    this.generatorOn = true
    this.exitUnlocked = true
    return true
  }

  canExit(inventory: Inventory): boolean {
    return this.generatorOn && inventory.has('Security Card')
  }
}
