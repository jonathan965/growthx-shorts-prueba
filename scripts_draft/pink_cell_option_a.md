# Opción A — The Pink Prison Cell Experiment (Baker-Miller Pink, 1979)

**Estado:** Paso 2 (Revisión de guion + Frame 0 — **SIN renderizar MP4 aún**)  
**Voz fija:** ElevenLabs **Dan** (`XA3P1cj7XJexe6Zq0ATX`, Starter, `stability: 0.34`, `similarity_boost: 0.78`, `style: 0.42`, `use_speaker_boost: true`)  
**Duración objetivo:** `~42–45 s` (`143 palabras` · inglés con números/años en formato hablado)  
**Escenario:** **100% espacio cerrado** (1 celda 3D que muta de gris concreto → rosa chicle `P-618` + 1 plano de escritorio/laboratorio con portapapeles)

---

## 1. Datos verificados (honestidad científica)
- En **1979**, el investigador **Alexander Schauss** convenció a los directores **Gene Baker** y **Ron Miller** de la prisión naval de **Seattle, Washington** (*Naval Correctional Facility*) de pintar una celda de retención con una fórmula exacta de rojo + blanco (`P-618`), hoy conocida como **Baker-Miller Pink**.
- La instalación reportó **156 días consecutivos sin incidentes violentos** en esa celda durante exposiciones cortas (~15 minutos).
- **Giro científico real:** estudios posteriores (replicaciones en los años 80) hallaron que el efecto calmante era **temporal e inconsistente**; al pasar de ~15–30 minutos, los internos se adaptaban y la irritación/agresión podía regresar.

---

## 2. Evaluación de ganchos con `hookscore.py` (Cero Spoiler)

| Opción | Hook | Score | Verdict |
|---|---|---|---|
| **A (Ganador)** | **`Before you lose your temper, why did 1 prison cell stop fights in 15 minutes?`** | **84** | **STRONG** |
| A (Alt 1) | `Before you throw a punch, why did 156 days inside this 1979 cell have zero fights?` | 72 | STRONG |
| A (Alt 2) | `If you stayed angry inside this 1979 cell, why would you fail in 15 minutes?` | 71 | WORKABLE |
| C (Backup) | `Before you bet you could last 45 minutes, why does this silent room break you?` | 70 | WORKABLE |
| C (Alt) | `Why would you start hearing your own blood inside the quietest room on Earth?` | 47 | WEAK |

**Desglose ganador (`The Warning`):** `SPECIFICITY 78` · `ADDRESS 96` · `STAKES 100` · `CURIOSITY 76` · `BREVITY 100` → **`84 STRONG`** *(cero spoiler: no menciona "pink", "paint" ni "Baker-Miller")*.

---

## 3. Guion limpio TTS (`guion_pink_cell.txt` — 143 palabras)

> Before you lose your temper, why did one prison cell stop fights in fifteen minutes?
> In nineteen seventy-nine, a Navy jail in Seattle had a huge problem.
> Angry inmates shoved guards, slammed doors, and tore apart holding rooms.
> So officers agreed to test one wild idea—without adding extra locks, cuffs, or guards.
> Wait… how can empty walls calm down a raging prisoner?
> They mixed red and white paint until the whole room glowed like bubblegum.
> Every bench, door, and wall turned a bright shade called Baker-Miller Pink.
> The jail reported one hundred fifty-six straight days with zero violent fights inside that cell.
> Here is the twist nobody mentions.
> Later tests showed it wore off fast—leave someone inside past thirty minutes, and the anger often roared right back.
> Still, next time you lose your temper, your room might cool you faster than willpower.

- **Subtítulos:** `Nunito Black` en **`yFraction: 0.72`** (altura exacta aprobada, sin cajitas grises).
- **Regla de composición:** reloj de pared, calendario `DAY 156` y placa `CELL P-618` SIEMPRE desplazados hacia los tercios laterales/superiores **fuera de la silueta de la cabeza** del stickman.

---

