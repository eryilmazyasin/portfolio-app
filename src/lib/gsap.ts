import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"

// Eklentiler yalnızca tarayıcıda bir kez kaydedilir; bu modül sadece Client Component'lerden içe aktarılır.
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
  // Mobil tarayıcı çubuğu açılıp kapandıkça pinlenen sahnelerin yeniden hesaplanıp zıplamasını önler.
  ScrollTrigger.config({ ignoreMobileResize: true })
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
