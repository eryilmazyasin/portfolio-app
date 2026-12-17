/**
 * Sitenin ortak "sinyal" hareket dili: hız ya da dokunuşla açılan, sonra yumuşakça kapanan
 * RGB kanal ayrışması. Hero ismi, büyük başlıklar, rol geçişleri ve kumaş shader'ı aynı iki
 * kanalı (sinyal camgöbeği + karşı kanal kırmızısı) kullanır; böylece efekt tek bir dil gibi okunur.
 */

/** Hızlı kaydırmanın yumuşatılmış, -1…1 aralığına normalize edilmiş hızı. SignalChroma yazar. */
export const scrollSignal = { velocity: 0 }

export const COUNTER_CHANNEL = "255 46 99"
export const SIGNAL_CHANNEL = "0 251 255"

/**
 * Kanal ayrışması text-shadow'unu üretir. Ayrışma ihmal edilebilir düzeydeyse boş döner;
 * böylece eleman yeniden kendi (miras alınan) gölgesine kavuşur.
 */
export function chromaShadow(dx: number, dy = 0, base?: string): string {
  if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return ""
  const shadow = `${(-dx).toFixed(2)}px ${(-dy).toFixed(2)}px 0 rgb(${COUNTER_CHANNEL} / 0.7), ${dx.toFixed(2)}px ${dy.toFixed(2)}px 0 rgb(${SIGNAL_CHANNEL} / 0.75)`
  return base ? `${shadow}, ${base}` : shadow
}
