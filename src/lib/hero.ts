/**
 * Hero sahnesinin scroll ilerlemesi (0 → 1). HeroStage yazar, shader her karede okur;
 * React state'i kullanılmadığı için scroll sırasında hiçbir yeniden render tetiklenmez.
 */
export const heroState = { progress: 0 }
