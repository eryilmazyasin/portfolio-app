"use client"

import { useEffect, useRef } from "react"

import { reportBoot } from "@/lib/boot"
import { gsap } from "@/lib/gsap"
import { heroState } from "@/lib/hero"
import { onIntroComplete } from "@/lib/intro"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"
import { scrollSignal } from "@/lib/signal"

const MAX_RIPPLES = 4

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const SHARED = `
const vec3 INK = vec3(0.039, 0.039, 0.043);
const vec3 SIGNAL = vec3(0.0, 0.984, 1.0);
const vec3 COUNTER = vec3(1.0, 0.18, 0.39);
const float PI = 3.14159265;

// Tıklama şok dalgası: genişleyen halka. xy = yer değiştirme (shader uzayı), z = halkanın gücü.
vec3 shockwaves(vec2 p, float time, vec4 ripples[${MAX_RIPPLES}]) {
  vec2 offset = vec2(0.0);
  float ring = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 ripple = ripples[i];
    float age = time - ripple.z;
    if (ripple.w <= 0.0 || age < 0.0 || age > 3.5) continue;
    vec2 d = p - ripple.xy;
    float dist = length(d);
    float band = dist - age * 0.62;
    float envelope = exp(-band * band * 150.0) * exp(-age * 1.1) * ripple.w;
    offset += (d / max(dist, 0.0001)) * sin(band * 60.0) * envelope * 0.065;
    ring += envelope;
  }
  return vec3(offset, ring);
}`

/**
 * 1. geçiş: ipek kumaş. Domain-warp edilmiş gradient noise bir yükseklik alanı üretir,
 * sonlu farklarla normal hesaplanıp tek bir anahtar ışıkla aydınlatılır. Düşük çözünürlüklü
 * bir dokuya çizilir; kumaş yumuşak olduğu için fark edilmez, GPU yükü ciddi azalır.
 *
 * - Açılış: kumaş alt köşeden sinyal renkli ince bir dalga cephesiyle "açılır".
 * - İmleç: kumaşı iter, hareket yönünde sürükler ve yakındaki ışık sırtlarına sinyal parıltısı düşürür.
 * - Tıklama: dokunulan noktadan halka şeklinde şok dalgaları yayılır.
 * - Scroll: kamera kumaşın içine dalar ve sahne mürekkep siyahına söner.
 */
const SILK_SHADER = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uMouse;
uniform vec2 uMouseVelocity;
uniform float uMouseForce;
uniform float uReveal;
uniform float uScroll;
uniform vec4 uRipples[${MAX_RIPPLES}];
${SHARED}

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = dot(hash2(i), f);
  float b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

const mat2 OCTAVE = mat2(1.6, 1.2, -1.2, 1.6);

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * gradientNoise(p);
    p = OCTAVE * p;
    amplitude *= 0.5;
  }
  return value;
}

