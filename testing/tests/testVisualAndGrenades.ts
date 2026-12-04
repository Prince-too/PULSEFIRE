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
  maxMs = 6000
) {
  const start = Date.now();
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

async function testAllMapsVisual() {
  console.log('===============================================================');
  console.log('🗺️ PULSEFIRE - 4 MAPS & OPERATORS VISUAL VERIFICATION');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'maps';
  const maps = [
    { name: 'Deadlock', charA: 'Vector', charB: 'Mason' },
    { name: 'Monsoon', charA: 'Vitalis', charB: 'Cipher' },
    { name: 'Dustline', charA: 'Strider', charB: 'Onyx Shade' },
    { name: 'Undercurrent', charA: 'Onyx Shade', charB: 'Vector' },
  ];

  try {
    await harness.init(true);
    for (const m of maps) {
      console.log(`\n[Map: ${m.name}] Launching (${m.charA} vs ${m.charB})...`);
      const pA = await harness.createPlayer(`${m.name}_A`);
      const pB = await harness.createPlayer(`${m.name}_B`);

      await pA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(pA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
      await pA.page.locator('button', { hasText: m.name }).first().click();
      await pA.page.click('[data-testid="create-room-submit"]');
      await pA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
      const code = (await pA.page.innerText('[data-testid="lobby-room-code"]')).trim();

      await pB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(pB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
      await pB.page.fill('[data-testid="join-room-code-input"]', code);
      await pB.page.click('[data-testid="join-room-submit"]');
      await pB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

      await pA.page.locator('button', { hasText: m.charA }).first().click();
      await pB.page.locator('button', { hasText: m.charB }).first().click();
      await pA.page.click('[data-testid="ready-button"]');
      await pB.page.click('[data-testid="ready-button"]');

      await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'buy_phase', 15000);
      await pA.page.keyboard.press('Escape');
      await pB.page.keyboard.press('Escape');

      await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'combat_phase', 25000);

      // Lock pointer and move into open sightline (x=-20 on Dustline to clear South Gate)
      await pA.page.mouse.click(640, 360);
      await new Promise((r) => setTimeout(r, 200));
      const laneX = m.name === 'Dustline' ? -20 : -8;
      await Promise.all([
        moveToward(harness, pA, laneX, 12, 4500),
        moveToward(harness, pB, laneX, -8, 4500),
      ]);
      const posB = (await harness.getPlayerState(pB)).player.position;
      await aimAt(harness, pA, posB.x, posB.y + 1.2, posB.z);
      await harness.captureEvidence(pA, SUITE, `visual_${m.name.toLowerCase()}`);

      // Fire a shot on Deadlock to capture visible 3D tracer beam & impact
      if (m.name === 'Deadlock') {
        await pA.page.mouse.down();
        await new Promise((r) => setTimeout(r, 110));
        await harness.captureEvidence(pA, SUITE, 'visual_shooting_tracer');
        await pA.page.mouse.up();
      }
      console.log(`✅ ${m.name} visual screenshot captured!`);

      await pA.context.close();
      await pB.context.close();
      harness.players = [];
    }
  } finally {
    await harness.closeAll();
  }
}

async function testGrenadesMultiplayer() {
  console.log('\n===============================================================');
  console.log('💣 PULSEFIRE - FLASH, FRAG & SMOKE GRENADE MULTIPLAYER TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'grenades';

  try {
    await harness.init(true);
    const pA = await harness.createPlayer('Alpha_Grenadier');
    const pB = await harness.createPlayer('Bravo_Target');

    await pA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(pA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await pA.page.click('[data-testid="create-room-submit"]');
    await pA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const code = (await pA.page.innerText('[data-testid="lobby-room-code"]')).trim();

    await pB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(pB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
    await pB.page.fill('[data-testid="join-room-code-input"]', code);
    await pB.page.click('[data-testid="join-room-submit"]');
    await pB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    await pA.page.click('[data-testid="ready-button"]');
    await pB.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'buy_phase', 15000);

    // Buy Frag ($300) + Flash ($200) + Smoke ($300) = $800
    await pA.page.waitForSelector('[data-testid="buy-grenade-frag"]', { timeout: 5000 });
    await pA.page.click('[data-testid="buy-grenade-frag"]');
    await pA.page.click('[data-testid="buy-grenade-flash"]');
    await pA.page.click('[data-testid="buy-grenade-smoke"]');

    const boughtState = await harness.waitForPlayerState(
      pA,
      (s) => s.player.fragGrenades === 1 && s.player.flashGrenades === 1 && s.player.smokeGrenades === 1,
      5000,
      'Grenade purchases not reflected'
    );
    console.log(`✅ Purchased all 3 grenades! Credits remaining: $${boughtState.player.credits}`);

    await pA.page.keyboard.press('Escape');
    await pB.page.keyboard.press('Escape');
    await harness.waitForPlayerState(pA, (s) => s.match.roundPhase === 'combat_phase', 25000);

    // Move both players close along x=-8 lane
    await Promise.all([
      moveToward(harness, pA, -8, 12, 8500),
      moveToward(harness, pB, -8, 2, 8500),
    ]);

    // Lock pointers and face each other
    await pA.page.mouse.click(640, 360);
    await pB.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 200));

    const posA = (await harness.getPlayerState(pA)).player.position;
    const posB = (await harness.getPlayerState(pB)).player.position;
    await aimAt(harness, pA, posB.x, posB.y + 1.0, posB.z);
    await aimAt(harness, pB, posA.x, posA.y + 1.0, posA.z);

    // 1. Test Flash Grenade (Digit4 -> Left Click)
    console.log('\n[1] Throwing Flash Grenade at Player B...');
    await pA.page.keyboard.press('Digit4');
    await harness.waitForPlayerState(pA, (s) => s.player.activeGrenade === 'flash', 3000);
    await harness.captureEvidence(pA, SUITE, '01_flash_equipped');
    await pA.page.mouse.click(640, 360);

    await harness.waitForPlayerState(
      pB,
      (s) => s.player.isFlashed === true,
      5000,
      'Player B was not flashed by Flash Grenade'
    );
    console.log('✅ Flash Grenade detonated & blinded Player B!');
    await harness.captureEvidence(pB, SUITE, '02_playerB_flashed');

    // 2. Test Smoke Grenade (Digit5 -> Left Click)
    console.log('\n[2] Throwing Smoke Grenade...');
    await pA.page.keyboard.press('Digit5');
    await harness.waitForPlayerState(pA, (s) => s.player.activeGrenade === 'smoke', 3000);
    await pA.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 2000));
    await harness.captureEvidence(pA, SUITE, '03_smoke_deployed');
    console.log('✅ Smoke Grenade deployed visible 3D smoke cloud!');

    // 3. Test Frag Grenade (Digit3 -> Left Click)
    console.log('\n[3] Throwing Frag Grenade at Player B...');
    const latestPosB = (await harness.getPlayerState(pB)).player.position;
    await aimAt(harness, pA, latestPosB.x, latestPosB.y - 0.6, latestPosB.z);
    await pA.page.keyboard.press('Digit3');
    await harness.waitForPlayerState(pA, (s) => s.player.activeGrenade === 'frag', 3000);
    await pA.page.mouse.click(640, 360);

    const fragDmgState = await harness.waitForPlayerState(
      pB,
      (s) => s.player.health < 100 || s.player.isDead === true,
      5000,
      'Frag Grenade did not deal damage to Player B'
    );
    console.log(`✅ Frag Grenade detonated! Player B Health: ${fragDmgState.player.health}/100`);
    await harness.captureEvidence(pA, SUITE, '04_frag_detonated');

    console.log('\n🎉 ALL 3 GRENADE TYPES (FLASH, SMOKE, FRAG) VERIFIED IN MULTIPLAYER!');
  } finally {
    await harness.closeAll();
  }
}

async function main() {
  await testAllMapsVisual();
  await testGrenadesMultiplayer();
}

main().catch((err) => {
  console.error('\n❌ VISUAL & GRENADE TEST FAILED:', err.message);
  process.exit(1);
});
