import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/createTestApp.js';

function dateKey(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

describe('daily counter reset', () => {
  it('keeps today\'s counter values', () => {
    const { window, cleanup } = createTestApp({
      storage: {
        'tesbihat:counters': { version: 2, date: dateKey(0), values: { 'sabah-1': 12 }, completions: { 'sabah-1': 3 } },
      },
    });
    expect(window.__TEST_STATE__.counters['sabah-1']).toBe(12);
    cleanup();
  });

  it('starts a new day with empty prayer counters but keeps completion totals', () => {
    const { window, cleanup } = createTestApp({
      storage: {
        'tesbihat:counters': { version: 2, date: dateKey(-1), values: { 'sabah-1': 33 }, completions: { 'sabah-1': 4 } },
      },
    });
    expect(window.__TEST_STATE__.counters['sabah-1']).toBeUndefined();
    expect(window.__TEST_STATE__.counterCompletions['sabah-1']).toBe(4);
    cleanup();
  });

  it('keeps dhikr, prayer collection and Three Months counters across days', () => {
    const values = {
      'zikir-core-y-lat-f-1': 80,
      'dualar-gunluk-zikirler-2': 40,
      'ucaylar-recep-tesbihler-1': 60,
      'yatsi-4': 10,
    };
    const { window, cleanup } = createTestApp({
      storage: { 'tesbihat:counters': { version: 2, date: dateKey(-2), values, completions: {} } },
    });
    const { counters } = window.__TEST_STATE__;
    expect(counters['zikir-core-y-lat-f-1']).toBe(80);
    expect(counters['dualar-gunluk-zikirler-2']).toBe(40);
    expect(counters['ucaylar-recep-tesbihler-1']).toBe(60);
    expect(counters['yatsi-4']).toBeUndefined();
    cleanup();
  });

  it('keeps values saved by older versions that had no date', () => {
    const { window, cleanup } = createTestApp({
      storage: {
        'tesbihat:counters': { version: 2, values: { 'ogle-2': 7 }, completions: {} },
      },
    });
    expect(window.__TEST_STATE__.counters['ogle-2']).toBe(7);
    cleanup();
  });

  it('rolls over while the app stays open', () => {
    const { window, cleanup } = createTestApp({
      storage: {
        'tesbihat:counters': { version: 2, date: dateKey(0), values: { 'aksam-1': 5, 'zikir-x-1': 9 }, completions: {} },
      },
    });
    const state = window.__TEST_STATE__;
    expect(window.rolloverCountersIfNewDay()).toBe(false);
    state.counterDate = dateKey(-1);
    expect(window.rolloverCountersIfNewDay()).toBe(true);
    expect(state.counters['aksam-1']).toBe(0);
    expect(state.counters['zikir-x-1']).toBe(9);
    const saved = JSON.parse(window.localStorage.getItem('tesbihat:counters'));
    expect(saved.date).toBe(dateKey(0));
    cleanup();
  });
});

describe('auto counters', () => {
  it('recognises kere, kez and times as repetition words', () => {
    const { window, cleanup } = createTestApp();
    const result = window.injectAutoCounters(['Yâ Latîf (129 kere)', '', 'Estağfirullah (100 kez)', '', 'Subhanallah (33 times)'].join('\n'));
    expect(result).toContain('(counter:129)');
    expect(result).toContain('(counter:100)');
    expect(result).toContain('(counter:33)');
    cleanup();
  });
});

describe('counter cards', () => {
  it('keep counting from zero after the prayer is marked complete', () => {
    const { window, cleanup } = createTestApp();
    const { document } = window;
    const container = document.createElement('div');
    container.innerHTML = '<p>Zikir<span class="counter-placeholder" data-counter-target="3"></span></p>';
    document.body.append(container);
    window.setupCounters(container, 'sabah');

    const display = container.querySelector('.counter-display');
    display.click();
    display.click();
    display.click();
    expect(window.__TEST_STATE__.counters['sabah-1']).toBe(3);
    expect(display.disabled).toBe(true);

    window.resetPrayerCounters('sabah', { container });
    expect(display.disabled).toBe(false);
    display.click();
    expect(window.__TEST_STATE__.counters['sabah-1']).toBe(1);
    expect(container.querySelector('.counter-display__value').textContent).toBe('1');
    cleanup();
  });

  it('undo removes the last count and the completion it caused', () => {
    const { window, cleanup } = createTestApp();
    const { document } = window;
    const container = document.createElement('div');
    container.innerHTML = '<p>Zikir<span class="counter-placeholder" data-counter-target="2"></span></p>';
    document.body.append(container);
    window.setupCounters(container, 'ogle');

    const display = container.querySelector('.counter-display');
    const undo = container.querySelector('.counter-undo');
    display.click();
    display.click();
    expect(window.__TEST_STATE__.counterCompletions['ogle-1']).toBe(1);
    undo.click();
    expect(window.__TEST_STATE__.counters['ogle-1']).toBe(1);
    expect(window.__TEST_STATE__.counterCompletions['ogle-1']).toBe(0);
    cleanup();
  });
});

describe('full-screen counter', () => {
  it('counts taps anywhere on the screen and closes with Escape', () => {
    const { window, cleanup } = createTestApp();
    const { document } = window;
    const container = document.createElement('div');
    container.innerHTML = '<p>Sübhânallah (33 defa)</p><p><span class="counter-placeholder" data-counter-target="33"></span></p><p>Sonraki metin</p>';
    document.querySelector('.app').append(container);
    window.setupCounters(container, 'sabah');

    container.querySelector('.counter-focus-open').click();
    const overlay = document.querySelector('.counter-focus');
    expect(overlay).not.toBeNull();
    expect(overlay.querySelector('.counter-focus__label').textContent).toContain('Sübhânallah');

    overlay.click();
    overlay.querySelector('.counter-focus__label').click();
    overlay.querySelector('.counter-focus__pad').click();
    expect(window.__TEST_STATE__.counters['sabah-1']).toBe(3);
    expect(container.querySelector('.counter-display__value').textContent).toBe('3');
    expect(overlay.querySelector('.counter-focus__value').textContent).toBe('3');

    // The undo button inside the overlay must not count as a tap.
    overlay.querySelector('.counter-focus__actions .counter-reset').click();
    expect(window.__TEST_STATE__.counters['sabah-1']).toBe(2);

    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('.counter-focus')).toBeNull();
    cleanup();
  });

  it('shows the continue button once the target is reached', () => {
    const { window, cleanup } = createTestApp();
    const { document } = window;
    const container = document.createElement('div');
    container.innerHTML = '<p>Zikir</p><p><span class="counter-placeholder" data-counter-target="2"></span></p><p>Devamı</p>';
    document.body.append(container);
    window.setupCounters(container, 'ogle');
    const display = container.querySelector('.counter-display');
    const next = container.querySelector('.counter-next');
    expect(next.hidden).toBe(true);
    display.click();
    display.click();
    expect(next.hidden).toBe(false);
    cleanup();
  });
});