float cloth(vec2 p, float t, vec2 mouse) {
  // Kumaş diyagonal akar; düşük frekanslı warp büyük, yumuşak kıvrımlar oluşturur.
  mat2 tilt = mat2(0.86, -0.5, 0.5, 0.86);
  vec2 q = tilt * p;
  vec2 warp = vec2(
    fbm(q * 0.8 + vec2(0.0, t * 0.7)),
    fbm(q * 0.8 + vec2(5.2, -t * 0.6))
  );

  vec2 toMouse = q - tilt * mouse;
  float influence = exp(-dot(toMouse, toMouse) * 5.0);
  // Radyal itme + hareket yönünde sürükleme: kumaş imlecin arkasından çekiliyormuş gibi davranır.
  warp += toMouse * influence * (1.2 + uMouseForce * 3.0);
  warp -= (tilt * uMouseVelocity) * influence * 2.4;

  float h = fbm(vec2(q.x * 0.45, q.y * 1.6) + warp * 1.6 + vec2(t * 0.35, 0.0));
  return 0.5 + 0.5 * sin(h * 8.0 + q.y * 2.2 + t * 0.6);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);
  float dive = uScroll;
  float t = uTime * 0.07 + dive * 0.9;

  // --- Tıklama şok dalgaları: genişleyen halka kumaşı radyal olarak kırar ---
  vec2 offset = shockwaves(p, uTime, uRipples).xy;
  float ringCounter = 0.0;
  float ringSignal = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 ripple = uRipples[i];
    float age = uTime - ripple.z;
    if (ripple.w <= 0.0 || age < 0.0 || age > 3.5) continue;
    float band = length(p - ripple.xy) - age * 0.62;
    // Halka iki kanala ayrılır: karşı kanal içeride, sinyal dışarıda; ikisi örtüştüğü yerde beyaza döner.
    float fade = exp(-age * 1.1) * ripple.w;
    float bandCounter = band + 0.016;
    float bandSignal = band - 0.016;
    ringCounter += exp(-bandCounter * bandCounter * 150.0) * fade;
    ringSignal += exp(-bandSignal * bandSignal * 150.0) * fade;
  }

  // --- Açılış dalgası: alt köşeden yayılan cephe kumaşı ortaya çıkarır ---
  vec2 origin = vec2(0.3 * aspect, -0.8);
  float revealFront = length(p - origin) - uReveal * (2.4 + aspect * 0.4);
  float frontWave = exp(-revealFront * revealFront * 16.0) * (1.0 - smoothstep(0.7, 1.0, uReveal));
  offset += normalize(p - origin) * frontWave * 0.07;

  // --- Scroll dalışı: kamera kumaşa yaklaşır ---
  vec2 sp = (p + offset) * (1.0 - dive * 0.6);
  vec2 smouse = mouse * (1.0 - dive * 0.6);

  float e = 0.0035;
  float h = cloth(sp, t, smouse);
  float hx = cloth(sp + vec2(e, 0.0), t, smouse);
  float hy = cloth(sp + vec2(0.0, e), t, smouse);
  vec3 normal = normalize(vec3((h - hx) / e * 0.07, (h - hy) / e * 0.07, 1.0));

  vec3 lightDir = normalize(vec3(-0.45, 0.55, 0.7));
  vec3 halfDir = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float diffuse = clamp(dot(normal, lightDir), 0.0, 1.0);
  float specular = pow(clamp(dot(normal, halfDir), 0.0, 1.0), 22.0);
  float sheen = pow(h, 3.0);

  // Kumaşın kendisi renksiz grafit-saten; sıcak beyaz parlaklık kâğıt beyazı metinle aynı ailededir.
  vec3 silk = vec3(0.53, 0.52, 0.5);
  vec3 color = INK + silk * (diffuse * diffuse * 0.24 + sheen * 0.2) + vec3(0.96, 0.95, 0.92) * specular * 0.3;

  // Sinyal rengi yüzeyi boyamaz: yalnızca imlecin yakınında, ışığın vurduğu sırtlarda ince bir parıltı olur.
  vec2 toMouse = p - mouse;
  // Dar (dikey) ekranlarda parıltı yarıçapı küçültülür; aksi halde tüm kadrajı boyar.
  float glow = exp(-dot(toMouse, toMouse) * 7.5 / min(aspect * aspect, 1.0));
  color = mix(color, color * vec3(0.78, 0.98, 1.02), glow * 0.45);
  color += SIGNAL * specular * 0.5 * glow;

  // Şok dalgası halkası kumaşın kıvrımlarında iki kanal hâlinde parlar.
  float ringLight = 0.04 + specular * 0.55 + sheen * 0.16;
  color += (COUNTER * ringCounter * 0.85 + SIGNAL * ringSignal) * ringLight;

  // Kenarları ve alt bölümü sayfa zeminine yumuşakça eritir.
  float vignette = smoothstep(1.05, 0.15, length((uv - vec2(0.62, 0.55)) * vec2(aspect * 0.7, 1.15)));
  color = mix(INK, color, vignette);
  color = mix(INK, color, smoothstep(0.0, 0.45, uv.y));

  // Üstte menü, altta metin satırı okunaklı kalsın diye kumaş yukarı ve aşağı doğru hafifçe kararır.
  float fromTop = 1.0 - uv.y;
  float shade = fromTop < 0.5 ? 0.5 * (1.0 - fromTop * 2.0) : 0.7 * (fromTop * 2.0 - 1.0);
  color = mix(color, INK, shade);

  // Açılış maskesi ve cephedeki sinyal rengi kenar çizgisi.
  float revealMask = smoothstep(0.06, -0.3, revealFront);
  color = mix(INK, color, revealMask);
  color += SIGNAL * frontWave * 0.14;

  // Dalışın sonunda sahne, bir sonraki bölümle kesintisiz birleşmek için mürekkebe söner.
  color = mix(color, INK, smoothstep(0.55, 1.0, dive));

  outColor = vec4(color, 1.0);
}`

/**
 * 2. geçiş: kumaş dokusu tam çözünürlükte ekrana basılır ve isim, kumaşla aynı sahnede yaşayan
 * fiziksel bir nesne olarak üstüne çizilir. İsim dokusunun kanalları: R = keskin harf, G = dar
 * bulanıklık (kenar eğimi), B = geniş bulanıklık (gölge ve iç kırılma).
 *
 * - Yüzey: kemik beyazı saten; altındaki kumaş harfin içinden kırılarak, akarak görünür.
 * - Kenarlar: anahtar ışığa bakan kenar parlar; imlece bakan kenar sinyal rengiyle yanar.
 * - Gölge: harfler kumaşa yumuşak gölge düşürür; imleç yaklaştıkça gölge ondan uzağa döner.
 * - Açılış: harfler önce iskeletinden belirir, dışa doğru büyüyüp keskin forma oturur.
 * - Sinyal: hızlı imleç, scroll, tıklama dalgası ve periyodik tarama kanal ayrışması açar.
 */
const COMPOSITE_SHADER = `#version 300 es
precision highp float;

