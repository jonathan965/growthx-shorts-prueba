export const LIENZO: Readonly<{
  ancho: number;
  alto: number;
  cx: number;
  suelo: number;
  altura: number;
}>;
export const EXPRESIONES: readonly string[];
export const POSES: readonly string[];
export const SOMBREROS: readonly string[];
export const PELOS: readonly string[];
export const PATRONES: readonly string[];
export const OBJETOS: readonly string[];

export interface RopaDef {
  color?: string;
  color2?: string;
  patron?: string;
  cinturon?: string | null;
  cuello?: string | null;
  corbata?: string | null;
  letra?: string | null;
}

export interface AspectoDef {
  piel?: string;
  tinta?: string;
  cuerpo?: "tubo" | "tunica";
  ancho?: number;
  talla?: number;
  ropa?: RopaDef;
  brazos?: string;
  piernas?: string;
  pies?: string;
  sombrero?: string | null;
  colorSombrero?: string | null;
  colorSombrero2?: string | null;
  pelo?: string | null;
  colorPelo?: string;
  gafas?: "redondas" | "cuadradas" | "sol" | null;
  barba?: "corta" | "larga" | "perilla" | null;
  bigote?: "fino" | "grande" | null;
  colorBarba?: string;
  cejas?: "normal" | "gruesas";
  pestanas?: boolean;
}

export interface EstadoPersonaje {
  expresion?: string;
  boca?: number;
  parpadeo?: number;
  mira?: [number, number];
  pose?: string;
  poseDe?: string | null;
  poseK?: number;
  t?: number;
  anda?: number;
  paso?: number;
  agachado?: number;
  inclinacion?: number;
  espaldas?: boolean;
  objeto?: string | null;
  mano?: "izq" | "der";
  colorObjeto?: string | null;
}

export interface Punto2D {
  x: number;
  y: number;
}

export function crearAspecto(def?: AspectoDef): Required<AspectoDef>;
export function variante(aspectoBase: AspectoDef, semilla: number): Required<AspectoDef>;
export function dibujarPersonaje(ctx: CanvasRenderingContext2D, aspecto: AspectoDef, estado?: EstadoPersonaje): void;
export function anclas(aspecto: AspectoDef, estado?: EstadoPersonaje): {
  coronilla: Punto2D;
  cabeza: Punto2D;
  ojos: Punto2D;
  boca: Punto2D;
  pecho: Punto2D;
  manoIzq: Punto2D;
  manoDer: Punto2D;
  pies: Punto2D;
  tope: Punto2D;
};
