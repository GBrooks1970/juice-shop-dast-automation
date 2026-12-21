// Enforces the project's single most important non-technical requirement (design note §1/§8):
// every published HTML page (both index.html and zap-report.html) MUST carry the framing that the
// target is intentionally vulnerable, not a real product, with both pinned versions shown.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { framingBanner, renderIndex, wrapZapHtmlReport } from '../scripts/build-pages.js';
import { PINS } from '../src/findings/expected-classes.js';
import { parseZapReportJson, type ZapReport } from '../src/findings/zap-report.js';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const passingReport: ZapReport = parseZapReportJson(
  readFileSync(join(fixtures, 'zap-baseline-run1.json'), 'utf8'),
);

function hasMandatoryTrainingFraming(html: string): boolean {
  return (
    /intentionally\s+vulnerable/i.test(html) &&
    /not\s+a\s+real\s+product/i.test(html) &&
    /no\s+third-party\s+system\s+was\s+scanned/i.test(html) &&
    /nothing\s+in\s+this\s+report\s+describes\s+the\s+security\s+of\s+any\s+real\s+system/i.test(
      html,
    ) &&
    html.includes(PINS.juiceShop.version) &&
    html.includes(PINS.zap.version)
  );
}

describe('framingBanner', () => {
  const banner = framingBanner(PINS);

  it('states the target is intentionally vulnerable and not a real product', () => {
    expect(banner).toMatch(/intentionally vulnerable/i);
    expect(banner).toMatch(/not a real product/i);
  });

  it('states no third-party/real system was scanned', () => {
    // Whitespace-tolerant: the banner sentence wraps across lines in the source template.
    expect(banner).toMatch(/no\s+third-party\s+system\s+was\s+scanned/i);
    expect(banner).toMatch(
      /nothing\s+in\s+this\s+report\s+describes\s+the\s+security\s+of\s+any\s+real\s+system/i,
    );
  });

  it('shows both pinned versions', () => {
    expect(banner).toContain(PINS.juiceShop.version);
    expect(banner).toContain(PINS.zap.version);
  });
});

describe('renderIndex', () => {
  const html = renderIndex(passingReport, PINS, '2026-08-06T00:00:00.000Z');

  it('embeds the mandatory framing banner', () => {
    expect(hasMandatoryTrainingFraming(html)).toBe(true);
  });

  it('states the honest scope split (scan vs BDD exploitation)', () => {
    expect(html).toMatch(/passive scan does not attack/i);
    expect(html).toMatch(/BDD confirmation scenarios/i);
  });

  it('renders a PASS verdict and lists the detected classes for the reference report', () => {
    expect(html).toContain('PASS');
    expect(html).toContain('Content Security Policy (CSP) Header Not Set');
  });

  it('links the full ZAP report and shows the pinned versions in the footer', () => {
    expect(html).toContain('zap-report.html');
    expect(html).toContain(PINS.juiceShop.version);
    expect(html).toContain(PINS.zap.version);
  });

  it('escapes quotes and HTML characters in rendered values', () => {
    const quotedReport: ZapReport = {
      site: [
        {
          alerts: [
            {
              pluginid: '10038',
              alert: `Alert "with" 'quotes' & <tag>`,
              riskdesc: 'Medium (High)',
            },
          ],
        },
      ],
    };
    const rendered = renderIndex(quotedReport, PINS, '2026-12-20T00:00:00.000Z');
    expect(rendered).toContain('&quot;with&quot; &#39;quotes&#39; &amp; &lt;tag&gt;');
  });
});

describe('wrapZapHtmlReport (direct zap-report.html framing)', () => {
  const rawZapHtml = `<!DOCTYPE html>
<html lang="en">
<head><title>ZAP Scanning Report</title></head>
<body>
  <h1>ZAP Scanning Report</h1>
  <h2>Site: http://juice-shop-dast-target:3000</h2>
</body>
</html>`;

  it('negative control: raw un-wrapped ZAP HTML fails the mandatory framing check', () => {
    expect(hasMandatoryTrainingFraming(rawZapHtml)).toBe(false);
  });

  it('injects the mandatory framing banner, scoped style, and return link right after <body>', () => {
    const wrapped = wrapZapHtmlReport(rawZapHtml, PINS);
    expect(hasMandatoryTrainingFraming(wrapped)).toBe(true);
    expect(wrapped).toContain('class="framing dast-framing"');
    expect(wrapped).toContain('href="./"');
    expect(wrapped).toContain('<h1>ZAP Scanning Report</h1>');
    expect(wrapped.indexOf('<body>')).toBeLessThan(wrapped.indexOf('class="framing dast-framing"'));
    expect(wrapped.indexOf('class="framing dast-framing"')).toBeLessThan(
      wrapped.indexOf('<h1>ZAP Scanning Report</h1>'),
    );
  });

  it('rejects empty or whitespace-only ZAP HTML input', () => {
    expect(() => wrapZapHtmlReport('', PINS)).toThrow(/empty/i);
    expect(() => wrapZapHtmlReport('   \n\t  ', PINS)).toThrow(/empty/i);
  });
});
