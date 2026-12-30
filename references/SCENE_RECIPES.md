# GROWTHx Scene Lighting & Color Recipes (`AFTER` Standard)

Four universal, copy-paste-ready presets built for **`twoTone` (`src/hybrid/shade.ts`) + `cardShade` + `bgAtmosphere.ts` + `GRADE_CINEMATIC`**. Every recipe enforces **warm-vs-cool contrast**, **subtle bloom (`<= 0.15`)**, and **zero blown-out white glare**.

---

## 1. Interior Frío con Ventana (celda, laboratorio, pasillo, hospital)
Cool slate shadows + soft daylight window shafts + warm practical bulb accent so characters and key props pop cleanly.

```ts
// Lights & Fog
sun:  { color: "#fff0d8", intensity: 2.9, pos: [-3.4, 4.4, 3.6], target: [0.35, 0.75, -2.0], radius: 4 }
hemi: { sky: "#a9c0e0", ground: "#475266", intensity: 0.52 }
fog:  { color: "#7d8ea8", near: 10, far: 36 }

// TONE / CHAR uniforms (shade.ts)
TONE: {
  lit: [1.48, 1.41, 1.28], shade: [0.24, 0.29, 0.44], lift: [0.03, 0.04, 0.09],
  lambert: 0.36, sideK: 0.84, term: 0.24, bounce: [0.05, 0.04, 0.06], sat: 1.04,
}
CHAR: { charTint: [1.0, 0.96, 0.94], charShade: 0.90, grad: 0.07, bodyGrad: 0.16, sideTint: [0.84, 0.87, 0.98] }

// Post & Atmosphere
grade: "cinematic"
bloom: { intensity: 0.13, luminanceThreshold: 1.05, radius: 0.45 }
ao:    { alpha: 0.40 }
shafts: { rgb: "188, 224, 255", peakAlpha: 0.14 }
lampCone: { rgb: "255, 214, 145", peakAlpha: 0.05, bottomRadius: 0.36 } // subtle & clear of wall signs
```

---

## 2. Interior Cálido / Oficina (estudio, aula, biblioteca, taller)
Sunlit cream-ochre warmth balanced with cool slate-blue recessed shadows for crisp readability on chalkboards and desks.

```ts
// Lights & Fog
sun:  { color: "#ffe8c6", intensity: 2.85, pos: [-3.6, 4.8, 3.8], target: [0.3, 0.8, -1.8], radius: 4 }
hemi: { sky: "#d8e6f5", ground: "#8c6d4d", intensity: 0.56 }
fog:  { color: "#b6c2cf", near: 12, far: 40 }

// TONE / CHAR uniforms (shade.ts)
TONE: {
  lit: [1.52, 1.42, 1.24], shade: [0.27, 0.30, 0.43], lift: [0.04, 0.05, 0.10],
  lambert: 0.35, sideK: 0.85, term: 0.22, bounce: [0.07, 0.05, 0.04], sat: 1.08,
}
CHAR: { charTint: [1.0, 0.97, 0.93], charShade: 0.91, grad: 0.06, bodyGrad: 0.15, sideTint: [0.86, 0.88, 0.97] }

// Post & Atmosphere
grade: "cinematic"
bloom: { intensity: 0.12, luminanceThreshold: 1.06, radius: 0.44 }
ao:    { alpha: 0.38 }
shafts: { rgb: "255, 232, 186", peakAlpha: 0.12 }
lampCone: { rgb: "255, 224, 168", peakAlpha: 0.045, bottomRadius: 0.42 }
```

---

## 3. Noche con Lámpara Focal (interrogatorio, sótano, cuarto a las 2 AM)
Deep indigo ambient darkness with one unmistakable warm pool of light — crisp silhouettes, zero crushed-black mud.

```ts
// Lights & Fog
sun:  { color: "#ffd596", intensity: 2.7, pos: [1.4, 5.2, 2.2], target: [-0.2, 0.9, -0.4], radius: 5 }
hemi: { sky: "#4e638a", ground: "#232a3d", intensity: 0.48 }
fog:  { color: "#2d3954", near: 9, far: 30 }

// TONE / CHAR uniforms (shade.ts)
TONE: {
  lit: [1.46, 1.22, 0.88], shade: [0.16, 0.20, 0.36], lift: [0.04, 0.05, 0.12],
  lambert: 0.38, sideK: 0.78, term: 0.20, bounce: [0.06, 0.04, 0.05], sat: 1.05,
}
CHAR: { charTint: [1.0, 0.94, 0.86], charShade: 0.86, grad: 0.08, bodyGrad: 0.18, sideTint: [0.76, 0.80, 0.96] }

// Post & Atmosphere
grade: "cinematic"
bloom: { intensity: 0.14, luminanceThreshold: 1.02, radius: 0.48 }
ao:    { alpha: 0.48 }
shafts: null // omit daylight shafts at night (or swap to faint moonlight "145, 178, 235", peakAlpha: 0.08)
lampCone: { rgb: "255, 206, 128", peakAlpha: 0.075, bottomRadius: 0.62 }
```

---

## 4. Exterior Brillante / Atardecer (puente, calle, azotea, giro dramático)
Warm low-angle golden sunlight colliding against cool blue-violet sky shadows — high drama without burning highlights.

```ts
// Lights & Fog
sun:  { color: "#ffbd78", intensity: 3.15, pos: [-5.8, 3.2, 3.4], target: [0.0, 1.0, -0.5], radius: 4 }
hemi: { sky: "#9cb5dc", ground: "#6b5a5f", intensity: 0.54 }
fog:  { color: "#c9a8a0", near: 14, far: 48 }

// TONE / CHAR uniforms (shade.ts)
TONE: {
  lit: [1.52, 1.08, 0.72], shade: [0.24, 0.25, 0.46], lift: [0.05, 0.06, 0.15],
  lambert: 0.34, sideK: 0.84, term: 0.18, bounce: [0.10, 0.06, 0.05], sat: 1.12,
}
CHAR: { charTint: [1.0, 0.92, 0.82], charShade: 0.89, grad: 0.08, bodyGrad: 0.18, sideTint: [0.80, 0.82, 0.98] }

// Post & Atmosphere
grade: "golden" // or "cinematic" for cooler shadows
bloom: { intensity: 0.13, luminanceThreshold: 1.05, radius: 0.45 }
ao:    { alpha: 0.34 } // softer ground contact AO outdoors
shafts: { rgb: "255, 200, 138", peakAlpha: 0.11 }
lampCone: null
```

---

## Quick Usage Checklist
- Always keep **`bloom.intensity <= 0.15`** and `luminanceThreshold >= 1.02` so white stickman heads stay crisp (`~0.93` luma) with zero halo blowout.
- Shift recipes between acts (e.g. **Recipe 1 → Recipe 2 → Recipe 4**) to create instant visual momentum on twist beats.
- Use `woodBumpTex`, `cinderblockBumpTex`, or `concreteBumpTex` (`bumpScale: 0.014–0.026`) on major world surfaces; keep hero props readable and clean.
