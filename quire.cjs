'use strict';
const {job, impose, prove, MAX_TEXT} = require('./fold');
const usage = 'node quire.cjs (plan|check) PAGES MAX_SHEETS (L|R)\n' +
              'Use stdin for check. The proof sheet format is in SPEC.md.';
async function main(args) {
  if (args.length === 1 && args[0] === '--help') return console.log(usage);
  if (args.length !== 4 || !['plan', 'check'].includes(args[0])) throw Error(usage);
  const run = job(...args.slice(1));
  if (args[0] === 'plan') return process.stdout.write(impose(run));
  let text = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    if (text.length + chunk.length > MAX_TEXT) throw Error('text');
    text += chunk;
  }
  const result = prove(run, text);
  console.log(JSON.stringify({ok: !result.errors.length, signatures: run.sizes, errors: result.errors}));
  if (result.errors.length) process.exitCode = 1;
}
main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
