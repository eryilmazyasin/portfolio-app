import type { CSSProperties } from "react"

interface RollTextProps {
  text: string
}

/**
 * Hover'da harflerin sırayla yukarı yuvarlandığı metin. Yalnızca CSS ile çalışır;
 * tetikleyici ebeveyne `roll-trigger` sınıfı verilmelidir.
 */
export function RollText({ text }: RollTextProps) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="roll">
        {Array.from(text).map((char, index) => (
          <span
            className="roll__char"
            key={`${char}-${index}`}
            style={{ "--i": index } as CSSProperties}
          >
            {char}
          </span>
        ))}
      </span>
    </>
  )
}
