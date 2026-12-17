import { Fragment, type ReactNode } from "react"

/**
 * Çeviri metinlerinde *yıldız* ile işaretlenen kelimeleri satır içi kod gibi mono vurguya dönüştürür.
 * Böylece çevirmenler HTML yazmadan tipografik vurgu yerleştirebilir.
 */
export function renderAccent(text: string, accentClassName = "accent-code text-signal"): ReactNode {
  return text.split("*").map((segment, index) =>
    index % 2 === 1 ? (
      <em className={accentClassName} key={index}>
        {segment}
      </em>
    ) : (
      <Fragment key={index}>{segment}</Fragment>
    )
  )
}

export interface AccentWord {
  word: string
  accent: boolean
  /** Önceki kelimeye boşluksuz bağlanır (ör. vurgudan hemen sonra gelen noktalama). */
  attached: boolean
}

/** Scroll ile kelime kelime aydınlanan metinler için *vurgu* bilgisini koruyarak kelimelere böler. */
export function splitAccentWords(text: string): AccentWord[] {
  const words: AccentWord[] = []
  // Boşluk bilgisi segmentler arasında taşınır: "as *craft*." → "as" + "craft" (boşluklu) + "." (bitişik).
  let pendingSpace = true

  text.split("*").forEach((segment, segmentIndex) => {
    const accent = segmentIndex % 2 === 1
    const tokens = segment.split(/(\s+)/)

    tokens.forEach((token) => {
      if (!token) return
      if (/^\s+$/.test(token)) {
        pendingSpace = true
        return
      }
      words.push({ word: token, accent, attached: !pendingSpace })
      pendingSpace = false
    })
  })

  return words
}
