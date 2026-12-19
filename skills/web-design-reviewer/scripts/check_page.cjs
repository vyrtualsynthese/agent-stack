#!/usr/bin/env node
// Web design review harness. Run with the pw-node wrapper:
//   pw-node scripts/check_page.cjs --out /tmp/design-review URL [URL...]
// Writes screenshots and report.json; exits 1 when any issue has severity "error".

const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const opts = { out: '/tmp/design-review', widths: [1280, 390, 320], urls: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = argv[++i];
    else if (a === '--widths') opts.widths = argv[++i].split(',').map(Number).filter(Boolean);
    else if (a === '--help' || a === '-h') {
      console.log('Usage: pw-node check_page.cjs [--out DIR] [--widths 1280,390,320] URL...');
      process.exit(0);
    } else opts.urls.push(a);
  }
  if (!opts.urls.length) {
    console.error('No URL given. Usage: pw-node check_page.cjs [--out DIR] URL...');
    process.exit(2);
  }
  return opts;
}

const slug = (s) => s.replace(/^https?:\/\//, '').replace(/[^a-z0-9._-]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'page';

function auditInPage() {
  const issues = [];
  const warnings = [];
  const ignore = (el) => {
    if (!el || !el.isConnected) return true;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return true;
    const r = el.getBoundingClientRect();
    return r.width === 0 || r.height === 0;
  };
  const describe = (el) => {
    let d = el.tagName.toLowerCase();
    if (el.id) d += '#' + el.id;
    else if (el.className && typeof el.className === 'string') d += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
    return d;
  };
  const textOf = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const parseColor = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const luminance = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => {
    const la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const effectiveBackground = (el) => {
    let layers = [];
    let n = el;
    while (n && n.nodeType === 1) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return { unknown: true };
      const c = parseColor(s.backgroundColor);
      if (c && c.a > 0) layers.push(c);
      n = n.parentElement;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
    return bg;
  };

  // Document-level checks.
  const lang = document.documentElement.getAttribute('lang');
  if (!lang || !lang.trim()) issues.push({ rule: 'html-lang', message: 'html element has no lang attribute' });
  const h1s = [...document.querySelectorAll('h1')].filter((e) => !ignore(e));
  if (h1s.length !== 1) issues.push({ rule: 'single-h1', message: `expected one visible h1, found ${h1s.length}` });

  // Heading order.
  let previousHeading = 0;
  for (const h of document.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    if (ignore(h)) continue;
    const level = Number(h.tagName[1]);
    if (previousHeading && level > previousHeading + 1) {
      issues.push({ rule: 'heading-order', element: describe(h), message: `h${level} follows h${previousHeading}` });
    }
    previousHeading = level;
  }

  // Images need alt attributes; empty alt is fine for decoration.
  for (const img of document.querySelectorAll('img')) {
    if (ignore(img)) continue;
    if (!img.hasAttribute('alt')) issues.push({ rule: 'img-alt', element: describe(img), message: 'image has no alt attribute' });
  }

  // Duplicate ids.
  const idCounts = {};
  for (const el of document.querySelectorAll('[id]')) idCounts[el.id] = (idCounts[el.id] || 0) + 1;
  for (const [id, count] of Object.entries(idCounts)) {
    if (count > 1) issues.push({ rule: 'duplicate-id', element: `#${id}`, message: `id used ${count} times` });
  }

  // Links and buttons need an accessible name and a real destination.
  for (const el of document.querySelectorAll('a[href], button, [role="button"]')) {
    if (ignore(el)) continue;
    const name = (el.getAttribute('aria-label') || el.getAttribute('title') || textOf(el) || '').trim();
    const imgAlt = el.querySelector('img[alt]');
    if (!name && !(imgAlt && imgAlt.alt.trim())) {
      issues.push({ rule: 'accessible-name', element: describe(el), message: 'control has no accessible name' });
    }
    if (el.tagName === 'A') {
      const href = el.getAttribute('href');
      if (href === '' || href === '#') issues.push({ rule: 'link-destination', element: describe(el), message: `link href is "${href}"` });
    }
  }

  // Text blocks: contrast, size, measure.
  const textBlocks = [...document.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, dt, dd, blockquote, figcaption, td, th, label')];
  for (const el of textBlocks) {
    if (ignore(el)) continue;
    const text = textOf(el);
    if (!text) continue;
    const s = getComputedStyle(el);
    const fontSize = parseFloat(s.fontSize);
    const weight = Number(s.fontWeight) || 400;
    const fg = parseColor(s.color);
    if (fg) {
      const bg = effectiveBackground(el);
      if (bg.unknown) {
        warnings.push({ rule: 'contrast-manual', element: describe(el), message: 'text over a background image; check contrast by eye' });
      } else {
        const ratio = contrast(blend(fg, bg), bg);
        const large = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
        const need = large ? 3 : 4.5;
        if (ratio < need) {
          issues.push({ rule: 'contrast', element: describe(el), message: `${ratio.toFixed(2)}:1, below ${need}:1 ("${text.slice(0, 50)}")` });
        }
      }
    }
    if (fontSize < 14 && el.matches('p, li, dd, td, label')) {
      warnings.push({ rule: 'small-text', element: describe(el), message: `${fontSize}px body text` });
    }
    if (el.matches('p, li') && text.length > 60) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
      const lines = Math.max(1, tops.size);
      const chars = text.length / lines;
      if (chars > 90 || chars < 30) {
        warnings.push({ rule: 'measure', element: describe(el), message: `about ${Math.round(chars)} characters per line ("${text.slice(0, 40)}")` });
      }
    }
  }

  // Touch targets and small controls.
  for (const el of document.querySelectorAll('a[href], button, input, select, textarea, [role="button"]')) {
    if (ignore(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24) {
      warnings.push({ rule: 'touch-target', element: describe(el), message: `${Math.round(r.width)}x${Math.round(r.height)}px, under 24x24px` });
    }
  }

  return {
    issues,
    warnings,
    lang,
    h1: h1s.length,
    title: document.title,
    fonts: (() => {
      try { return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))]; }
      catch (e) { return []; }
    })(),
  };
}

