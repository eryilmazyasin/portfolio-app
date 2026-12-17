/** Açılış terminalinin beklediği, sayfanın başka yerlerinde ölçülen gerçek hazırlık adımları. */
export type BootTask = "shader"

export interface BootResult {
  ok: boolean
  /** Adımın sürdüğü gerçek süre (ms). */
  ms: number
}

const results = new Map<BootTask, BootResult>()
const waiters = new Map<BootTask, Set<(result: BootResult) => void>>()

/** Bir adım bittiğinde (ör. shader derlendiğinde) sonucu bildirir; bekleyen terminal satırı yazılır. */
export function reportBoot(task: BootTask, result: BootResult) {
  results.set(task, result)
  waiters.get(task)?.forEach((resolve) => resolve(result))
  waiters.delete(task)
}

/** Adımın sonucunu bekler; süre dolarsa null döner ve açılış hiçbir zaman takılı kalmaz. */
export function waitForBoot(task: BootTask, timeoutMs: number): Promise<BootResult | null> {
  const existing = results.get(task)
  if (existing) return Promise.resolve(existing)

  return new Promise((resolve) => {
    const settle = (result: BootResult | null) => {
      clearTimeout(timer)
      waiters.get(task)?.delete(settle)
      resolve(result)
    }
    const timer = setTimeout(() => settle(null), timeoutMs)
    const set = waiters.get(task) ?? new Set()
    set.add(settle)
    waiters.set(task, set)
  })
}
