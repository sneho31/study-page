/* Runs a built page's own code without a browser, for lint.js and read.js. */
const fs = require('fs'), vm = require('vm');

/* ---------- load the page's own code with a stand-in for the browser ---------- */
class Node_ {
  constructor(t) { this.tagName = t; this.kids = []; this.attrs = {}; this.style = { setProperty() {} }; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; this.dataset = {}; }
  append(...k) { this.kids.push(...k); } replaceChildren(...k) { this.kids = k; } setAttribute(k, v) { this.attrs[k] = v; } removeAttribute() {} addEventListener() {}
  set innerHTML(v) { this.kids = [String(v)]; } get innerHTML() { return this.kids.map(k => k instanceof Node_ ? k.innerHTML : String(k)).join(' '); }
  get textContent() { return this.innerHTML.replace(/<[^>]+>/g, ' '); } set textContent(v) { this.kids = [String(v)]; } get firstChild() { return this.kids[0] || null; } get childNodes() { return this.kids; }
  querySelectorAll() { return []; } querySelector() { return null; } replaceWith() {} remove() {} getContext() { return { measureText: t => ({ width: String(t).length * 7.4 }) }; }
}
module.exports = file => {
  const html = fs.readFileSync(file, 'utf8'), code = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>')).replace(/\nStudy\.start\(\);\s*$/, '\n');
  const doc = { createElement: t => new Node_(t), createElementNS: (n, t) => new Node_(t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: new Node_('body'), fonts: { ready: Promise.resolve() } };
  const box = { document: doc, Node: Node_, console, setTimeout, clearTimeout, requestAnimationFrame() {}, matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null, setItem() {} }, location: { hash: '' }, addEventListener() {}, innerWidth: 390, innerHeight: 760, ResizeObserver: class { observe() {} }, getComputedStyle: () => ({ getPropertyValue: () => '' }), performance };
  box.window = box; box.globalThis = box; vm.createContext(box);
  vm.runInContext(code + '\n;window.Study=Study;', box, { filename: 'page.js' });
  return { Study: box.Study, Node: Node_ };
};