(async () => {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.out, { recursive: true });
  let axe = null;
  try {
    axe = require('axe-core');
  } catch (e) {
    // optional enhancement; the report says so
  }
  const browser = await chromium.launch();
  const report = { generatedAt: new Date().toISOString(), axe: Boolean(axe), pages: [] };
  let failed = false;

  for (const url of opts.urls) {
    for (const width of opts.widths) {
      // axe is injected as an inline script, which a strict page CSP blocks; bypass CSP
      // only for the scan (when axe is loaded) so the page's own policy stays in force for visitors.
      const context = await browser.newContext({ viewport: { width, height: 900 }, bypassCSP: Boolean(axe) });
      const page = await context.newPage();
      const consoleErrors = [];
      const requestErrors = [];
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      page.on('requestfailed', (r) => requestErrors.push(`${r.url()} ${r.failure() ? r.failure().errorText : ''}`));
      page.on('response', (r) => { if (r.status() >= 400) requestErrors.push(`${r.status()} ${r.url()}`); });
      let entry;
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        const audit = await page.evaluate(auditInPage);
        const overflow = await page.evaluate(() => ({
          count: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          offenders: [...document.querySelectorAll('*')]
            .filter((el) => {
              const s = getComputedStyle(el);
              return s.overflowX === 'visible' && el.scrollWidth > document.documentElement.clientWidth + 1 && el.getBoundingClientRect().right > document.documentElement.clientWidth + 1;
            })
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).trim().split(/\s+/)[0] : ''}`),
        }));

        // Keyboard focus: tab through the first few controls and check a visible ring.
        await page.keyboard.press('Tab');
        const focus = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return { el: null, visible: false };
          const s = getComputedStyle(el);
          const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
          return { el: `${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 30)}"`, visible: ring };
        });

        const issues = [...audit.issues];
        const warnings = [...audit.warnings];
        if (overflow.count > 0) issues.push({ rule: 'overflow', message: `horizontal overflow ${overflow.count}px (${overflow.offenders.join(', ')})` });
        if (consoleErrors.length) issues.push({ rule: 'console', message: consoleErrors.join(' | ') });
        if (requestErrors.length) issues.push({ rule: 'request', message: requestErrors.join(' | ') });
        if (focus.el && !focus.visible) issues.push({ rule: 'focus-ring', element: focus.el, message: 'first tab stop has no visible outline or shadow' });

        if (axe) {
          await page.addScriptTag({ content: axe.source });
          const results = await page.evaluate(async () => await window.axe.run(document, { resultTypes: ['violations'] }));
          for (const v of results.violations) {
            if (!['serious', 'critical'].includes(v.impact)) continue;
            issues.push({
              rule: `axe:${v.id}`,
              message: `${v.impact}: ${v.help} (${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('; ')})`,
            });
          }
        }
        const file = path.join(opts.out, `${slug(url)}-${width}.png`);
        await page.screenshot({ path: file, fullPage: true });
        entry = { url, width, issues, warnings, fonts: audit.fonts, title: audit.title, screenshot: file };
      } catch (err) {
        entry = { url, width, issues: [{ rule: 'load', message: String(err && err.message ? err.message : err) }], warnings: [], screenshot: null };
      }
      if (entry.issues.length) failed = true;
      report.pages.push(entry);
      console.log(`\n${width}px ${url} — ${entry.issues.length} issue(s), ${entry.warnings.length} warning(s)`);
      for (const i of entry.issues) console.log(`  ERROR ${i.rule}: ${i.element ? i.element + ': ' : ''}${i.message}`);
      for (const w of entry.warnings) console.log(`  WARN  ${w.rule}: ${w.element ? w.element + ': ' : ''}${w.message}`);
      if (entry.screenshot) console.log(`  screenshot ${entry.screenshot}`);
      await context.close();
    }
  }
  if (!axe) console.log('\naxe-core not resolvable: accessibility scan skipped (name that gap in the reply).');
  fs.writeFileSync(path.join(opts.out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
