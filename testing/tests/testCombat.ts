import { PulsefireBrowserHarness, PlayerSession } from '../framework/PulsefireBrowserHarness';

async function aimAt(
  harness: PulsefireBrowserHarness,
  shooter: PlayerSession,
  targetX: number,
  targetY: number,
  targetZ: number
) {
  const state = await harness.getPlayerState(shooter);
  const myPos = state.player.position;
  const myEyeY = myPos.y + 1.5;
  const dx = targetX - myPos.x;
  const dy = targetY - myEyeY;
  const dz = targetZ - myPos.z;
  const horizDist = Math.sqrt(dx * dx + dz * dz);

  const desiredYaw = Math.atan2(-dx, -dz);
  const desiredPitch = Math.atan2(dy, horizDist);

  await shooter.page.evaluate(
    ({ desiredYaw, desiredPitch, currentYaw, currentPitch }) => {
      const store = (window as any).__PULSEFIRE_DEBUG__.getStore();
      const sens = store.mouseSensitivity || 0.002;
      let dYaw = desiredYaw - currentYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = desiredPitch - currentPitch;

      const movementX = -dYaw / sens;
      const movementY = -dPitch / sens;
      window.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY }));
    },
    {
      desiredYaw,
      desiredPitch,
      currentYaw: state.player.rotation.yaw,
      currentPitch: state.player.rotation.pitch,
    }
  );
  await new Promise((r) => setTimeout(r, 120));
}

async function moveToward(
  harness: PulsefireBrowserHarness,
  session: PlayerSession,
  targetX: number,
  targetZ: number,
  maxMs = 6000
) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const state = await harness.getPlayerState(session);
    const pos = state.player.position;
    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    if (Math.hypot(dx, dz) < 1.5) break;

    // Assume yaw ≈ 0 (facing -Z): W is -Z, S is +Z, A is -X, D is +X
    const yaw = state.player.rotation.yaw;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    // Forward vector is (-sin, -cos), Right vector is (cos, -sin)
    const fwdDot = dx * -sin + dz * -cos;
    const rightDot = dx * cos + dz * -sin;

    const keysToHold: string[] = ['ShiftLeft'];
    if (fwdDot > 0.7) keysToHold.push('KeyW');
    else if (fwdDot < -0.7) keysToHold.push('KeyS');
    if (rightDot > 0.7) keysToHold.push('KeyD');
    else if (rightDot < -0.7) keysToHold.push('KeyA');

    for (const k of keysToHold) await session.page.keyboard.down(k);
    await new Promise((r) => setTimeout(r, 180));
    for (const k of keysToHold) await session.page.keyboard.up(k);
  }
}

