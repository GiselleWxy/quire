'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {job, impose, prove, ProofError, MAX_TEXT} = require('./fold');
const {spawnSync} = require('node:child_process');
const run = job(8, 2, 'L');
const good = '8 1 2 7\n6 3 4 5\n';

test('physical specimens include padding, separate gatherings and both bindings', () => {
  assert.equal(impose(job(1, 1, 'L')), '- 1 - -\n');
  assert.equal(impose(job(2, 1, 'R')), '1 - - 2\n');
  assert.equal(impose(job(3, 1, 'L')), '- 1 2 3\n');
  assert.equal(impose(job(4, 1, 'R')), '1 4 3 2\n');
  assert.equal(impose(run), good);
  assert.equal(impose(job(8, 1, 'L')), '4 1 2 3\n8 5 6 7\n');
  assert.equal(impose(job(19, 3, 'L')), '12 1 2 11\n10 3 4 9\n8 5 6 7\n- 13 14 19\n18 15 16 17\n');
  assert.equal(impose(job(15, 3, 'R')), '1 8 7 2\n3 6 5 4\n9 - 15 10\n11 14 13 12\n');
});
test('every allowed page count and ceiling uses the minimum, balanced signatures', () => {
  for (let n = 1; n <= 8192; ++n) for (let lim = 1; lim <= 32; ++lim) {
    const {sizes, sheets} = job(n, lim, 'L');
    assert.ok(sheets * 4 >= n && (sheets - 1) * 4 < n);
    assert.ok(sizes[0] <= lim && sizes.at(-1) >= 1 && sizes[0] - sizes.at(-1) <= 1);
    assert.ok((sizes.length - 1) * lim < sheets);
    let sum = 0, prev = lim;
    for (const size of sizes) {
      assert.ok(Number.isInteger(size) && size <= prev);
      sum += size;
      prev = size;
    }
    assert.equal(sum, sheets);
  }
});
test('all small stacks and maximum stacks fold back, mirror and cover each face once', () => {
  for (const n of [...Array.from({length: 137}, (_, i) => i + 1), 8191, 8192]) {
    for (let lim = 1; lim <= 32; ++lim) {
      const left = job(n, lim, 'L'), right = job(n, lim, 'R');
      const l = prove(left, impose(left)), r = prove(right, impose(right));
      assert.equal(l.reading.length, left.sheets * 4);
      assert.deepEqual(l.errors, []);
      assert.deepEqual(r.errors, []);
      const seen = new Set();
      for (const [i, x] of l.reading.entries()) {
        assert.equal(x.actual, i >= n ? null : i + 1);
        seen.add(x.row * 4 + x.col);
        assert.equal(r.reading[i].actual, x.actual);
        assert.equal(r.reading[i].row, x.row);
        assert.equal((x.col - 1) ^ 1, r.reading[i].col - 1);
      }
      assert.equal(seen.size, l.reading.length);
    }
  }
});
test('all 40320 permutations of two sheets vs. hand-measured slot addresses', () => {
  const target = [8,1,2,7,6,3,4,5], data = [...target];
  let fits = 0, total = 0;
  function visit(pos) {
    if (pos === data.length) {
      ++total;
      const {errors} = prove(run, data.slice(0,4).join(' ') + '\n' + data.slice(4).join(' '));
      if (!errors.length) ++fits;
      assert.equal(errors.length, data.filter((x,k) => x !== target[k]).length);
      for (const e of errors) {
        const k = 4 * (e.row - 1) + e.col - 1;
        assert.equal(e.expected, target[k]);
        assert.equal(e.actual, data[k]);
      }
      return;
    }
    for (let j = pos; j < data.length; ++j) {
      [data[pos], data[j]] = [data[j], data[pos]];
      visit(pos + 1);
      [data[pos], data[j]] = [data[j], data[pos]];
    }
  }
  visit(0);
  assert.equal(total, 40320);
  assert.equal(fits, 1);
});
test('repeated pages and lost blanks are errors at the precise sheet', () => {
  const r = job(11, 2, 'L');
  assert.deepEqual(prove(r, good + '1 - 10 11').errors, [
    {row:3,col:2,sig:2,sheet:1,expected:9,actual:null},
    {row:3,col:1,sig:2,sheet:1,expected:null,actual:1}]);
});
function rejects(fn, code, row = 0, col = 0) {
  assert.throws(fn, e => e instanceof ProofError && e.code === code && e.row === row && e.col === col);
}
test('types, confusables, overflows and non-canonical decimals', () => {
  const invalid = [null, true, {}, {valueOf(){throw Error()}}, ['5'], -0, -1, 0, NaN, Infinity,
    1.1, 2n, undefined, Symbol(), '', '+1',' 3','3 ','4.0','1e2','08','0x4','7\n','９','٢',
    '5\0','1\u2028','1'.repeat(1000000)];
  for (const bad of invalid) {
    rejects(() => job(bad, 1, 'L'), 'pages');
    rejects(() => job(1, bad, 'L'), 'limit');
    rejects(() => job(1, 1, bad), 'binding');
  }
  rejects(() => job(8193, 1, 'L'), 'pages');
  rejects(() => job(8, '33', 'R'), 'limit');
  rejects(() => impose(null), 'pages');
  rejects(() => prove({...run,binding:'left'}, good), 'binding');
  assert.equal(impose({pages:'8',limit:'2',binding:'L',sizes:[999]}), good);
});
test('syntax, row count, control characters, max size and precision of diagnostics', () => {
  const check = s => prove(run, s);
  for (const s of [0,undefined,{},' '.repeat(MAX_TEXT+1)]) rejects(() => check(s), 'text');
  for (const s of ['', 'junk',good+'\n','\n'+good,good+good]) rejects(() => check(s), 'count');
  for (const s of ['8 1 2','8 1 2 7 4','8 1 2 7 ',' 8 1 2 7','8,1,2,7'])
    rejects(() => check(s+'\n6 3 4 5'), 'columns', 1);
  for (const s of ['0','-0','+1','0x5','5.0','５','9','3\r3','*','\ufeff3','e1','03','3\x00','3\u202e'])
    rejects(() => check('8 1 2 7\n6 '+s+' 4 5'), 'slot', 2, 2);
  for (const text of [good.trim(),good.replaceAll(' ',' \t ').replaceAll('\n','\r\n'),
                     good.replace('1',' '.repeat(MAX_TEXT-good.length)+'1')])
    assert.deepEqual(check(text).errors, []);
});
test('executable returns distinct status for clean, misfolded and malformed proofs', () => {
  function cli(args,input) {
    return spawnSync(process.execPath,[require.resolve('./quire.cjs'),...args.split(' ')],{encoding:'utf8',input});
  }
  const plan = cli('plan 8 2 L');
  assert.equal(plan.status,0);
  assert.equal(plan.stdout,good);
  assert.equal(cli('check 8 2 L', good).status,0);
  const flipped = cli('check 8 2 R', good);
  assert.equal(flipped.status,1);
  assert.equal(JSON.parse(flipped.stdout).errors.length,8);
  for (const [args,input] of [['plan 0 2 L'],['foo'],['check 8 2 L',''],['check 8 2 L','1'.repeat(65537)]])
    assert.equal(cli(args,input).status,2);
});
