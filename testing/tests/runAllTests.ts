import { spawnSync } from 'child_process';

const tests = [
  'testing/tests/testBuyPhase.ts',
  'testing/tests/testWeapons.ts',
  'testing/tests/testCombat.ts',
  'testing/tests/testMovement.ts',
  'testing/tests/testRoundTransition.ts',
  'testing/tests/testMultiClient.ts',
];

console.log('===============================================================');
console.log('🚀 PULSEFIRE - FULL AUTONOMOUS BROWSER TEST SUITE');
console.log('===============================================================\n');

let passed = 0;
for (const testFile of tests) {
  console.log(`\n▶ Running ${testFile}...`);
  const res = spawnSync('npx.cmd', ['tsx', testFile], {
    stdio: 'inherit',
    shell: true,
  });

  if (res.status !== 0) {
    console.error(`\n❌ Suite failed at ${testFile} (exit code ${res.status})`);
    process.exit(res.status || 1);
  }
  passed++;
}

console.log('\n===============================================================');
console.log(`🎉 ALL ${passed}/${tests.length} BROWSER GAMEPLAY SUITES PASSED 100%!`);
console.log('===============================================================');
