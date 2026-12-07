import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export const VIEWPORTS = [
  { width: 360, height: 740, name: '360' },
  { width: 1280, height: 800, name: '1280' },
];

export async function expectNoContrastViolations(page) {
  const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  const summary = result.violations.flatMap((v) =>
    v.nodes.map((n) => `${n.target.join(' ')} — ${n.failureSummary ?? ''}`),
  );
  expect(summary, summary.join('\n')).toEqual([]);
}
