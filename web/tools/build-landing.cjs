#!/usr/bin/env node
/*
 * Builds the static landing (web/landing/index.html + css/site.css) from the
 * Claude Design canvas page (web/design-canvas/project/Main.dc.html).
 *
 * The canvas page is a template: <sc-for>, <sc-if>, {{ value }} and onClick
 * bindings, with its data computed by a Component.renderVals() method. This
 * script runs renderVals() once, expands the template into plain HTML and marks
 * the dynamic parts so web/landing/js/site.js can drive them:
 *   - data-bind="key"      text that changes at runtime (countdown, counters…)
 *   - data-if="key"        blocks shown or hidden at runtime (menu, CFS, FAQ)
 *   - data-action="name"   clickable elements (+ data-index inside lists)
 *
 * Usage: node web/tools/build-landing.cjs
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'design-canvas', 'project', 'Main.dc.html');
const OUT_DIR = path.join(ROOT, 'landing');

// Canvas asset blobs -> files shipped with the landing.
const ASSETS = {
  '/_blob/48a016fb22d6c4e2572bd7d3173e2c09': 'assets/gdg-open-lima-horizontal.png',
  '/_blob/6e840783d8fb978999a1c1385714f628': 'assets/gdg-cloud-lima-horizontal.png',
};
// Top-level values that site.js updates while the page is open.
const DYNAMIC_TEXT = new Set(['days', 'clock', 'regs', 'countdownLabel', 'cfsLeft', 'addressLabel']);

const src = fs.readFileSync(SOURCE, 'utf8');
const helmet = src.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
const css = helmet.match(/<style>([\s\S]*?)<\/style>/)[1].trim();
const fontLinks = helmet.match(/<link\b[^>]*>/g).join('\n');
const markup = src.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1];
const script = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];

// ---- Run the component once to get its data ----
class DCLogic {
  constructor(props) { this.props = props; this.state = {}; }
  setState() {}
  forceUpdate() {}
}
const fakeWindow = { matchMedia: () => ({ matches: false }) };
const Component = new Function('DCLogic', 'window', 'navigator', script + '\nreturn Component;')(DCLogic, fakeWindow, {});
const component = new Component({});
component.t0 = Date.now() - 60000; // counters render their final value in the static HTML
const vals = component.renderVals();

// ---- Template expansion ----
const escText = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (v) => escText(v).replace(/"/g, '&quot;');

function lookup(expr, scope) {
  const parts = expr.trim().split('.');
  let value = Object.prototype.hasOwnProperty.call(scope.vars, parts[0]) ? scope.vars[parts[0]] : vals[parts[0]];
  for (const p of parts.slice(1)) value = value == null ? undefined : value[p];
  if (value === undefined) throw new Error('Unknown binding: ' + expr);
  return value;
}
// "f.open" inside the faqs loop -> "faqs.2.open"; "menuOpen" -> "menuOpen".
function qualify(expr, scope) {
  const parts = expr.trim().split('.');
  const loop = scope.loops[parts[0]];
  return loop ? [loop.list, loop.index].concat(parts.slice(1)).join('.') : expr.trim();
}

function interpolate(chunk, scope) {
  return chunk.split(/(<[^>]+>)/).map((token) => {
    if (token.startsWith('<')) {
      return token
        .replace(/\sonClick="\{\{\s*([^}]+?)\s*\}\}"/g, (_, expr) => {
          const loop = scope.loops[expr.split('.')[0]];
          return loop && expr.includes('.')
            ? ` data-action="${loop.list}" data-index="${loop.index}"`
            : ` data-action="${expr}"`;
        })
        .replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, expr) => escAttr(lookup(expr, scope)));
    }
    return token.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, expr) => {
      const value = escText(lookup(expr, scope));
      return DYNAMIC_TEXT.has(expr) ? `<span data-bind="${expr}">${value}</span>` : value;
    });
  }).join('');
}

function findClose(tpl, name, from) {
  const re = new RegExp(`<sc-${name}\\b[^>]*>|</sc-${name}>`, 'g');
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(tpl))) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return m;
  }
  throw new Error('Unclosed <sc-' + name + '>');
}

function expand(tpl, scope) {
  let out = '', pos = 0;
  const open = /<sc-(for|if)\b([^>]*)>/g;
  let m;
  while ((open.lastIndex = pos, m = open.exec(tpl))) {
    out += interpolate(tpl.slice(pos, m.index), scope);
    const close = findClose(tpl, m[1], open.lastIndex);
    const body = tpl.slice(open.lastIndex, close.index);
    const attr = (n) => (m[2].match(new RegExp(`${n}="([^"]*)"`)) || [])[1];
    if (m[1] === 'for') {
      const listExpr = attr('list').replace(/[{}]/g, '').trim();
      const as = attr('as');
      const listName = qualify(listExpr, scope);
      lookup(listExpr, scope).forEach((item, index) => {
        out += expand(body, {
          vars: Object.assign({}, scope.vars, { [as]: item }),
          loops: Object.assign({}, scope.loops, { [as]: { list: listName, index } }),
        });
      });
    } else {
      const expr = attr('value').replace(/[{}]/g, '').trim();
      const shown = Boolean(lookup(expr, scope));
      out += `<div data-if="${qualify(expr, scope)}"${shown ? '' : ' hidden'}>` + expand(body, scope) + '</div>';
    }
    pos = close.index + close[0].length;
  }
  return out + interpolate(tpl.slice(pos), scope);
}

let body = expand(markup, { vars: {}, loops: {} });
for (const [blob, file] of Object.entries(ASSETS)) body = body.split(blob).join(file);
body = body.replace(/\n\s*\n/g, '\n').trim();

// ---- Favicon from the navbar mark ----
const mark = body.match(/<svg aria-hidden="true" viewBox="-6 0 140 80"[^>]*>[\s\S]*?<\/svg>/)[0]
  .replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -30 140 140">');

const description = 'El DevFest de GDG Open Lima y GDG Cloud Lima: seis tracks (IA, Web, Cloud, Mobile, Cybersecurity y Tech Skills & No Code). Sábado 19 de diciembre de 2026 en la Casa de la Juventud y la Cultura, Callao. Registro gratuito.';
const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DevFest Open Lima 2026 · Sábado 19 de diciembre · Callao</title>
<meta name="description" content="${escAttr(description)}">
<meta name="theme-color" content="#F8F8F5">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_PE">
<meta property="og:title" content="DevFest Open Lima 2026">
<meta property="og:description" content="${escAttr(description)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
${fontLinks}
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/festive.css">
<script src="js/site.js" defer></script>
<script src="js/festive.js" defer></script>
</head>
<body>
<!-- Generated by web/tools/build-landing.cjs from web/design-canvas/project/Main.dc.html. Edit the canvas, then rebuild. -->
${body}
</body>
</html>
`;

const extraCss = `
/* ---- Landing-only additions (not in the canvas) ---- */
html{scroll-behavior:smooth}
@media (prefers-reduced-motion: reduce){html{scroll-behavior:auto}}
header[id],section[id]{scroll-margin-top:76px}
[data-if]{display:contents}
[data-if][hidden]{display:none}
.navlink[aria-current="true"]{color:#23853E;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:6px}
`;

fs.mkdirSync(path.join(OUT_DIR, 'css'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html);
fs.writeFileSync(path.join(OUT_DIR, 'css', 'site.css'), '/* Generated by web/tools/build-landing.cjs from the canvas styles. */\n' + css + '\n' + extraCss);
fs.writeFileSync(path.join(OUT_DIR, 'assets', 'favicon.svg'), mark + '\n');
console.log('Built', path.relative(process.cwd(), path.join(OUT_DIR, 'index.html')), `(${html.length} bytes)`);
