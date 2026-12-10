export class HealthSystem {
  private value = 100

  get health(): number {
    return this.value
  }

  get isDead(): boolean {
    return this.value <= 0
  }

  damage(amount: number): void {
    this.value = Math.max(0, this.value - amount)
  }

  heal(amount: number): void {
    this.value = Math.min(100, this.value + amount)
  }

  reset(): void {
    this.value = 100
  }
}
