import { create } from 'zustand';
import type { VisionTheme } from '../themes';

/** The digital rain's colors, as #RRGGBB. */
export interface MatrixPalette {
  id: string;
  name: string;
  background: string;
  /** The symbols of a drop's tail. */
  trail: string;
  /** The first symbol of a drop. */
  head: string;
  /** The light around each symbol. */
  glow: string;
  /** Glow size in pixels, tail and head: on a pale background a big glow only smudges the symbols. */
  glowSize: { trail: number; head: number };
  /** How long tails stay readable: below 1 they fade later, as pale backgrounds swallow faint symbols. */
  fade: number;
}

/** Green on black, the film's own colors. */
export const FILM: MatrixPalette = { id: 'film', name: 'Film', background: '#000000', trail: '#2EFA0F', head: '#E5FFC2', glow: '#1EE600', glowSize: { trail: 7, head: 14 }, fade: 1 };

const ON_PALE = { glowSize: { trail: 2, head: 9 }, fade: 0.75 };
const ON_COLOR = { glowSize: { trail: 4, head: 11 }, fade: 0.85 };

/** What light themes can use (Dan, 2026-11-30: black looked wrong there). The first one is the default. */
export const LIGHT_MATRIX_PALETTES: MatrixPalette[] = [
  { id: 'mint', name: 'Mint', background: '#E6F6EA', trail: '#1C9A55', head: '#053D22', glow: '#4FD68C', ...ON_PALE },
  { id: 'paper', name: 'Paper', background: '#F4F2EC', trail: '#77736A', head: '#E0521B', glow: '#F7A37F', ...ON_PALE },
  { id: 'peach', name: 'Peach', background: '#FFEDE2', trail: '#E25F2C', head: '#7A2506', glow: '#FFA67E', ...ON_PALE },
  { id: 'sky', name: 'Sky', background: '#E4F1FC', trail: '#2B7FD4', head: '#0A2F5E', glow: '#7FBDF7', ...ON_PALE },
  { id: 'rose', name: 'Rose', background: '#FCE8EF', trail: '#D6457F', head: '#6B0E36', glow: '#F79ABF', ...ON_PALE },
  { id: 'sand', name: 'Sand', background: '#F5EBD3', trail: '#A8741A', head: '#4A2C05', glow: '#E5BC6A', ...ON_PALE },
  { id: 'coral', name: 'Coral', background: '#DB5526', trail: '#FFE6D6', head: '#FFFFFF', glow: '#FFC29E', ...ON_COLOR },
  { id: 'jade', name: 'Jade', background: '#2F7D5B', trail: '#BFF2D4', head: '#FFFFFF', glow: '#8CEBB4', ...ON_COLOR },
  FILM,
];

export function lightPaletteById(id: string | null): MatrixPalette {
  return LIGHT_MATRIX_PALETTES.find((palette) => palette.id === id) ?? LIGHT_MATRIX_PALETTES[0] ?? FILM;
}

/** Dark themes always get the film look; light themes the palette picked in Settings. */
export function matrixPalette(scheme: VisionTheme['scheme'], lightId: string): MatrixPalette {
  return scheme === 'dark' ? FILM : lightPaletteById(lightId);
}

const STORAGE_KEY = 'vision.matrixLight';

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

interface MatrixLightState {
  lightId: string;
  setLight: (id: string) => void;
}

/** Picked in Settings, remembered across launches. */
export const useMatrixLight = create<MatrixLightState>((set) => ({
  lightId: lightPaletteById(readStored()).id,
  setLight: (id) => {
    set({ lightId: id });
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Not remembering it is fine; it still switches.
    }
  },
}));
