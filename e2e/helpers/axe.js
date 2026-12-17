import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export const VIEWPORTS = [
  { width: 360, height: 740, name: '360' },
  { width: 1280, height: 800, name: '1280' },
];

/** Tunggu transisi pindah halaman admin selesai agar axe tidak membaca warna setengah transparan. */
async function waitForPageTransition(page) {
  await page.waitForFunction(() => {
    if (document.querySelector('.admin-page-enter-active, .admin-page-leave-active')) return false;
    const root = document.querySelector('#admin-root');
    // Penanda menu yang meluncur dan animasi masuk sekali jalan (stagger login, .rise) ikut
    // ditunggu; animasi berulang tanpa akhir (skeleton) tidak, karena tidak pernah selesai.
    return (
      !root ||
      !root.getAnimations({ subtree: true }).some((a) => {
        if (a.playState !== 'running') return false;
        if (a instanceof CSSTransition) return true;
        return a instanceof CSSAnimation && a.effect?.getTiming().iterations !== Infinity;
      })
    );
  });
}

export async function expectNoContrastViolations(page) {
  await waitForPageTransition(page);
  const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  const summary = result.violations.flatMap((v) =>
    v.nodes.map((n) => `${n.target.join(' ')} — ${n.failureSummary ?? ''}`),
  );
  expect(summary, summary.join('\n')).toEqual([]);
}

/** WCAG 2.1 A/AA (AGENTS §5): semua aturan axe bertag tersebut, bukan hanya kontras. */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export async function expectNoAxeViolations(page) {
  await waitForPageTransition(page);
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = result.violations.flatMap((v) =>
    v.nodes.map((n) => `[${v.id}] ${n.target.join(' ')}: ${n.failureSummary ?? ''}`),
  );
  expect(summary, summary.join('\n')).toEqual([]);
}
