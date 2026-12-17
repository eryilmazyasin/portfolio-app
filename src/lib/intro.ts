type IntroListener = () => void

let isComplete = false
const listeners = new Set<IntroListener>()

/**
 * Preloader bittiğinde hero animasyonlarını tetikleyen küçük olay deposu.
 * Locale değişiminde bileşenler yeniden mount olsa da intro tekrar oynatılmaz.
 */
export function onIntroComplete(listener: IntroListener) {
  if (isComplete) {
    listener()
    return () => {}
  }

  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function completeIntro() {
  if (isComplete) return

  isComplete = true
  listeners.forEach((listener) => listener())
  listeners.clear()
}

export function isIntroComplete() {
  return isComplete
}
