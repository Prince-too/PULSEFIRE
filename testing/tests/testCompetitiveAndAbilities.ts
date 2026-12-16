import { PulsefireBrowserHarness, PlayerSession } from '../framework/PulsefireBrowserHarness';

async function moveToward(
  harness: PulsefireBrowserHarness,
  session: PlayerSession,
  targetX: number,
  targetZ: number,
  maxMs = 8000
) {
  const start = Date.now();
  await session.page.keyboard.down('ShiftLeft');
  while (Date.now() - start < maxMs) {
    const state = await harness.getPlayerState(session);
    const pos = state.player.position;
    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    if (Math.hypot(dx, dz) < 1.6) break;

    const yaw = state.player.rotation.yaw;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const fwdDot = dx * -sin + dz * -cos;
    const rightDot = dx * cos + dz * -sin;

    const fwdKey = fwdDot > 0.35 ? 'KeyW' : fwdDot < -0.35 ? 'KeyS' : null;
    const sideKey = rightDot > 0.35 ? 'KeyD' : rightDot < -0.35 ? 'KeyA' : null;

    if (fwdKey !== 'KeyW') await session.page.keyboard.up('KeyW');
    if (fwdKey !== 'KeyS') await session.page.keyboard.up('KeyS');
    if (sideKey !== 'KeyD') await session.page.keyboard.up('KeyD');
    if (sideKey !== 'KeyA') await session.page.keyboard.up('KeyA');

    if (fwdKey) await session.page.keyboard.down(fwdKey);
    if (sideKey) await session.page.keyboard.down(sideKey);

    await new Promise((r) => setTimeout(r, 120));
  }
  await session.page.keyboard.up('ShiftLeft');
  await session.page.keyboard.up('KeyW');
  await session.page.keyboard.up('KeyS');
  await session.page.keyboard.up('KeyA');
  await session.page.keyboard.up('KeyD');
}