async function runCombatBrowserTest() {
  console.log('===============================================================');
  console.log('💥 PULSEFIRE - AUTONOMOUS BROWSER COMBAT & HIT DETECTION TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'combat';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch Player A & Player B and start Tactical Match
    // -------------------------------------------------------------
    console.log('[Step 1] Launching Player A and Player B...');
    const playerA = await harness.createPlayer('Alpha_Sniper');
    const playerB = await harness.createPlayer('Bravo_Target');

    await playerA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(playerA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await playerA.page.click('[data-testid="create-room-submit"]');
    await playerA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const roomCode = (await playerA.page.innerText('[data-testid="lobby-room-code"]')).trim();

    await playerB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(playerB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
    await playerB.page.fill('[data-testid="join-room-code-input"]', roomCode);
    await playerB.page.click('[data-testid="join-room-submit"]');
    await playerB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    await playerA.page.click('[data-testid="ready-button"]');
    await playerB.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
      15000,
      'Player A did not enter buy phase'
    );
    console.log(`✅ Match in Round 1 Buy Phase (Room ${roomCode}).`);

    // Player B buys Light Armor ($400) so we can verify armor absorption!
    await playerB.page.waitForSelector('[data-testid="buy-armor-light_armor"]', { timeout: 5000 });
    await playerB.page.click('[data-testid="buy-armor-light_armor"]');
    await harness.waitForPlayerState(playerB, (s) => s.player.armor === 25, 5000, 'Player B armor purchase failed');
    console.log('✅ Player B equipped Light Armor (25 armor).');

    // Close buy menus & wait for Combat Phase
    await playerA.page.keyboard.press('Escape');
    await playerB.page.keyboard.press('Escape');

    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'combat_phase',
      25000,
      'Combat phase did not start'
    );
    console.log('✅ Combat Phase started!');

    // -------------------------------------------------------------
    // Step 2: Position both players along clear x=-8 lane
    // -------------------------------------------------------------
    console.log('\n[Step 2] Moving both players into clear line-of-sight along x=-8 lane...');
    await Promise.all([
      moveToward(harness, playerA, -8, 10, 6500),
      moveToward(harness, playerB, -8, -8, 6500),
    ]);

    const posA = (await harness.getPlayerState(playerA)).player.position;
    const posB = (await harness.getPlayerState(playerB)).player.position;
    console.log(`   Player A pos: (${posA.x.toFixed(1)}, ${posA.y.toFixed(1)}, ${posA.z.toFixed(1)})`);
    console.log(`   Player B pos: (${posB.x.toFixed(1)}, ${posB.y.toFixed(1)}, ${posB.z.toFixed(1)})`);

    // -------------------------------------------------------------
    // Step 3: Lock pointer, aim at Player B chest, and fire!
    // -------------------------------------------------------------
    console.log('\n[Step 3] Locking pointer, aiming at Player B, and firing...');
    await playerA.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 200));

    await aimAt(harness, playerA, posB.x, posB.y + 1.1, posB.z);
    await harness.captureEvidence(playerA, SUITE, '01_aiming_at_enemy');

    // Fire 1 shot
    await playerA.page.mouse.down();
    await new Promise((r) => setTimeout(r, 80));
    await playerA.page.mouse.up();

    // Wait for Player B health or armor to drop
    const damagedB = await harness.waitForPlayerState(
      playerB,
      (s) => s.player.health < 100 || s.player.armor < 25,
      5000,
      'Player B did not take damage from shot'
    );
    console.log(`✅ Hit confirmed! Player B Health: ${damagedB.player.health}/100, Armor: ${damagedB.player.armor}/25`);
    await harness.captureEvidence(playerA, SUITE, '02_hit_confirmed');
    await harness.captureEvidence(playerB, SUITE, '03_victim_damaged');

    // -------------------------------------------------------------
    // Step 4: Eliminate Player B and verify Death & Spectator Mode
    // -------------------------------------------------------------
    console.log('\n[Step 4] Firing lethal follow-up shots to eliminate Player B...');
    for (let i = 0; i < 10; i++) {
      const stateB = await harness.getPlayerState(playerB);
      if (stateB.player.isDead) break;
      await aimAt(harness, playerA, stateB.player.position.x, stateB.player.position.y + 1.15, stateB.player.position.z);
      await playerA.page.mouse.down();
      await new Promise((r) => setTimeout(r, 70));
      await playerA.page.mouse.up();
      await new Promise((r) => setTimeout(r, 230));
    }

    const deadB = await harness.waitForPlayerState(
      playerB,
      (s) => s.player.isDead === true,
      6000,
      'Player B did not die after follow-up shots'
    );
    console.log('✅ Player B eliminated! Spectator / Eliminated state active.');
    await harness.captureEvidence(playerB, SUITE, '04_victim_eliminated');

    const killerA = await harness.getPlayerState(playerA);
    console.log(`   Player A credits after kill: $${killerA.player.credits}`);
    if (killerA.player.credits < 1100) {
      throw new Error(`Expected Player A credits >= $1100 (+300 kill reward), got $${killerA.player.credits}`);
    }
    console.log('✅ Kill reward ($300) verified on Player A!');
    await harness.captureEvidence(playerA, SUITE, '05_killer_after_elimination');

    console.log('\n===============================================================');
    console.log('🎉 AUTOMATED COMBAT & HIT DETECTION TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ COMBAT TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runCombatBrowserTest();
