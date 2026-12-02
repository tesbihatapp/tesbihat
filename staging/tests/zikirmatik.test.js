import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT_DIR = path.dirname(fileURLToPath(new URL('../zikirmatik.js', import.meta.url)));
const SCRIPT = readFileSync(path.join(ROOT_DIR, 'zikirmatik.js'), 'utf8');

let dom = null;

function setup(storedData) {
  dom = new JSDOM('<!doctype html><html lang="tr"><body><main id="content"></main></body></html>', {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.CSS = window.CSS || {};
  window.CSS.escape = window.CSS.escape || ((value) => String(value).replace(/["\\]/g, '\\$&'));
  if (storedData) {
    window.localStorage.setItem('tesbihat:zikirmatik', JSON.stringify(storedData));
  }
  window.eval(SCRIPT);
  return window;
}

function render(window) {
  const content = window.document.getElementById('content');
  window.Zikirmatik.render(content);
  return {
    pad: content.querySelector('.zm-pad'),
    count: () => content.querySelector('.zm-pad__count').textContent,
    label: () => content.querySelector('.zm-label').textContent,
    undo: content.querySelector('.zm-control'),
    reset: content.querySelector('.zm-control--reset'),
    stored: () => JSON.parse(window.localStorage.getItem('tesbihat:zikirmatik')),
    content,
  };
}

function tap(element, times = 1) {
  for (let i = 0; i < times; i += 1) {
    element.click();
  }
}

afterEach(() => {
  if (dom) {
    dom.window.Zikirmatik?.destroy();
    dom.window.close();
    dom = null;
  }
});

describe('Zikirmatik computeView', () => {
  it('wraps single-dhikr counts into rounds', () => {
    const window = setup();
    const { computeView, PRESETS } = window.Zikirmatik._internal;
    const preset = PRESETS.find((item) => item.id === 'ya-latif');

    expect(computeView(preset, { count: 0, step: 0 }).display).toBe(0);
    const atTarget = computeView(preset, { count: 129, step: 0 });
    expect(atTarget.display).toBe(129);
    expect(atTarget.stepDone).toBe(true);
    expect(atTarget.rounds).toBe(1);

    const nextRound = computeView(preset, { count: 130, step: 0 });
    expect(nextRound.display).toBe(1);
    expect(nextRound.rounds).toBe(1);
    expect(nextRound.stepDone).toBe(false);
  });

  it('treats a target of 0 as an unlimited counter', () => {
    const window = setup();
    const { computeView, PRESETS } = window.Zikirmatik._internal;
    const free = PRESETS.find((item) => item.id === 'serbest');
    const view = computeView(free, { count: 5000, step: 0 });
    expect(view.display).toBe(5000);
    expect(view.progress).toBe(0);
    expect(view.stepDone).toBe(false);
  });
});

describe('Zikirmatik interactions', () => {
  it('walks through the 33/33/33 post-prayer sequence', () => {
    const window = setup();
    const ui = render(window);

    tap(ui.pad, 33);
    expect(ui.count()).toBe('33');
    expect(ui.label()).toContain('Sübhânallah');

    // The next tap is the first Elhamdülillah.
    tap(ui.pad);
    expect(ui.count()).toBe('1');
    expect(ui.label()).toContain('Elhamdülillah');

    tap(ui.pad, 65);
    expect(ui.label()).toContain('Allâhu Ekber');
    expect(ui.content.querySelector('.zm-finished').hidden).toBe(false);

    // Extra taps after completion are ignored.
    tap(ui.pad, 5);
    expect(ui.count()).toBe('33');

    const stored = ui.stored();
    expect(stored.sessions['namaz-tesbihi']).toMatchObject({ step: 2, count: 33, completions: 1 });
    expect(stored.lifetime).toBe(99);
  });

  it('undo steps back across a sequence boundary and keeps stats honest', () => {
    const window = setup();
    const ui = render(window);

    tap(ui.pad, 34);
    expect(ui.label()).toContain('Elhamdülillah');
    tap(ui.undo);
    expect(ui.count()).toBe('33');
    expect(ui.label()).toContain('Sübhânallah');
    expect(ui.stored().lifetime).toBe(33);
  });

  it('asks for a second tap before resetting', () => {
    const window = setup();
    const ui = render(window);

    tap(ui.pad, 10);
    tap(ui.reset);
    expect(ui.count()).toBe('10');
    expect(ui.reset.classList.contains('is-confirming')).toBe(true);
    tap(ui.reset);
    expect(ui.count()).toBe('0');
  });

  it('restores the saved session after a reload', () => {
    const window = setup({
      version: 1,
      activeId: 'istigfar',
      sessions: { istigfar: { count: 42, step: 0, completions: 0 } },
      custom: [],
      settings: { haptic: true, sound: false, keepAwake: false },
      history: {},
      lifetime: 42,
    });
    const ui = render(window);
    expect(ui.count()).toBe('42');
    expect(ui.label()).toContain('Estağfirullah');
  });

  it('adds and selects a personal dhikr', () => {
    const window = setup();
    const ui = render(window);
    const form = ui.content.querySelector('.zm-add__form');
    form.querySelector('[name="zm-name"]').value = 'Yâ Hafîz';
    form.querySelector('[name="zm-target"]').value = '7';
    form.dispatchEvent(new window.Event('submit', { cancelable: true }));

    expect(ui.label()).toBe('Yâ Hafîz');
    tap(ui.pad, 7);
    expect(ui.content.querySelector('.zm-pad').classList.contains('is-complete')).toBe(true);
    expect(ui.stored().custom).toHaveLength(1);
  });

  it('ignores broken stored data', () => {
    dom = new JSDOM('<!doctype html><html lang="tr"><body><main id="content"></main></body></html>', {
      url: 'http://localhost/',
      runScripts: 'outside-only',
    });
    dom.window.localStorage.setItem('tesbihat:zikirmatik', '{not json');
    dom.window.matchMedia = () => ({ matches: false });
    dom.window.eval(SCRIPT);
    const data = dom.window.Zikirmatik._internal.loadData();
    expect(data.activeId).toBe('namaz-tesbihi');
    expect(data.lifetime).toBe(0);
  });
});

describe('Zikirmatik streak', () => {
  it('counts consecutive days ending today or yesterday', () => {
    const window = setup();
    const { computeStreak } = window.Zikirmatik._internal;
    const key = (offset) => {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };
    expect(computeStreak({ [key(0)]: 5, [key(1)]: 3, [key(2)]: 1 })).toBe(3);
    expect(computeStreak({ [key(1)]: 3, [key(2)]: 1 })).toBe(2);
    expect(computeStreak({ [key(0)]: 5, [key(2)]: 1 })).toBe(1);
    expect(computeStreak({})).toBe(0);
  });
});

describe('voice counting by rhythm', () => {
  // Yapay ses: her 20 ms'de bir seviye ve 16 bantlık bir kare.
  // Zikir: aynı hece dizisi tekrar eder. Sohbet: rastgele heceler.
  const SYLLABLES = Array.from({ length: 6 }, (_, k) => Array.from({ length: 16 }, (_, b) => Math.sin(k * 1.9 + b * 0.8) * 9));
  function dhikrFrames(times, frameCount = 45, rng = Math.random) {
    const out = [];
    for (let r = 0; r < times; r += 1) {
      for (let i = 0; i < frameCount; i += 1) {
        const syllable = SYLLABLES[[0, 3, 1, 4, 2][Math.floor((i / frameCount) * 5)]];
        out.push({ level: 0.08, features: syllable.map((v) => v + (rng() - 0.5) * 2) });
      }
    }
    return out;
  }
  function talkFrames(frameCount, rng) {
    const out = [];
    let syllable = SYLLABLES[0];
    for (let i = 0; i < frameCount; i += 1) {
      if (i % 8 === 0) {
        syllable = Array.from({ length: 16 }, () => (rng() - 0.5) * 18);
      }
      out.push({ level: 0.08, features: syllable.map((v) => v + (rng() - 0.5) * 2) });
    }
    return out;
  }
  function silenceFrames(frameCount) {
    return Array.from({ length: frameCount }, () => ({ level: 0.001, features: new Array(16).fill(0) }));
  }
  function seeded(seed) {
    let value = seed;
    return () => {
      value = (value * 16807) % 2147483647;
      return value / 2147483647;
    };
  }
  function run(counter, frames) {
    let counted = 0;
    frames.forEach((frame, i) => {
      counted += counter.process(frame.level, frame.features, i * 20);
    });
    return counted + counter.flush();
  }

  it('counts continuous recitation of the same dhikr', () => {
    const window = setup();
    const counter = window.Zikirmatik._internal.createRhythmCounter('medium');
    const rng = seeded(7);
    const counted = run(counter, [...silenceFrames(60), ...dhikrFrames(10, 45, rng), ...silenceFrames(60)]);
    expect(counted).toBeGreaterThanOrEqual(9);
    expect(counted).toBeLessThanOrEqual(10);
  });

  it('does not count talking without a repeating rhythm', () => {
    const window = setup();
    const counter = window.Zikirmatik._internal.createRhythmCounter('medium');
    const rng = seeded(11);
    expect(run(counter, [...silenceFrames(60), ...talkFrames(600, rng), ...silenceFrames(60)])).toBe(0);
  });

  it('counts dhikr before and after a conversation, but not the conversation', () => {
    const window = setup();
    const counter = window.Zikirmatik._internal.createRhythmCounter('medium');
    const rng = seeded(3);
    const frames = [
      ...silenceFrames(60), ...dhikrFrames(6, 45, rng), ...silenceFrames(60),
      ...talkFrames(500, rng), ...silenceFrames(60),
      ...dhikrFrames(5, 45, rng), ...silenceFrames(60),
    ];
    // Ses sayımı yaklaşık: 11 zikirde en fazla 1 sapma kabul.
    const counted = run(counter, frames);
    expect(counted).toBeGreaterThanOrEqual(10);
    expect(counted).toBeLessThanOrEqual(12);
  });

  it('finds the dhikr length rather than a multiple of it', () => {
    const window = setup();
    const { findStreamRepetition } = window.Zikirmatik._internal;
    const rng = seeded(5);
    const frames = dhikrFrames(5, 46, rng).map((f) => f.features);
    const steps = [];
    for (let i = 0; i + 1 < frames.length; i += 2) {
      steps.push(frames[i].map((v, k) => (v + frames[i + 1][k]) / 2));
    }
    const result = findStreamRepetition(steps.slice(0, 100));
    expect(result.lag).toBe(23);
    expect(result.strength).toBeGreaterThan(0.8);
  });

  it('keeps counting when the reciter slows down, speeds up and pauses', () => {
    const window = setup();
    const counter = window.Zikirmatik._internal.createRhythmCounter('medium');
    const rng = seeded(9);
    const frames = [...silenceFrames(60)];
    for (let k = 0; k < 33; k += 1) {
      const length = Math.round(45 * (1 + 0.3 * Math.sin(k / 3)));
      frames.push(...dhikrFrames(1, length, rng));
      if (k % 7 === 6) {
        frames.push(...silenceFrames(40));
      }
    }
    frames.push(...silenceFrames(80));
    // Yavaşlayıp hızlanırken ve duraklarken de sayım sürmeli (33'te en fazla 3 sapma).
    const counted = run(counter, frames);
    expect(counted).toBeGreaterThanOrEqual(30);
    expect(counted).toBeLessThanOrEqual(34);
  });
});
