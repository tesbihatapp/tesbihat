import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/createTestApp.js';

describe('theme readability', () => {
  it('keeps accent text, buttons and header text at WCAG AA (4.5:1) in every theme', () => {
    const { window, cleanup } = createTestApp();
    const appRoot = window.document.querySelector('.app');
    const presets = window.__TEST_THEMES__;
    expect(presets.length).toBeGreaterThan(0);
    const failures = [];
    presets.forEach((preset) => {
      ['light', 'dark'].forEach((mode) => {
        window.applyTheme(appRoot, { themeId: preset.id, mode });
        const value = (name) => appRoot.style.getPropertyValue(`--${name}`).trim();
        const accent = value('accent-color');
        const checks = {
          'accent on card': [accent, value('surface-elevated')],
          'accent on page': [accent, value('surface-muted')],
          'button text': [value('accent-contrast'), accent],
        };
        (value('surface-hero').match(/#[0-9a-fA-F]{6}/g) || []).forEach((stop, index) => {
          checks[`header stop ${index}`] = ['#ffffff', stop];
        });
        Object.entries(checks).forEach(([label, [fg, bg]]) => {
          const ratio = window.contrastRatio(fg, bg);
          if (ratio < 4.5) {
            failures.push(`${preset.id}/${mode} ${label}: ${ratio.toFixed(2)}`);
          }
        });
      });
    });
    expect(failures).toEqual([]);
    cleanup();
  });

  it('leaves already readable colours untouched', () => {
    const { window, cleanup } = createTestApp();
    const appRoot = window.document.querySelector('.app');
    window.applyTheme(appRoot, { themeId: 'evergreen', mode: 'light' });
    expect(appRoot.style.getPropertyValue('--accent-color').trim()).toBe('#556b2f');
    cleanup();
  });
});
