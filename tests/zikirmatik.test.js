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

describe('voice counting detector', () => {
  // 20 ms çerçevelerle yapay sinyal: [seviye, süre ms] parçaları.
  function run(detector, segments) {
    let time = 0;
    let counted = 0;
    segments.forEach(([level, duration]) => {
      for (let elapsed = 0; elapsed < duration; elapsed += 20) {
        counted += detector.process(level, time).length;
        time += 20;
      }
    });
    return counted;
  }

  it('counts each utterance separated by a short pause', () => {
    const window = setup();
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium');
    const quiet = [0.004, 600];
    const word = [0.12, 700];
    const pause = [0.004, 450];
    expect(run(detector, [quiet, word, pause, word, pause, word, pause])).toBe(3);
  });

  it('ignores clicks and very short noises', () => {
    const window = setup();
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium');
    expect(run(detector, [[0.004, 600], [0.2, 40], [0.004, 500], [0.15, 120], [0.004, 500]])).toBe(0);
  });

  it('adapts to steady background noise', () => {
    const window = setup();
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium');
    // Sabit fan sesi sayılmamalı, üstündeki konuşma sayılmalı.
    expect(run(detector, [[0.015, 3000], [0.15, 600], [0.015, 500]])).toBe(1);
  });
});

describe('voice counting without pauses', () => {
  // Hece aralıklarında ses düşer ama zikirler arasında nefes arası yok.
  function word(durationMs) {
    const parts = [];
    for (let elapsed = 0; elapsed < durationMs; elapsed += 160) {
      parts.push([0.14, 120], [0.03, 40]);
    }
    return parts;
  }
  function run(detector, segments) {
    let time = 0;
    let counted = 0;
    segments.forEach(([level, duration]) => {
      for (let elapsed = 0; elapsed < duration; elapsed += 20) {
        counted += detector.process(level, time).length;
        time += 20;
      }
    });
    return counted;
  }

  it('splits continuous recitation by the learned dhikr length', () => {
    const window = setup();
    const segments = [];
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium', {
      onSegment: (duration) => segments.push(duration),
    });
    const quiet = [0.004, 500];
    // Öğrenme: 3 zikir, aralarında nefes.
    const learn = [quiet, ...word(960), quiet, ...word(960), quiet, ...word(960), quiet];
    expect(run(detector, learn)).toBe(3);
    const sorted = segments.slice().sort((a, b) => a - b);
    detector.setUnit(sorted[1]);
    // Sonra 6 zikir art arda, hiç ara vermeden.
    const continuous = [];
    for (let i = 0; i < 6; i += 1) {
      continuous.push(...word(960));
    }
    expect(run(detector, [...continuous, quiet])).toBe(6);
  });

  it('counts live while reciting, before the pause', () => {
    const window = setup();
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium', { unitMs: 960 });
    const continuous = [[0.004, 500]];
    for (let i = 0; i < 4; i += 1) {
      continuous.push(...word(960));
    }
    // Sessizlik gelmeden en az 3 zikir sayılmış olmalı.
    expect(run(detector, continuous)).toBeGreaterThanOrEqual(3);
  });
});

describe('voice fingerprint', () => {
  // Basit sentetik parmak izi kareleri: zikir belli bir hece düzeninde, sohbet farklı.
  function frames(pattern, count, jitter = 0) {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const phase = pattern(i / count);
      out.push(Array.from({ length: 16 }, (_, b) => Math.sin(phase + b * 0.7) * 8 + (jitter ? Math.sin(i * 13.1 + b) * jitter : 0)));
    }
    return out;
  }
  const dhikr = (x) => x * 9;
  const chat = (x) => Math.sin(x * 23) * 4 + 2;

  it('accepts the same dhikr and rejects different speech', () => {
    const window = setup();
    const { makeFingerprint, fingerprintThreshold, matchesFingerprint } = window.Zikirmatik._internal;
    const templates = [frames(dhikr, 48, 0.6), frames(dhikr, 52, 0.8), frames(dhikr, 45, 0.7)].map(makeFingerprint);
    const model = { unit: 1000, threshold: fingerprintThreshold(templates), templates };
    expect(matchesFingerprint(model, makeFingerprint(frames(dhikr, 50, 1)))).toBe(true);
    expect(matchesFingerprint(model, makeFingerprint(frames(chat, 50, 1)))).toBe(false);
  });

  it('ignores a short word once the dhikr length is known', () => {
    const window = setup();
    const detector = window.Zikirmatik._internal.createUtteranceDetector('medium', { unitMs: 1000 });
    let counted = 0;
    let time = 0;
    [[0.004, 500], [0.14, 400], [0.004, 600]].forEach(([level, duration]) => {
      for (let e = 0; e < duration; e += 20) {
        counted += detector.process(level, time).length;
        time += 20;
      }
    });
    expect(counted).toBe(0);
  });
});