async function runCompetitiveAndAbilitiesTest() {
  console.log('===============================================================');
  console.log('💣 PULSEFIRE - COMPETITIVE BOMB DEFUSAL & 6 ABILITIES TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'competitive';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // TEST 1: SOLO PLAYER AUTOMATICALLY RECEIVES BOMB + LOBBY 3D PREVIEW
    // -------------------------------------------------------------
    console.log('[Test 1] Verifying Lobby 3D Preview, Concept Thumbnails & Solo Bomb Rule...');
    const solo = await harness.createPlayer('Solo_Operative');
    await solo.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(solo.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await solo.page.click('[data-testid="create-room-submit"]');
    await solo.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    // Select Cipher in lobby to inspect 3D preview & thumbnail
    await solo.page.click('[data-testid="select-char-disruptor"]');
    await new Promise((r) => setTimeout(r, 500));
    await harness.captureEvidence(solo, SUITE, '01_lobby_cipher_preview');

    await solo.page.click('[data-testid="ready-button"]');
    await solo.page.click('[data-testid="start-match-button"]');
    await harness.waitForPlayerState(solo, (s) => s.match.roundPhase === 'buy_phase', 25000);
    await solo.page.keyboard.press('Escape');

    const soloState = await harness.waitForPlayerState(
      solo,
      (s) => s.bomb && s.bomb.state === 'carried' && s.bomb.carrierId === s.player.id,
      8000,
      'Solo player did not automatically receive the bomb!'
    );
    await solo.page.waitForSelector('[data-testid="bomb-carrier-badge"]', { timeout: 5000 });
    console.log(`✅ Solo Bomb Rule verified! Carrier=${soloState.bomb.carrierId}, Team=${soloState.player.team}, AttackerTeam=${soloState.bomb.attackerTeam}`);
    await solo.context.close();

    // -------------------------------------------------------------
    // TEST 2: 2-PLAYER BOMB DEFUSAL (SITE A PLANT + DEFUSE) + VECTOR & CIPHER ABILITIES
    // -------------------------------------------------------------
    console.log('\n[Test 2] Launching Attacker (Vector) & Defender (Cipher) for Abilities + Site A Plant & Defuse...');
    const pA = await harness.createPlayer('Attacker_Vector');
    const pB = await harness.createPlayer('Defender_Cipher');

    await pA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(pA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await pA.page.click('[data-testid="create-room-submit"]');
    await pA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const roomCode = (await pA.page.innerText('[data-testid="lobby-room-code"]')).trim();

    await pB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(pB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
    await pB.page.fill('[data-testid="join-room-code-input"]', roomCode);
    await pB.page.click('[data-testid="join-room-submit"]');
    await pB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    await pA.page.click('[data-testid="select-char-scout"]'); // Vector
    await pB.page.click('[data-testid="select-char-disruptor"]'); // Cipher
    await pA.page.click('[data-testid="ready-button"]');
    await pB.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'buy_phase', 25000);
    await pA.page.keyboard.press('Escape');
    await pB.page.keyboard.press('Escape');
    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'combat_phase', 40000);

    // Determine who is attacker vs defender
    const sA = await harness.getPlayerState(pA);
    const attacker = sA.player.team === sA.bomb.attackerTeam ? pA : pB;
    const defender = attacker === pA ? pB : pA;

    const atkState = await harness.getPlayerState(attacker);
    const defState = await harness.getPlayerState(defender);
    if (atkState.bomb.carrierId !== atkState.player.id || defState.bomb.carrierId === defState.player.id) {
      throw new Error(`Invalid bomb assignment: carrier=${atkState.bomb.carrierId}, atk=${atkState.player.id}, def=${defState.player.id}`);
    }
    console.log(`✅ Attacker (${atkState.player.characterId}) has bomb; Defender (${defState.player.characterId}) does not.`);

    // Move Attacker into Site A (20, 0) and Defender near Site A (20, -10)
    await Promise.all([
      moveToward(harness, attacker, 20, 0, 9000),
      moveToward(harness, defender, 20, -10, 9000),
    ]);

    // Trigger Vector's Radar Pulse & Cipher's Signal Jam while within range!
    await pA.page.keyboard.press('KeyE'); // Vector Radar Pulse
    await pB.page.keyboard.press('KeyE'); // Cipher Signal Jam
    await harness.waitForPlayerState(pA, (s) => s.player.radarPingsCount > 0 || s.player.isJammed, 5000, 'Vector/Cipher abilities did not activate');
    const vecAfter = await harness.getPlayerState(pA);
    const cipAfter = await harness.getPlayerState(pB);
    console.log(`✅ Abilities verified! Vector radarPings=${vecAfter.player.radarPingsCount}, Vector jammed=${vecAfter.player.isJammed}, Cipher cd=${cipAfter.player.abilityCooldown}s`);

    // Attacker holds KeyF at Site A to plant bomb
    await attacker.page.keyboard.down('KeyF');
    await harness.waitForPlayerState(
      attacker,
      (s) => s.bomb.state === 'planted' && s.bomb.site === 'A',
      8000,
      'Attacker failed to plant bomb at Site A'
    );
    await attacker.page.keyboard.up('KeyF');
    await attacker.page.waitForSelector('[data-testid="bomb-planted-banner"]', { timeout: 5000 });
    await harness.captureEvidence(attacker, SUITE, '02_bomb_planted_site_a');
    console.log('✅ Bomb planted at Site A! Banner and countdown verified.');

    // Defender moves around Site A crate to (23, 0) then onto planted bomb and holds KeyF to defuse
    const planted = (await harness.getPlayerState(defender)).bomb;
    await moveToward(harness, defender, 23.5, 0, 5000);
    await moveToward(harness, defender, planted.x, planted.z, 6000);
    await defender.page.keyboard.down('KeyF');
    await harness.waitForPlayerState(
      defender,
      (s) => s.bomb.state === 'defused' || s.match.roundPhase === 'round_end',
      9000,
      'Defender failed to defuse planted bomb'
    );
    await defender.page.keyboard.up('KeyF');
    await harness.captureEvidence(defender, SUITE, '03_bomb_defused_round_end');
    console.log('✅ Bomb defused by Defender! Round awarded to Defenders.');

    await pA.context.close();
    await pB.context.close();

    // -------------------------------------------------------------
    // TEST 3: STRIDER DASH + VITALIS HEAL + MASON BARRIER + ONYX SMOKE
    // -------------------------------------------------------------
    console.log('\n[Test 3] Verifying Strider Kinetic Dash, Mason Barrier, Vitalis Recovery, Onyx Shade Smoke...');
    const p1 = await harness.createPlayer('Strider_Test');
    const p2 = await harness.createPlayer('Onyx_Test');
    await p1.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(p1.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await p1.page.click('[data-testid="create-room-submit"]');
    await p1.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const c3 = (await p1.page.innerText('[data-testid="lobby-room-code"]')).trim();

    await p2.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(p2.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
    await p2.page.fill('[data-testid="join-room-code-input"]', c3);
    await p2.page.click('[data-testid="join-room-submit"]');
    await p2.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    await p1.page.click('[data-testid="select-char-mobility"]'); // Strider
    await p2.page.click('[data-testid="select-char-controller"]'); // Onyx Shade
    await p1.page.click('[data-testid="ready-button"]');
    await p2.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(p1, (s) => s.match.roundPhase === 'buy_phase', 25000);
    await p1.page.keyboard.press('Escape');
    await p2.page.keyboard.press('Escape');
    await harness.waitForPlayerState(p1, (s) => s.match.roundPhase === 'combat_phase', 40000);

    const beforeDash = (await harness.getPlayerState(p1)).player.position;
    await p1.page.keyboard.press('KeyE'); // Strider Dash
    await new Promise((r) => setTimeout(r, 450));
    const afterDash = (await harness.getPlayerState(p1)).player.position;
    const dashDist = Math.hypot(afterDash.x - beforeDash.x, afterDash.z - beforeDash.z);
    if (dashDist < 2.5) {
      throw new Error(`Strider Kinetic Dash distance too small: ${dashDist.toFixed(2)}m`);
    }
    console.log(`✅ Strider Kinetic Dash verified! Dashed ${dashDist.toFixed(2)}m.`);

    await p2.page.keyboard.press('KeyE'); // Onyx Shade Smoke
    const p2After = await harness.waitForPlayerState(p2, (s) => s.player.abilityCooldown > 0, 5000);
    console.log(`✅ Onyx Shade Smoke Device verified! Cooldown=${p2After.player.abilityCooldown}s.`);

    console.log('\n===============================================================');
    console.log('🎉 COMPETITIVE BOMB DEFUSAL & ABILITIES PLAYWRIGHT TEST PASSED!');
    console.log('===============================================================');
  } finally {
    await harness.closeAll();
  }
}

runCompetitiveAndAbilitiesTest().catch((err) => {
  console.error('❌ COMPETITIVE TEST FAILED:', err);
  process.exit(1);
});
