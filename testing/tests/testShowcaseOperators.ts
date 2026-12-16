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
  maxMs = 7000
) {
  const start = Date.now();
  await session.page.keyboard.down('ShiftLeft');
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

async function runOperatorShowcase() {
  console.log('===============================================================');
  console.log('🧍 PULSEFIRE - ALL 6 OPERATORS VISUAL SHOWCASE');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  try {
    await harness.init(true);

    const batches = [
      { label: 'batch1', ops: ['Vector', 'Mason', 'Cipher'] },
      { label: 'batch2', ops: ['Vitalis', 'Strider', 'Onyx Shade'] },
    ];

    for (const batch of batches) {
      console.log(`\n[${batch.label}] Spawning Observer + 3 Operators (${batch.ops.join(', ')})...`);
      const obs = await harness.createPlayer(`Obs_${batch.label}`);
      await obs.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(obs.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
      await obs.page.click('[data-testid="create-room-submit"]');
      await obs.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
      const code = (await obs.page.innerText('[data-testid="lobby-room-code"]')).trim();

      const targets: PlayerSession[] = [];
      for (const opName of batch.ops) {
        const t = await harness.createPlayer(`Op_${opName.replace(/\s+/g, '_')}`);
        await t.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
        await harness.clickUntilVisible(t.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
        await t.page.fill('[data-testid="join-room-code-input"]', code);
        await t.page.click('[data-testid="join-room-submit"]');
        await t.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
        await t.page.locator('button', { hasText: opName }).first().click();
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

      // Move Observer to (-8, -18) and line up 3 operators at (-11, -8), (-8, -8), (-5, -8)
      await Promise.all([
        moveToward(harness, obs, -8, -18, 8000),
        ...targets.map((t, idx) => moveToward(harness, t, -11 + idx * 3, -8, 8000)),
      ]);

      await obs.page.mouse.click(640, 360);
      await new Promise((r) => setTimeout(r, 150));
      await aimAt(harness, obs, -8, 1.3, -8);
      await new Promise((r) => setTimeout(r, 300));
      await harness.captureEvidence(obs, 'showcase', `04_operators_${batch.label}`);
      console.log(`   Captured operators ${batch.label}: ${batch.ops.join(', ')}`);

      await obs.context.close();
      for (const t of targets) await t.context.close();
    }

    console.log('\n🎉 ALL 6 OPERATORS CAPTURED!');
  } catch (err) {
    console.error('❌ OPERATOR SHOWCASE FAILED:', err);
    throw err;
  } finally {
    await harness.closeAll();
  }
}

runOperatorShowcase().catch(() => process.exit(1));
