'use strict';
// Same routines in the browser and in Node. No DOM, network or implicit coercion.
const Fold = (() => {
  const MAX_TEXT = 65536;
  class ProofError extends Error {
    constructor(code, row = 0, col = 0) {
      super([code, row && 'row ' + row, col && 'slot ' + col].filter(Boolean).join(' · '));
      this.name = 'ProofError';
      Object.assign(this, {code, row, col});
    }
  }
  function positive(value, max, code, row, col) {
    if (typeof value === 'string' && value.length <= 4 && /^[1-9][0-9]*$/.test(value)) {
      value = Number(value);
    }
    if (!Number.isSafeInteger(value) || value < 1 || value > max)
      throw new ProofError(code, row, col);
    return value;
  }

  function job(pages, limit, binding) {
    pages = positive(pages, 8192, 'pages');
    limit = positive(limit, 32, 'limit');
    if (binding !== 'L' && binding !== 'R') throw new ProofError('binding');
    const sheets = Math.ceil(pages / 4);
    const count = Math.ceil(sheets / limit);
    const short = Math.floor(sheets / count);
    const sizes = Array.from({length: count}, (_, i) => short + (i < sheets % count ? 1 : 0));
    return Object.freeze({pages, limit, binding, sheets, sizes: Object.freeze(sizes)});
  }

  function impose(run) {
    const {pages, sizes, binding} = job(run?.pages, run?.limit, run?.binding);
    const stack = [];
    for (const size of sizes) {
      let first = stack.length * 4 + 1;
      let last = first + 4 * size - 1;
      for (let i = 0; i < size; ++i) {
        const slots = binding === 'L' ? [last, first, first + 1, last - 1]
                                      : [first, last, last - 1, first + 1];
        stack.push(slots.map(n => n > pages ? '-' : String(n)).join(' '));
        first += 2;
        last -= 2;
      }
    }
    return stack.join('\n') + '\n';
  }

  function parse(text, run) {
    if (typeof text !== 'string' || text.length > MAX_TEXT) throw new ProofError('text');
    const raw = text.replace(/\r\n/g, '\n').split('\n');
    if (raw.at(-1) === '') raw.pop();
    if (raw.length !== run.sheets) throw new ProofError('count');
    return raw.map((line, i) => {
      const parts = line.split(/[ \t]+/);
      if (parts.length !== 4 || parts.some(s => !s)) throw new ProofError('columns', i + 1);
      return parts.map((s, k) => s === '-' ? null : positive(s, run.pages, 'slot', i + 1, k + 1));
    });
  }

  // Simulate folding an empty centre outward. Each enclosing sheet contributes
  // two pages before the inner booklet and two after it. Never call impose().
  function prove(run, text) {
    const spec = job(run?.pages, run?.limit, run?.binding);
    const rows = parse(text, spec);
    const reading = [];
    let offset = 0;
    for (const [sig, size] of spec.sizes.entries()) {
      const book = [];
      for (let i = size - 1; i >= 0; --i) {
        const row = offset + i + 1;
        const slots = rows[row - 1].map((actual, k) =>
          ({actual, row, col: k + 1, sig: sig + 1, sheet: i + 1}));
        const [fl, fr, bl, br] = slots;
        if (spec.binding === 'L') {
          book.unshift(fr, bl);
          book.push(br, fl);
        } else {
          book.unshift(fl, br);
          book.push(bl, fr);
        }
      }
      reading.push(...book);
      offset += size;
    }
    const errors = [];
    for (const [i, item] of reading.entries()) {
      item.expected = i < spec.pages ? i + 1 : null;
      if (item.expected !== item.actual) errors.push(item);
    }
    return {rows, reading, errors};
  }
  return Object.freeze({job, impose, prove, ProofError, MAX_TEXT});
})();
if (typeof module !== 'undefined') module.exports = Fold;