## 4. Mapa de beats, actuación stickman y paleta 3D (`9:16` cerrado)

| Beat | Línea | Set cerrado + luz/paleta | Stickman híbrido (`personaje.js`) | Props 3D / diegéticos (sin tapar cabeza) |
|---|---|---|---|---|
| **0.0–4.2 s (Frame 0)** | L01 Hook | **Celda gris fría** (`overcast` limpio, sin negros aplastados), rayo de luz desde ventanita alta con barrotes. | **Prisionero (`enfado`/`grito`)** inclinado adelante, puños tensos, sacudiendo/golpeando una taza metálica + kick `7 f` en `0.12 s`. **Test silencio < 1 s:** *"furia en una celda"*. | Reloj de pared en esquina **superior derecha** (`00:15`, lejos de la cabeza). |
| **4.2–11.0 s** | L02–L03 | Celda gris con puerta metálica 3D + letrero `SEATTLE · 1979` arriba a la izquierda. | Guardia (`gorra`, `nervioso`/`miedo`) sosteniendo `llave`/portapapeles frente a prisionero (`enfado`, `empujar`). | Calendario/pizarra `SEATTLE 1979` en zona alta izquierda. |
| **11.0–15.0 s** | L04 | Oficina/estudio cálido (`day` brillante, escritorio 3D). | Investigador (`gafas redondas`, `pillo`/`pensativo`) señalando un plano en la pizarra con `lupa`. | Pizarra 3D `NO EXTRA GUARDS` (a la derecha, cabeza libre). |
| **15.0–18.0 s (Duda)** | **L05** | Close-up en oficina (`cInf: 13`, *dutch tilt* `4.5°`). | Guardia (`sospecha` / `rascar`), ceja arqueada y signo `?` sutil, micro-pausa de audio `0.24 s`. | Fondo suavemente desenfocado (`LensBlur`). |
| **18.0–25.0 s** | L06–L07 | **Cambio explosivo de paleta:** cubo de pintura (`cubo`) + rodillo pintando en vivo la celda gris hasta **`#ff91af` Baker-Miller Pink** luminoso. | Guardia (`contento`) sosteniendo `cubo` de pintura rosa / brocha. | Etiqueta diegética `SHADE P-618` en pared lateral alta. |
| **25.0–29.5 s** | L08 | Celda **rosa chicle brillante** bañada en luz suave `day` — contraste cómico instantáneo. | El mismo prisionero furioso ahora sentado relajado/sorprendido (`dormido`/`contento`) con postura encogida y calma total. | Marcador de pared **alto derecho** contando `DAY 1 → DAY 156 · 0 FIGHTS`. |
| **29.5–36.5 s** | L09–L10 | Transición a **`golden` dramático** (sombras violeta `#444380`): el reloj avanza rápido `00:15 → 00:30` con destello sutil. | Prisionero vuelve a levantarse (`enfado` + `salto` + `squash/stretch`) mirando la pared rosa con irritación. | Reloj de pared en esquina superior derecha marca `30:00` en rojo. |
| **36.5–42.5 s (Loop)** | L11 | Vuelta limpia al encuadre exacto de **Frame 0** (celda gris/rosa dividida), corte invisible de loop. | Personaje mirando a cámara (`guino` / `pensativo`) con `taza` → empata directo con Frame 0. | Sin cajitas extra; cierre limpio en `Nunito Black`. |

---

## 5. Paquete de publicación (`@RicksClips3000`)
- **Título (sin spoiler):** `Why Did This Prison Cell Stop Fights?` *(38 chars)*
  - *Alt:* `The 1979 Paint Experiment Inside a Jail` *(39 chars)*
- **Descripción mínima:** `Why did this prison cell stop fights?`
- **Tags:** *(ninguno)* | **Categoría:** `Entertainment` | **Idioma:** `English (United States)`
- **Comentario fijado de debate:** `If you got locked in a bubblegum-pink room when you were furious, would it calm you down—or make you even madder?`
