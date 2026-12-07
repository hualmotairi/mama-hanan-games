// Blocks `git commit` when the rule tests fail.
const { spawnSync } = require('child_process');
let s = ''; process.stdin.on('data', d => s += d).on('end', () => {
  let cmd = ''; try { cmd = JSON.parse(s).tool_input.command || ''; } catch {}
  if (!/\bgit\s+commit\b/.test(cmd)) return;
  const r = spawnSync('node', ['tests/logic.test.js'], { encoding: 'utf8' });
  if (r.status !== 0) { console.error('Tests failed, commit blocked:\n' + r.stdout.slice(-800) + r.stderr.slice(-800)); process.exit(2); }
});
