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
  maxMs = 6500
) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const state = await harness.getPlayerState(session);
    const pos = state.player.position;
    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    if (Math.hypot(dx, dz) < 1.5) break;

    const yaw = state.player.rotation.yaw;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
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

async function runRoundTransitionBrowserTest() {
  console.log('===============================================================');
  console.log('🔄 PULSEFIRE - AUTONOMOUS BROWSER ROUND TRANSITION & ECONOMY TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'round-transition';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch Player A & Player B and start Tactical Match
    // -------------------------------------------------------------
    console.log('[Step 1] Launching Player A and Player B...');
    const playerA = await harness.createPlayer('Alpha_Champ');
    const playerB = await harness.createPlayer('Bravo_Challenger');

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
    console.log(`✅ Round 1 Buy Phase started (Room ${roomCode}).`);

    // Player B buys Light Armor ($400) so we can verify armor loss upon death in Round 2
    await playerB.page.waitForSelector('[data-testid="buy-armor-light_armor"]', { timeout: 5000 });
    await playerB.page.click('[data-testid="buy-armor-light_armor"]');
    await harness.waitForPlayerState(playerB, (s) => s.player.armor === 25, 5000, 'Player B armor purchase failed');

    await playerA.page.keyboard.press('Escape');
    await playerB.page.keyboard.press('Escape');

    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'combat_phase',
      25000,
      'Round 1 combat phase did not start'
    );
    console.log('✅ Round 1 Combat Phase active!');

    // -------------------------------------------------------------
    // Step 2: Eliminate Player B to conclude Round 1
    // -------------------------------------------------------------
    console.log('\n[Step 2] Moving to x=-8 lane and eliminating Player B to end Round 1...');
    await Promise.all([
      moveToward(harness, playerA, -8, 10, 6500),
      moveToward(harness, playerB, -8, -8, 6500),
    ]);

    await playerA.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 200));

    for (let i = 0; i < 12; i++) {
      const stateB = await harness.getPlayerState(playerB);
      if (stateB.player.isDead) break;
      await aimAt(harness, playerA, stateB.player.position.x, stateB.player.position.y + 1.15, stateB.player.position.z);
      await playerA.page.mouse.down();
      await new Promise((r) => setTimeout(r, 70));
      await playerA.page.mouse.up();
      await new Promise((r) => setTimeout(r, 230));
    }

    const roundEndStateA = await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'round_end',
      6000,
      'Round did not transition to round_end after elimination'
    );
    const totalRoundsWon = roundEndStateA.match.alphaRoundsWon + roundEndStateA.match.bravoRoundsWon;
    if (totalRoundsWon !== 1) {
      throw new Error(`Expected totalRoundsWon=1, got ${totalRoundsWon}`);
    }
    console.log(`✅ Round 1 ended! Score: Alpha ${roundEndStateA.match.alphaRoundsWon} - Bravo ${roundEndStateA.match.bravoRoundsWon}`);
    await harness.captureEvidence(playerA, SUITE, '01_round1_ended');

    // -------------------------------------------------------------
    // Step 3: Wait for Round 2 Buy Phase & verify Economy & Gear Reset
    // -------------------------------------------------------------
    console.log('\n[Step 3] Waiting for Round 2 Buy Phase...');
    const r2StateA = await harness.waitForPlayerState(
      playerA,
      (s) => s.match.currentRound === 2 && s.match.roundPhase === 'buy_phase',
      12000,
      'Round 2 Buy Phase did not start'
    );
    const r2StateB = await harness.getPlayerState(playerB);

    console.log(`   Player A (Winner) R2: Credits=$${r2StateA.player.credits}, isDead=${r2StateA.player.isDead}`);
    console.log(`   Player B (Loser)  R2: Credits=$${r2StateB.player.credits}, Armor=${r2StateB.player.armor}, isDead=${r2StateB.player.isDead}`);

    if (r2StateA.player.credits !== 4350) {
      throw new Error(`Expected Winner credits=$4350, got $${r2StateA.player.credits}`);
    }
    if (r2StateB.player.credits !== 2300) {
      throw new Error(`Expected Loser credits=$2300, got $${r2StateB.player.credits}`);
    }
    if (r2StateB.player.armor !== 0 || r2StateB.player.isDead !== false) {
      throw new Error(`Expected Loser respawned with 0 armor, got armor=${r2StateB.player.armor}, isDead=${r2StateB.player.isDead}`);
    }
    console.log('✅ Round 2 Economy & Respawn Reset verified!');

    // -------------------------------------------------------------
    // Step 4: Buy Pulse Rifle ($2100) and Test Primary/Secondary Switching
    // -------------------------------------------------------------
    console.log('\n[Step 4] Purchasing Pulse Carbine ($2100) and testing Digit1/Digit2/KeyQ switching...');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'visible', timeout: 5000 });
    await playerA.page.click('[data-testid="buy-weapon-pulse_rifle"]');

    const boughtRifle = await harness.waitForPlayerState(
      playerA,
      (s) => s.player.primaryWeapon === 'pulse_rifle' && s.player.currentWeapon === 'pulse_rifle',
      5000,
      'Pulse Rifle purchase failed in Round 2'
    );
    console.log(`✅ Pulse Rifle equipped! Credits remaining: $${boughtRifle.player.credits}`);
    await harness.captureEvidence(playerA, SUITE, '02_round2_rifle_purchased');

    // Close buy menu and test Digit2 -> sidearm, Digit1 -> pulse_rifle, KeyQ -> toggle
    await playerA.page.keyboard.press('Escape');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'hidden', timeout: 5000 });

    await playerA.page.keyboard.press('Digit2');
    await harness.waitForPlayerState(playerA, (s) => s.weapon.id === 'sidearm', 3000, 'Digit2 did not switch to sidearm');
    console.log('✅ [Digit2] switched to sidearm!');

    await playerA.page.keyboard.press('Digit1');
    await harness.waitForPlayerState(playerA, (s) => s.weapon.id === 'pulse_rifle', 3000, 'Digit1 did not switch to pulse_rifle');
    console.log('✅ [Digit1] switched to pulse_rifle!');

    await playerA.page.keyboard.press('KeyQ');
    await harness.waitForPlayerState(playerA, (s) => s.weapon.id === 'sidearm', 3000, 'KeyQ did not toggle to sidearm');
    await playerA.page.keyboard.press('KeyQ');
    await harness.waitForPlayerState(playerA, (s) => s.weapon.id === 'pulse_rifle', 3000, 'KeyQ did not toggle back to pulse_rifle');
    console.log('✅ [KeyQ] quick-switch toggled between primary & secondary!');
    await harness.captureEvidence(playerA, SUITE, '03_round2_weapon_switched');

    console.log('\n===============================================================');
    console.log('🎉 AUTOMATED ROUND TRANSITION & ECONOMY TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ ROUND TRANSITION TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runRoundTransitionBrowserTest();
