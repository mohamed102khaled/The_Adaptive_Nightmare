export type InventoryItem =
  | 'Security Card'
  | 'Generator Key'
  | 'Generator Fuse'
  | 'Medical Kit'
  | 'Battery'

export class Inventory {
  private readonly items = new Map<InventoryItem, number>()

  add(item: InventoryItem, amount = 1): void {
    this.items.set(item, (this.items.get(item) ?? 0) + amount)
  }

  has(item: InventoryItem): boolean {
    return (this.items.get(item) ?? 0) > 0
  }

  consume(item: InventoryItem): boolean {
    const amount = this.items.get(item) ?? 0
    if (amount <= 0) return false
    if (amount === 1) this.items.delete(item)
    else this.items.set(item, amount - 1)
    return true
  }

  toArray(): Array<{ item: InventoryItem; count: number }> {
    return Array.from(this.items, ([item, count]) => ({ item, count }))
  }
}