out vec4 outColor;

uniform sampler2D uSilk;
uniform sampler2D uName;
uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uRipples[${MAX_RIPPLES}];
uniform vec4 uNameRect;
uniform vec2 uNarrowStep;
uniform vec2 uWideStep;
uniform float uFontPx;
uniform float uNameAlpha;
uniform float uIntro;
uniform float uLight;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform vec2 uPointerChroma;
uniform float uScrollChroma;
uniform vec2 uSweep;
${SHARED}

const vec3 BONE = vec3(0.925, 0.922, 0.902);

vec2 toName(vec2 px) {
  return (px - uNameRect.xy) / uNameRect.zw;
}

vec3 nameAt(vec2 px) {
  return texture(uName, toName(px)).rgb;
}

// Harfin örtüsü. Açılışta (local < 1) dar bulanıklığın yüksek eşiğinden başlar: harf önce ince
// iskeleti olarak belirir, eşik düştükçe dışa doğru büyür ve sonunda keskin forma oturur.
float letterAlpha(vec2 px, float local) {
  vec3 field = nameAt(px);
  float grow = smoothstep(0.0, 0.8, local);
  float threshold = mix(0.95, 0.5, grow);
  float condensed = smoothstep(threshold - 0.05, threshold + 0.05, field.g) * step(0.001, local);
  return mix(condensed, field.r, smoothstep(0.78, 1.0, local));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uResolution;
  vec3 silk = texture(uSilk, uv).rgb;
  vec4 rect = uNameRect;

  if (uNameAlpha < 0.002 || frag.x < rect.x || frag.y < rect.y || frag.x > rect.x + rect.z || frag.y > rect.y + rect.w) {
    outColor = vec4(silk, 1.0);
    return;
  }

  // --- Harfi yerinden oynatan kuvvetler: tıklama dalgası ve tarama bandı ---
  float aspect = uResolution.x / uResolution.y;
  vec3 wave = shockwaves((uv - 0.5) * vec2(aspect, 1.0), uTime, uRipples);
  vec2 disp = wave.xy * uResolution.y * 0.8;

  float row = 1.0 - (frag.y - rect.y) / rect.w;
  float sweepDistance = (row - uSweep.x) / 0.2;
  float sweepBand = exp(-sweepDistance * sweepDistance) * uSweep.y;
  disp.x += sweepBand * uFontPx * 0.008;

  vec2 px = frag - disp;

  // Açılış soldan sağa, hafif çapraz bir dalga olarak ilerler.
  vec2 nameUv = toName(px);
  float local = clamp(uIntro * 1.7 - nameUv.x * 0.55 - row * 0.15, 0.0, 1.0);
  float forming = sin(PI * local);

  // --- Kanal ayrışması ---
  vec2 toMouse = uMouse - frag;
  float reach = uFontPx * 0.95;
  float near = exp(-dot(toMouse, toMouse) / (reach * reach)) * uMouseActive;
  vec2 chroma = uPointerChroma * near
    + vec2(uScrollChroma + (sweepBand * 0.04 + wave.z * 0.05 + forming * 0.03) * uFontPx, 0.0);

  float alpha = letterAlpha(px, local);
  float alphaSignal = letterAlpha(px - chroma, local);
  float alphaCounter = letterAlpha(px + chroma, local);
  vec3 field = nameAt(px);

  // --- Kumaşa düşen gölge: anahtar ışık sol üstten, yavaşça salınır; imleç ikinci ışık kaynağıdır ---
  vec2 keyDir = normalize(vec2(-0.62, 0.78) + vec2(sin(uTime * 0.11), cos(uTime * 0.09)) * 0.14);
  vec2 keyOffset = -keyDir * uFontPx * 0.055;
  vec2 fromMouse = frag - uMouse;
  vec2 cursorOffset = fromMouse * 0.08;
  float maxShadow = uFontPx * 0.17;
  float shadowLength = length(cursorOffset);
  if (shadowLength > maxShadow) cursorOffset *= maxShadow / shadowLength;
  float cursorPull = uMouseActive * exp(-dot(fromMouse, fromMouse) / pow(uFontPx * 2.4, 2.0));
  vec2 shadowOffset = mix(keyOffset, cursorOffset, cursorPull);

  float softShadow = clamp(nameAt(px - shadowOffset).b * 1.8, 0.0, 1.0);
  float contactShadow = nameAt(px - shadowOffset * 0.3).g;
  float settled = smoothstep(0.55, 1.0, local);
  float occlusion = (softShadow * 0.55 + contactShadow * 0.2) * uLight * settled;
  vec3 color = silk * (1.0 - occlusion);

  // Harf oluşurken çevresinde sinyal renkli bir ışık toplanır.
  color += SIGNAL * field.b * 0.55 * forming;

  // Ayrışan kanallar harfin iki yanında ince renk saçakları olarak görünür.
  color = mix(color, COUNTER, alphaCounter * 0.7);
  color = mix(color, SIGNAL, alphaSignal * 0.75);

  // --- Yüzey: düz, saten kemik beyazı; ışık yalnızca kenardaki ince pahta toplanır ---
  float narrowX = texture(uName, nameUv + vec2(uNarrowStep.x, 0.0)).g - texture(uName, nameUv - vec2(uNarrowStep.x, 0.0)).g;
  float narrowY = texture(uName, nameUv + vec2(0.0, uNarrowStep.y)).g - texture(uName, nameUv - vec2(0.0, uNarrowStep.y)).g;
  vec2 slope = vec2(narrowX, narrowY);
  // Kenar yönü harfin dışına bakar. Pah, kenarın hemen içindeki birkaç piksellik banttır.
  vec2 outward = -slope / max(length(slope), 1e-4);
  float chamfer = (1.0 - smoothstep(0.5, 0.66, field.g)) * smoothstep(0.004, 0.03, length(slope));

  float wideX = texture(uName, nameUv + vec2(uWideStep.x, 0.0)).b - texture(uName, nameUv - vec2(uWideStep.x, 0.0)).b;
  float wideY = texture(uName, nameUv + vec2(0.0, uWideStep.y)).b - texture(uName, nameUv - vec2(0.0, uWideStep.y)).b;

  // Harfin gövdesi kalın bir cam çubuk gibi davranır: altındaki kumaşın ışığı içinden kırılarak, akarak geçer.
  vec3 inside = texture(uSilk, uv + vec2(wideX, wideY) * 0.22).rgb;
  float satin = smoothstep(0.035, 0.3, dot(inside, vec3(0.333)));
  vec3 face = BONE * (0.86 + satin * 0.16);

  // Anahtar ışığa bakan pah parlar, karşı taraftaki kararır: harf kesilmiş kalın bir levha gibi okunur.
  float keyFacing = dot(outward, keyDir);
  face *= 1.0 + chamfer * (keyFacing > 0.0 ? keyFacing * 0.24 : keyFacing * 0.32) * uLight;

  // İmleç ışığı: ona bakan pah sinyal rengiyle yanar, yüzey hafifçe soğur.
  float facing = smoothstep(0.05, 0.7, dot(outward, normalize(toMouse + 1e-5)));
  face = mix(face, SIGNAL * 0.92 + 0.08, facing * chamfer * near);
  face = mix(face, face * vec3(0.86, 1.0, 1.03), near * 0.35);

  // Yeni oluşan harf soğuk beyaz bir parlaklıkla doğar, sonra kemik beyazına oturur.
  face = mix(vec3(0.74, 1.0, 1.0), face, smoothstep(0.5, 1.0, local));

  color = mix(color, face, alpha);
  outColor = vec4(mix(silk, color, uNameAlpha), 1.0);
}`

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl: WebGL2RenderingContext, vertex: WebGLShader, fragmentSource: string) {
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  if (!fragment) return null
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  return program
}

function getUniforms<T extends string>(gl: WebGL2RenderingContext, program: WebGLProgram, names: readonly T[]) {
  return Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    T,
    WebGLUniformLocation | null
  >
}

const SILK_UNIFORMS = [
  "uResolution",
  "uTime",
  "uMouse",
  "uMouseVelocity",
  "uMouseForce",
  "uReveal",
  "uScroll",
  "uRipples",
] as const

const COMPOSITE_UNIFORMS = [
  "uSilk",
  "uName",
  "uResolution",
  "uTime",
  "uRipples",
  "uNameRect",
  "uNarrowStep",
  "uWideStep",
  "uFontPx",
  "uNameAlpha",
  "uIntro",
  "uLight",
  "uMouse",
  "uMouseActive",
  "uPointerChroma",
  "uScrollChroma",
  "uSweep",
] as const

// Kumaş yumuşak olduğundan düşük çözünürlükte çizilir; isim ise keskin kalsın diye tam çözünürlükte.
const RENDER_SCALE = 0.55
const MAX_DPR = 2
const TIME_OFFSET = 12

// İsim dokusu: DOM'daki harflerle birebir aynı font, ağırlık ve konumda çizilir.
const NAME_WEIGHT = 380
// Gölge ve bulanıklık dokunun dışına taşmasın diye harflerin çevresinde bırakılan pay (em).
const NAME_PAD = 0.32
// Dar bulanıklık hem pahın yönünü hem açılıştaki "iskeletten büyüme" alanını verir.
const NARROW_SIGMA = 0.02
const WIDE_SIGMA = 0.065
// İmleç bu hızda (px/sn) ve üzerinde hareket ederken kanal ayrışması tam açılır.
const FULL_SPEED = 1800
const SWEEP_DURATION = 1500

interface NameTexture {
  /** Doku, h1 kutusunun her yanından bu kadar (CSS px) taşar. */
  pad: number
  width: number
  fontSize: number
  narrowStep: [number, number]
  wideStep: [number, number]
}

/**
 * İsmi R/G/B kanallarına ayrılmış bir dokuya çizer. Bulanık kopyalar `shadowBlur` ile üretilir:
 * metin tuvalin dışına çizilir, yalnızca kaydırılmış gölgesi içeri düşer (her tarayıcıda çalışır).
 */
function drawNameTexture(h1: HTMLElement): { canvas: HTMLCanvasElement; info: NameTexture } | null {
  const chars = Array.from(h1.querySelectorAll<HTMLElement>("[data-char]"))
  const width = h1.offsetWidth
  const height = h1.offsetHeight
  if (!chars.length || !width || !height) return null

  const style = getComputedStyle(h1)
  const fontSize = parseFloat(style.fontSize)
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const pad = Math.ceil(fontSize * NAME_PAD)
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil((width + pad * 2) * dpr)
  canvas.height = Math.ceil((height + pad * 2) * dpr)
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.font = `${NAME_WEIGHT} ${fontSize}px ${style.fontFamily}`
  ctx.textBaseline = "alphabetic"

  // Satır içi yerleşimdeki taban çizgisi: yarım satır aralığı + fontun üst yüksekliği.
  const metrics = ctx.measureText("Yy")
  const ascent = metrics.fontBoundingBoxAscent
  const descent = metrics.fontBoundingBoxDescent
  const glyphs = chars.map((char) => ({
    text: char.textContent ?? "",
    x: pad + char.offsetLeft,
    y: pad + char.offsetTop + (char.offsetHeight - ascent - descent) / 2 + ascent,
  }))

  ctx.globalCompositeOperation = "lighter"
  const shift = width + pad * 2 + 64

  function layer(color: string, sigma: number) {
    ctx!.save()
    ctx!.fillStyle = color
    if (sigma > 0) {
      // Gölge bulanıklığı ve kaydırması dönüşüm matrisinden etkilenmez; cihaz pikseliyle verilir.
      ctx!.shadowColor = color
      ctx!.shadowBlur = sigma * fontSize * dpr * 2
      ctx!.shadowOffsetX = shift * dpr
      glyphs.forEach((glyph) => ctx!.fillText(glyph.text, glyph.x - shift, glyph.y))
    } else {
      glyphs.forEach((glyph) => ctx!.fillText(glyph.text, glyph.x, glyph.y))
    }
    ctx!.restore()
  }

  layer("#ff0000", 0)
  layer("#00ff00", NARROW_SIGMA)
  layer("#0000ff", WIDE_SIGMA)

  // Türev adımı bulanıklığın yarısı kadardır; böylece kenar eğimi her çözünürlükte aynı görünür.
  const step = (sigma: number): [number, number] => [
    (sigma * fontSize * dpr * 0.5) / canvas.width,
    (sigma * fontSize * dpr * 0.5) / canvas.height,
  ]

  return {
    canvas,
    info: { pad, width, fontSize, narrowStep: step(NARROW_SIGMA), wideStep: step(WIDE_SIGMA) },
  }
}

export function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Derleme süresi açılış terminalinde gerçek değer olarak gösterilir.
    const compileStart = performance.now()
    const failBoot = () => reportBoot("shader", { ok: false, ms: performance.now() - compileStart })

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) return failBoot()

    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    if (!vertex) return failBoot()
    const silkProgram = createProgram(gl, vertex, SILK_SHADER)
    const compositeProgram = silkProgram && createProgram(gl, vertex, COMPOSITE_SHADER)
    gl.deleteShader(vertex)
    if (!silkProgram || !compositeProgram) return failBoot()
    reportBoot("shader", { ok: true, ms: performance.now() - compileStart })

    const silkUniforms = getUniforms(gl, silkProgram, SILK_UNIFORMS)
    const compositeUniforms = getUniforms(gl, compositeProgram, COMPOSITE_UNIFORMS)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    function createTexture() {
      const texture = gl!.createTexture()
      gl!.bindTexture(gl!.TEXTURE_2D, texture)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
      return texture
    }

    const silkTexture = createTexture()
    const nameTexture = createTexture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    const framebuffer = gl.createFramebuffer()
    let silkWidth = 1
    let silkHeight = 1

    const reduceMotion = prefersReducedMotion()
    const canHover = hasFinePointer()
    const startTime = performance.now()
    const shaderTime = (now: number) => (now - startTime) / 1000 + TIME_OFFSET

    const section = canvas.closest("section")
    const title = section?.querySelector<HTMLElement>("#hero-title") ?? null
    const content = section?.querySelector<HTMLElement>("[data-hero-content]") ?? null
    // Hareketi azaltılmış modda isim DOM'da kalır; WebGL yalnızca kumaşı çizer.
    const useGlass = !reduceMotion && Boolean(title)

    const state = {
      reveal: 0,
      mouseX: 0.64,
      mouseY: 0.32,
      targetX: 0.64,
      targetY: 0.32,
      velocityX: 0,
      velocityY: 0,
      force: 0,
    }
    // İsmin ışığı imleci silikten daha çevik izler; ışık elde tutuluyormuş gibi hissettirir.
    const light = {
      x: -1e4,
      y: -1e4,
      targetX: -1e4,
      targetY: -1e4,
      active: 0,
      targetActive: 0,
      speed: 0,
      dirX: 1,
      dirY: 0,
      travel: 0,
      lastTick: 0,
    }
    const nameState = { intro: 0, light: 0 }
    const sweep = { active: false, start: 0 }
    const sweepEase = gsap.parseEase("power2.inOut")

    // Halka tamponu: her ripple (x, y, başlangıç zamanı, güç) olarak tutulur.
    const ripples = new Float32Array(MAX_RIPPLES * 4)
    let rippleIndex = 0

    let nameInfo: NameTexture | null = null
    // Söküldükten sonra çözülen font sözü, silinmiş dokuya yazmaya çalışmasın. Silinmiş doku bağlanamayınca
    // yükleme o an bağlı olan başka bir dokuya (ör. kumaşın FBO'su) düşer ve sahneyi bozar.
    let isDisposed = false
    let fontsReady = false
    let solidValue = -1

    function buildName() {
      if (isDisposed || !useGlass || !fontsReady || !title) return
      const result = drawNameTexture(title)
      if (!result) return
      gl!.bindTexture(gl!.TEXTURE_2D, nameTexture)
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, result.canvas)
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false)
      nameInfo = result.info
      // DOM harfleri artık yalnızca erişilebilirlik ve yerleşim için durur (CSS'te şeffaflaşır).
      title.setAttribute("data-glass", "")
      requestRender()
    }

    function resize() {
      const width = canvas!.clientWidth
      const height = canvas!.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas!.width = Math.max(1, Math.round(width * dpr))
      canvas!.height = Math.max(1, Math.round(height * dpr))
      silkWidth = Math.max(1, Math.round(width * dpr * RENDER_SCALE))
      silkHeight = Math.max(1, Math.round(height * dpr * RENDER_SCALE))

      gl!.bindTexture(gl!.TEXTURE_2D, silkTexture)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, silkWidth, silkHeight, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, framebuffer)
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, silkTexture, 0)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
    }

    let isVisible = true
    // Preloader kalkana kadar kumaş görünmez; GPU'yu boşuna meşgul edip sayacı takıltmamak için çizilmez.
    let isIntroDone = false
    let frameId = 0

    /** İsmin bu karedeki ekran dikdörtgeni (canvas pikseli, sol alt köşe) ve görünürlüğü. */
    function measureName() {
      if (!nameInfo || !title) return null
      const canvasRect = canvas!.getBoundingClientRect()
      const rect = title.getBoundingClientRect()
      const scale = rect.width / nameInfo.width
      const ratio = canvas!.width / canvasRect.width
      const pad = nameInfo.pad * scale

      // Masaüstü dalışında isim büyümeye başlayınca keskin DOM metnine devredilir.
      const solid = gsap.utils.clamp(0, 1, (scale - 1.03) / 0.27)
      const rounded = Math.round(solid * 1000) / 1000
      if (rounded !== solidValue) {
        solidValue = rounded
        title.style.setProperty("--name-solid", String(rounded))
      }
      // Mobilde scroll ile içerik soluklaşır; isim de onunla birlikte söner.
      const contentOpacity = content ? Number(gsap.getProperty(content, "opacity")) : 1

      return {
        left: (rect.left - pad - canvasRect.left) * ratio,
        bottom: (canvasRect.bottom - rect.bottom - pad) * ratio,
        width: (rect.width + pad * 2) * ratio,
        height: (rect.height + pad * 2) * ratio,
        fontPx: nameInfo.fontSize * scale * ratio,
        alpha: (1 - solid) * contentOpacity,
        ratio,
        canvasRect,
      }
    }

    function render(now: number) {
      frameId = 0
      if (!isVisible || !isIntroDone || document.hidden) return

      // İmleç konumu, hızı ve itme kuvveti her karede yumuşatılır; kumaş ağır ve pahalı hissettirir.
      state.mouseX += (state.targetX - state.mouseX) * 0.06
      state.mouseY += (state.targetY - state.mouseY) * 0.06
      state.velocityX *= 0.92
      state.velocityY *= 0.92
      state.force *= 0.94

      const time = reduceMotion ? TIME_OFFSET : shaderTime(now)

      // --- 1. geçiş: kumaş ---
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, framebuffer)
      gl!.viewport(0, 0, silkWidth, silkHeight)
      gl!.useProgram(silkProgram)
      gl!.uniform2f(silkUniforms.uResolution, silkWidth, silkHeight)
      gl!.uniform1f(silkUniforms.uTime, time)
      gl!.uniform2f(silkUniforms.uMouse, state.mouseX, state.mouseY)
      gl!.uniform2f(silkUniforms.uMouseVelocity, state.velocityX, state.velocityY)
      gl!.uniform1f(silkUniforms.uMouseForce, state.force)
      gl!.uniform1f(silkUniforms.uReveal, state.reveal)
      gl!.uniform1f(silkUniforms.uScroll, heroState.progress)
      gl!.uniform4fv(silkUniforms.uRipples, ripples)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)

      // --- 2. geçiş: kumaş + isim ---
      const name = measureName()
      const seconds = light.lastTick ? Math.min(0.05, Math.max(0.004, (now - light.lastTick) / 1000)) : 1 / 60
      light.lastTick = now
      light.speed = light.speed * 0.82 + Math.min(1, light.travel / seconds / FULL_SPEED) * 0.18
      light.travel = 0
      light.x += (light.targetX - light.x) * 0.2
      light.y += (light.targetY - light.y) * 0.2
      light.active += (light.targetActive - light.active) * 0.08

      let sweepY = 0
      let sweepStrength = 0
      if (sweep.active) {
        const t = (now - sweep.start) / SWEEP_DURATION
        if (t >= 1) {
          sweep.active = false
        } else {
          sweepY = -0.25 + sweepEase(t) * 1.5
          sweepStrength = Math.sin(Math.PI * t)
        }
      }

      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
      gl!.viewport(0, 0, canvas!.width, canvas!.height)
      gl!.useProgram(compositeProgram)
      gl!.activeTexture(gl!.TEXTURE0)
      gl!.bindTexture(gl!.TEXTURE_2D, silkTexture)
      gl!.activeTexture(gl!.TEXTURE1)
      gl!.bindTexture(gl!.TEXTURE_2D, nameTexture)
      gl!.uniform1i(compositeUniforms.uSilk, 0)
      gl!.uniform1i(compositeUniforms.uName, 1)
      gl!.uniform2f(compositeUniforms.uResolution, canvas!.width, canvas!.height)
      gl!.uniform1f(compositeUniforms.uTime, time)
      gl!.uniform4fv(compositeUniforms.uRipples, ripples)

      if (name && nameInfo) {
        const fontPx = name.fontPx
        // Dalış sırasında isim büyüdükçe ayrışma da büyür; ekrandaki etkiyi sabit tutmak için bölünür.
        const scrollChroma = (scrollSignal.velocity * fontPx * 0.03) / (1 + heroState.progress * 10)
        const pointerChroma = light.speed * fontPx * 0.04
        gl!.uniform4f(compositeUniforms.uNameRect, name.left, name.bottom, name.width, name.height)
        gl!.uniform2f(compositeUniforms.uNarrowStep, nameInfo.narrowStep[0], nameInfo.narrowStep[1])
        gl!.uniform2f(compositeUniforms.uWideStep, nameInfo.wideStep[0], nameInfo.wideStep[1])
        gl!.uniform1f(compositeUniforms.uFontPx, fontPx)
        gl!.uniform1f(compositeUniforms.uNameAlpha, name.alpha)
        gl!.uniform1f(compositeUniforms.uIntro, nameState.intro)
        gl!.uniform1f(compositeUniforms.uLight, nameState.light)
        gl!.uniform2f(
          compositeUniforms.uMouse,
          (light.x - name.canvasRect.left) * name.ratio,
          (name.canvasRect.bottom - light.y) * name.ratio
        )
        gl!.uniform1f(compositeUniforms.uMouseActive, light.active)
        gl!.uniform2f(compositeUniforms.uPointerChroma, light.dirX * pointerChroma, -light.dirY * pointerChroma)
        gl!.uniform1f(compositeUniforms.uScrollChroma, scrollChroma)
        gl!.uniform2f(compositeUniforms.uSweep, sweepY, sweepStrength)
      } else {
        gl!.uniform1f(compositeUniforms.uNameAlpha, 0)
      }
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)

      if (!reduceMotion) frameId = requestAnimationFrame(render)
    }

    function requestRender() {
      if (!frameId) frameId = requestAnimationFrame(render)
    }

    function toShaderSpace(clientX: number, clientY: number) {
      const bounds = canvas!.getBoundingClientRect()
      const x = (clientX - bounds.left) / bounds.width
      const y = 1 - (clientY - bounds.top) / bounds.height
      return { x, y, aspect: bounds.width / bounds.height }
    }

    function startSweep() {
      if (!nameInfo || sweep.active || heroState.progress > 0.001 || document.hidden) return
      sweep.active = true
      sweep.start = performance.now()
    }

    let lastX: number | null = null
    let lastY: number | null = null
    let lastMove = 0
    function handlePointerMove(event: PointerEvent) {
      const { x, y, aspect } = toShaderSpace(event.clientX, event.clientY)
      state.targetX = x
      state.targetY = y

      if (lastX !== null && lastY !== null) {
        const bounds = canvas!.getBoundingClientRect()
        const dx = (event.clientX - lastX) / bounds.height
        const dy = -(event.clientY - lastY) / bounds.height
        state.velocityX = gsap.utils.clamp(-0.25, 0.25, state.velocityX + dx * 0.6)
        state.velocityY = gsap.utils.clamp(-0.25, 0.25, state.velocityY + dy * 0.6)
        state.force = Math.min(1, state.force + Math.hypot(dx * aspect, dy) * 0.9)

        const moveX = event.clientX - lastX
        const moveY = event.clientY - lastY
        const distance = Math.hypot(moveX, moveY)
        if (distance > 0.5) {
          light.dirX = moveX / distance
          light.dirY = moveY / distance
        }
        light.travel += distance
      }
      lastX = event.clientX
      lastY = event.clientY
      lastMove = performance.now()

      if (canHover && event.pointerType !== "touch") {
        if (light.targetActive === 0) {
          // Işık ilk kez belirdiğinde boşluktan kayarak gelmesin, imlecin olduğu yerde doğsun.
          light.x = event.clientX
          light.y = event.clientY
        }
        light.targetX = event.clientX
        light.targetY = event.clientY
        light.targetActive = 1
      }
    }

    function handlePointerLeave() {
      light.targetActive = 0
      lastX = null
      lastY = null
    }

    function handlePointerDown(event: PointerEvent) {
      if (reduceMotion) return
      const target = event.target as HTMLElement | null
      // Link ve butonlara tıklamak dalga üretmez; yalnızca hero yüzeyi "kumaş"tır.
      if (!section || !target || !section.contains(target) || target.closest("a, button, input, textarea")) return

      const { x, y, aspect } = toShaderSpace(event.clientX, event.clientY)
      const base = rippleIndex * 4
      ripples[base] = (x - 0.5) * aspect
      ripples[base + 1] = y - 0.5
      ripples[base + 2] = shaderTime(performance.now())
      ripples[base + 3] = 1
      rippleIndex = (rippleIndex + 1) % MAX_RIPPLES

      if (title?.contains(target)) startSweep()
    }

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting
      if (isVisible) requestRender()
    })
    observer.observe(canvas)

    const resizeObserver = new ResizeObserver(() => {
      resize()
      buildName()
      requestRender()
    })
    resizeObserver.observe(canvas)
    if (title) resizeObserver.observe(title)

    function handleVisibility() {
      if (!document.hidden) requestRender()
    }

    function handleScroll() {
      if (reduceMotion) requestRender()
    }

    resize()
    requestRender()

    if (useGlass && title) {
      const font = `${NAME_WEIGHT} ${parseFloat(getComputedStyle(title).fontSize)}px ${getComputedStyle(title).fontFamily}`
      document.fonts
        .load(font, "Yasin Eryılmaz")
        .catch(() => [])
        .then(() => document.fonts.ready)
        .then(() => {
          fontsReady = true
          buildName()
        })
    }

    let ambientTimer = 0
    let introTimer = 0
    // Ara sıra kendiliğinden geçen tarama, ismin canlı olduğunu hover beklemeden hissettirir.
    function scheduleAmbient(delay: number) {
      ambientTimer = window.setTimeout(() => {
        if (performance.now() - lastMove > 1500 && window.scrollY < window.innerHeight * 0.5) startSweep()
        scheduleAmbient(7000 + Math.random() * 4000)
      }, delay)
    }

    const unsubscribe = onIntroComplete(() => {
      isIntroDone = true
      requestRender()
      gsap.to(state, {
        reveal: 1,
        duration: reduceMotion ? 0.01 : 3.2,
        ease: "power2.out",
        onUpdate: reduceMotion ? requestRender : undefined,
      })
      if (!useGlass) return
      gsap.to(nameState, { intro: 1, duration: 2.6, ease: "power2.inOut", delay: 0.15 })
      gsap.to(nameState, { light: 1, duration: 1.8, ease: "power2.out", delay: 1.7 })
      introTimer = window.setTimeout(() => {
        startSweep()
        scheduleAmbient(8000 + Math.random() * 3000)
      }, 3100)
    })

    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    window.addEventListener("pointerdown", handlePointerDown, { passive: true })
    document.documentElement.addEventListener("pointerleave", handlePointerLeave)
    window.addEventListener("scroll", handleScroll, { passive: true })
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      isDisposed = true
      unsubscribe()
      cancelAnimationFrame(frameId)
      window.clearTimeout(ambientTimer)
      window.clearTimeout(introTimer)
      gsap.killTweensOf(state)
      gsap.killTweensOf(nameState)
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerdown", handlePointerDown)
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave)
      window.removeEventListener("scroll", handleScroll)
      document.removeEventListener("visibilitychange", handleVisibility)
      title?.removeAttribute("data-glass")
      title?.style.removeProperty("--name-solid")
      gl.deleteProgram(silkProgram)
      gl.deleteProgram(compositeProgram)
      gl.deleteBuffer(buffer)
      gl.deleteTexture(silkTexture)
      gl.deleteTexture(nameTexture)
      gl.deleteFramebuffer(framebuffer)
    }
  }, [])

  return <canvas aria-hidden="true" className="absolute inset-0 h-full w-full bg-ink" ref={canvasRef} />
}
