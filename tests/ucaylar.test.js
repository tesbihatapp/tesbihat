import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/createTestApp.js';

describe('Üç Aylar season selection', () => {
  it('shows the upcoming 1448 season before it starts', () => {
    const { window, cleanup } = createTestApp();
    expect(window.selectClosestUcAylarRange('recep', '2026-11-30').start).toBe('2026-12-10');
    expect(window.selectClosestUcAylarRange('ramazan', '2026-11-30').start).toBe('2027-02-08');
    cleanup();
  });

  it('keeps the current season while it is running, even when a later season exists', () => {
    const { window, cleanup } = createTestApp();
    // 1447 sezonunun içindeyiz; 1448 sezonu "gelecek" olsa da 1447 seçilmeli.
    expect(window.selectClosestUcAylarRange('recep', '2026-01-05').start).toBe('2025-12-21');
    expect(window.selectClosestUcAylarRange('ramazan', '2026-01-05').start).toBe('2026-02-19');
    cleanup();
  });

  it('uses the same season for every month (e.g. Recep totals during Ramazan)', () => {
    const { window, cleanup } = createTestApp();
    expect(window.selectClosestUcAylarRange('recep', '2027-02-20').start).toBe('2026-12-10');
    expect(window.selectClosestUcAylarRange('saban', '2027-02-20').start).toBe('2027-01-09');
    cleanup();
  });

  it('falls back to the most recent season after the last known one ends', () => {
    const { window, cleanup } = createTestApp();
    expect(window.selectClosestUcAylarRange('saban', '2027-06-01').start).toBe('2027-01-09');
    cleanup();
  });

  it('matches the Diyanet calendar for 1448', () => {
    const { window, cleanup } = createTestApp();
    expect(window.getUcAylarRangeForDate('recep', '2026-12-10')).toMatchObject({ start: '2026-12-10', end: '2027-01-08' });
    expect(window.getUcAylarRangeForDate('saban', '2027-01-09')).toMatchObject({ start: '2027-01-09', end: '2027-02-07' });
    expect(window.getUcAylarRangeForDate('ramazan', '2027-03-08')).toMatchObject({ start: '2027-02-08', end: '2027-03-08' });
    expect(window.getUcAylarRangeForDate('ramazan', '2027-03-09')).toBeNull();
    cleanup();
  });
});
