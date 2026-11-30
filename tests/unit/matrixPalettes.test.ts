import { describe, expect, it } from 'vitest';
import { FILM, LIGHT_MATRIX_PALETTES, lightPaletteById, matrixPalette } from '../../src/renderer/core/matrixPalettes';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe('matrixPalette', () => {
  it('keeps the film look in dark themes whatever is picked', () => {
    expect(matrixPalette('dark', 'mint')).toBe(FILM);
  });

  it('uses the picked palette in light themes', () => {
    expect(matrixPalette('light', 'sky').id).toBe('sky');
  });

  it('falls back to the default for nothing or an unknown name', () => {
    expect(lightPaletteById(null).id).toBe('mint');
    expect(lightPaletteById('gone').id).toBe('mint');
  });
});

describe('light palettes', () => {
  it('have their own names, and the film look stays one of them', () => {
    expect(new Set(LIGHT_MATRIX_PALETTES.map((palette) => palette.id)).size).toBe(LIGHT_MATRIX_PALETTES.length);
    expect(LIGHT_MATRIX_PALETTES).toContain(FILM);
  });

  it.each(LIGHT_MATRIX_PALETTES)('$name: the rain stands out from its background', ({ background, trail, head }) => {
    expect(contrast(trail, background)).toBeGreaterThanOrEqual(2.5);
    expect(contrast(head, background)).toBeGreaterThanOrEqual(3);
  });
});
