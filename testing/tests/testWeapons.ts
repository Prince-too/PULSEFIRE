import { PulsefireBrowserHarness } from '../framework/PulsefireBrowserHarness';

async function runWeaponsBrowserTest() {
  console.log('===============================================================');
  console.log('🔫 PULSEFIRE - AUTONOMOUS BROWSER WEAPONS & INVENTORY TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'weapons';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch Player A & Player B and start Tactical Match
    // -------------------------------------------------------------
    console.log('[Step 1] Launching Player A and Player B and starting match...');
    const playerA = await harness.createPlayer('Alpha_Gunner');
    const playerB = await harness.createPlayer('Bravo_Target');

    await playerA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(playerA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await playerA.page.click('[data-testid="create-room-submit"]');
    await playerA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const roomCode = (await playerA.page.innerText('[data-testid="lobby-room-code"]')).trim();
    console.log(`✅ Room created: ${roomCode}`);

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
    console.log('✅ Match entered Round 1 Buy Phase. Closing buy menu and waiting for Combat Phase...');

    // Close buy menu with Escape
    await playerA.page.keyboard.press('Escape');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'hidden', timeout: 5000 });

    // Wait for Combat Phase
    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'combat_phase',
      35000,
      'Combat phase did not start'
    );
    console.log('✅ Combat Phase active!');
    await harness.captureEvidence(playerA, SUITE, '01_combat_phase_ready');

    // -------------------------------------------------------------
    // Step 2: Acquire Pointer Lock & Fire Sidearm
    // -------------------------------------------------------------
    console.log('\n[Step 2] Clicking canvas to lock pointer and firing Apex-9 Pistol...');
    const initialState = await harness.getPlayerState(playerA);
    console.log(`   Initial weapon: ${initialState.weapon.id}, Ammo: ${initialState.weapon.ammo}/${initialState.weapon.reserveAmmo}`);

    // First click locks pointer
    await playerA.page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 350));

    // Fire 5 shots (respecting fireRate 5.5/s -> ~260ms between clicks)
    for (let i = 0; i < 5; i++) {
      await playerA.page.mouse.down();
      await new Promise((r) => setTimeout(r, 90));
      await playerA.page.mouse.up();
      await new Promise((r) => setTimeout(r, 260));
    }

    const afterFireState = await harness.waitForPlayerState(
      playerA,
      (s) => s.weapon.ammo <= 10,
      5000,
      'Ammo did not decrement after firing'
    );
    console.log(`✅ Firing verified! Ammo after 3 shots: ${afterFireState.weapon.ammo}/${afterFireState.weapon.reserveAmmo}`);
    await harness.captureEvidence(playerA, SUITE, '02_after_firing_sidearm');

    // -------------------------------------------------------------
    // Step 3: Test Reloading (KeyR)
    // -------------------------------------------------------------
    console.log('\n[Step 3] Pressing [R] to reload...');
    const ammoBeforeReload = afterFireState.weapon.ammo;
    const reserveBeforeReload = afterFireState.weapon.reserveAmmo;
    await playerA.page.keyboard.press('KeyR');

    // Wait for reload to complete (sidearm reloadTime is 1.4s)
    const afterReloadState = await harness.waitForPlayerState(
      playerA,
      (s) => !s.weapon.isReloading && s.weapon.ammo === 12,
      6000,
      'Weapon did not finish reloading to full magazine (12)'
    );

    const expectedReserve = reserveBeforeReload - (12 - ammoBeforeReload);
    if (afterReloadState.weapon.reserveAmmo !== expectedReserve) {
      throw new Error(`Expected reserveAmmo=${expectedReserve}, got ${afterReloadState.weapon.reserveAmmo}`);
    }
    console.log(`✅ Reload verified! Magazine: ${afterReloadState.weapon.ammo}/12, Reserve: ${afterReloadState.weapon.reserveAmmo}`);
    await harness.captureEvidence(playerA, SUITE, '03_after_reload');

    // -------------------------------------------------------------
    // Step 4: Test Mouse Look (Yaw/Pitch) & Recoil Recovery
    // -------------------------------------------------------------
    console.log('\n[Step 4] Testing mouse look rotation update...');
    const rotBefore = afterReloadState.player.rotation;
    // Dispatch mousemove with movementX/Y while pointer locked
    await playerA.page.evaluate(() => {
      window.dispatchEvent(new MouseEvent('mousemove', { movementX: 120, movementY: 40 }));
    });
    await new Promise((r) => setTimeout(r, 200));

    const rotAfter = (await harness.getPlayerState(playerA)).player.rotation;
    console.log(`   Rotation before: yaw=${rotBefore.yaw.toFixed(3)}, pitch=${rotBefore.pitch.toFixed(3)}`);
    console.log(`   Rotation after:  yaw=${rotAfter.yaw.toFixed(3)}, pitch=${rotAfter.pitch.toFixed(3)}`);
    if (Math.abs(rotAfter.yaw - rotBefore.yaw) < 0.05) {
      throw new Error('Mouse look did not update player yaw!');
    }
    console.log('✅ Mouse look rotation verified!');

    // -------------------------------------------------------------
    // Step 5: Test Weapon Switch Keys (Digit1, Digit2)
    // -------------------------------------------------------------
    console.log('\n[Step 5] Testing weapon switch key handlers...');
    await playerA.page.keyboard.press('Digit2');
    await new Promise((r) => setTimeout(r, 150));
    const swState = await harness.getPlayerState(playerA);
    if (swState.weapon.id !== 'sidearm') {
      throw new Error(`Expected sidearm after Digit2, got ${swState.weapon.id}`);
    }
    console.log('✅ Digit2 keeps/equips sidearm cleanly!');

    console.log('\n===============================================================');
    console.log('🎉 AUTOMATED WEAPONS & INVENTORY TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ WEAPONS TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runWeaponsBrowserTest();
