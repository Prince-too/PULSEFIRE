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

      window.dispatchEvent(new MouseEvent('mousemove', { movementX: -dYaw / sens, movementY: -dPitch / sens }));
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
  maxMs = 8000
) {
  const start = Date.now();
  await session.page.keyboard.down('ShiftLeft');
  while (Date.now() - start < maxMs) {
    const state = await harness.getPlayerState(session);
    const pos = state.player.position;
    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    if (Math.hypot(dx, dz) < 1.8) break;

    const yaw = state.player.rotation.yaw;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const fwdDot = dx * -sin + dz * -cos;
    const rightDot = dx * cos + dz * -sin;

    const fwdKey = fwdDot > 0.4 ? 'KeyW' : fwdDot < -0.4 ? 'KeyS' : null;
    const sideKey = rightDot > 0.4 ? 'KeyD' : rightDot < -0.4 ? 'KeyA' : null;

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

async function runShowcase() {
  console.log('===============================================================');
  console.log('📸 PULSEFIRE - WEAPONS, TRACER & 6 OPERATORS VISUAL SHOWCASE');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // PART 1: 6 WEAPON MODELS + VISIBLE TRACER BEAM
    // -------------------------------------------------------------
    console.log('[Part 1] Capturing all 6 weapon models + live tracer beam...');
    const pA = await harness.createPlayer('Weapon_A');
    const pB = await harness.createPlayer('Weapon_B');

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

    await pA.page.click('[data-testid="ready-button"]');
    await pB.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'buy_phase', 25000);
    await pA.page.keyboard.press('Escape');
    await pB.page.keyboard.press('Escape');
    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'combat_phase', 45000);

    // Move along open x=-8 lane (move to x=-8 first to clear central monolith)
    const sA0 = await harness.getPlayerState(pA);
    const sB0 = await harness.getPlayerState(pB);
    const aIsNeg = sA0.player.position.z < 0;
    await Promise.all([
      moveToward(harness, pA, -8, aIsNeg ? -18 : 10, 8000),
      moveToward(harness, pB, -8, aIsNeg ? 10 : -18, 8000),
    ]);
    const bPos1 = (await harness.getPlayerState(pB)).player.position;
    await pA.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 150));
    await aimAt(harness, pA, bPos1.x, bPos1.y + 1.4, bPos1.z);
    // Capture live tracer beam by firing 3 shots while taking quick frames
    await pA.page.mouse.down();
    await new Promise((r) => setTimeout(r, 90));
    await pA.page.screenshot({ path: 'testing/reports/showcase/01_live_tracer_frame1.png' });
    await pA.page.mouse.up();
    await new Promise((r) => setTimeout(r, 220));
    await pA.page.mouse.down();
    await new Promise((r) => setTimeout(r, 120));
    await pA.page.screenshot({ path: 'testing/reports/showcase/01_live_tracer_frame2.png' });
    await pA.page.mouse.up();

    // Eliminate pB to win Round 1 -> get $4350+
    for (let i = 0; i < 10; i++) {
      const sb = await harness.getPlayerState(pB);
      if (sb.player.isDead) break;
      await aimAt(harness, pA, sb.player.position.x, sb.player.position.y + 1.4, sb.player.position.z);
      await pA.page.mouse.down();
      await new Promise((r) => setTimeout(r, 80));
      await pA.page.mouse.up();
      await new Promise((r) => setTimeout(r, 240));
    }

    const buyAndCaptureWeapon = async (roundNum: number, weaponId: string, outName: string) => {
      await harness.waitForPlayerState(
        pA,
        (s) => s.match.currentRound === roundNum && s.match.roundPhase === 'buy_phase',
        25000
      );
      await pA.page.waitForSelector('[data-testid="buy-menu"]', { timeout: 10000 });
      await pA.page.click(`[data-testid="buy-weapon-${weaponId}"]`);
      await harness.waitForPlayerState(pA, (s) => s.player.primaryWeapon === weaponId, 6000);
      await pA.page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 250));
      await harness.captureEvidence(pA, 'showcase', outName);
      console.log(`   Captured ${weaponId}`);
    };

    const winCurrentRound = async (roundNum: number) => {
      await pB.page.keyboard.press('Escape');
      await harness.waitForPlayerState(
        pA,
        (s) => s.match.currentRound === roundNum && s.match.roundPhase === 'combat_phase',
        45000
      );
      const sA = await harness.getPlayerState(pA);
      const sB = await harness.getPlayerState(pB);
      const aNeg = sA.player.position.z < 0;
      await Promise.all([
        moveToward(harness, pA, -8, aNeg ? -18 : 10, 8000),
        moveToward(harness, pB, -8, aNeg ? 10 : -18, 8000),
      ]);
      await pA.page.mouse.click(640, 360);
      await new Promise((r) => setTimeout(r, 150));
      for (let i = 0; i < 14; i++) {
        const sb = await harness.getPlayerState(pB);
        if (sb.player.isDead) break;
        await aimAt(harness, pA, sb.player.position.x, sb.player.position.y + 1.4, sb.player.position.z);
        await pA.page.mouse.down();
        await new Promise((r) => setTimeout(r, 160));
        await pA.page.mouse.up();
        await new Promise((r) => setTimeout(r, 220));
      }
    };

    // Round 2: Buy Pulse Rifle ($2100) for fast elimination, leaving $2250 + $3000 win = $5250 in R3!
    await harness.waitForPlayerState(pA, (s) => s.match.currentRound === 2 && s.match.roundPhase === 'buy_phase', 25000);
    await pA.page.waitForSelector('[data-testid="buy-menu"]', { timeout: 10000 });
    await pA.page.click('[data-testid="buy-weapon-pulse_rifle"]');
    await harness.waitForPlayerState(pA, (s) => s.player.primaryWeapon === 'pulse_rifle', 6000);
    await pA.page.keyboard.press('Escape');
    await winCurrentRound(2);

    // Round 3: Precision Rifle ($4500)
    await buyAndCaptureWeapon(3, 'precision_rifle', '03_weapon_precision_rifle');

    await pA.context.close();
    await pB.context.close();

    // -------------------------------------------------------------
    // PART 2: ALL 6 OPERATORS VISIBLE TO ANOTHER PLAYER (2 batches of 4 clients)
    // -------------------------------------------------------------
    const batches = [
      { label: 'batch1', ops: ['scout', 'engineer', 'disruptor'] },
      { label: 'batch2', ops: ['medic', 'mobility', 'controller'] },
    ];

    for (const batch of batches) {
      console.log(`\n[Part 2 - ${batch.label}] Spawning Observer + 3 Operators (${batch.ops.join(', ')})...`);
      const obs = await harness.createPlayer(`Obs_${batch.label}`);
      await obs.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(obs.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
      await obs.page.click('[data-testid="create-room-submit"]');
      await obs.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
      const code = (await obs.page.innerText('[data-testid="lobby-room-code"]')).trim();

      const targets: PlayerSession[] = [];
      for (let i = 0; i < batch.ops.length; i++) {
        const op = batch.ops[i];
        const t = await harness.createPlayer(`Op_${op}`);
        await t.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
        await harness.clickUntilVisible(t.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
        await t.page.fill('[data-testid="join-room-code-input"]', code);
        await t.page.click('[data-testid="join-room-submit"]');
        await t.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
        await t.page.click(`[data-testid="select-char-${op}"]`);
        await new Promise((r) => setTimeout(r, 150));
        targets.push(t);
      }

      await obs.page.click('[data-testid="ready-button"]');
      for (const t of targets) {
        await t.page.click('[data-testid="ready-button"]');
      }

      await harness.waitForPlayerState(obs, (s) => s.match.roundPhase === 'buy_phase', 25000);
      await obs.page.keyboard.press('Escape');
      for (const t of targets) await t.page.keyboard.press('Escape');
      await harness.waitForPlayerState(obs, (s) => s.match.roundPhase === 'combat_phase', 45000);

      // Line up all 3 operators in front of observer along x = -11, -8, -5 at z = -6 (via x=-8 lane)
      await Promise.all([
        moveToward(harness, obs, -8, -16, 8000),
        ...targets.map((t, idx) => moveToward(harness, t, -11 + idx * 3, 2, 8000)),
      ]);

      await obs.page.mouse.click(640, 360);
      await new Promise((r) => setTimeout(r, 150));
      await aimAt(harness, obs, -8, 1.3, 2);
      await new Promise((r) => setTimeout(r, 200));
      await harness.captureEvidence(obs, 'showcase', `04_operators_${batch.label}`);
      console.log(`   Captured operators ${batch.label}`);

      await obs.context.close();
      for (const t of targets) await t.context.close();
    }

    console.log('\n===============================================================');
    console.log('🎉 VISUAL SHOWCASE CAPTURED SUCCESSFULLY!');
    console.log('===============================================================');
  } catch (err) {
    console.error('❌ SHOWCASE ERROR:', err);
    throw err;
  } finally {
    await harness.closeAll();
  }
}

runShowcase().catch((err) => {
  console.error('❌ SHOWCASE FAILED:', err);
  process.exit(1);
});
