import { PulsefireBrowserHarness } from '../framework/PulsefireBrowserHarness';

async function runMovementBrowserTest() {
  console.log('===============================================================');
  console.log('🏃 PULSEFIRE - AUTONOMOUS BROWSER MOVEMENT & COLLISION TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'movement';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch Player A & Player B and enter Combat Phase
    // -------------------------------------------------------------
    console.log('[Step 1] Launching Player A and Player B and starting match...');
    const playerA = await harness.createPlayer('Alpha_Runner');
    const playerB = await harness.createPlayer('Bravo_Anchor');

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
      25000,
      'Player A did not enter buy phase'
    );
    await playerA.page.keyboard.press('Escape');

    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'combat_phase',
      35000,
      'Combat phase did not start'
    );
    console.log(`✅ Combat Phase active in room ${roomCode}!`);

    // -------------------------------------------------------------
    // Step 2: Test WASD Movement
    // -------------------------------------------------------------
    console.log('\n[Step 2] Testing WASD directional movement...');
    const initPos = (await harness.getPlayerState(playerA)).player.position;
    console.log(`   Start pos: (${initPos.x.toFixed(2)}, ${initPos.y.toFixed(2)}, ${initPos.z.toFixed(2)})`);

    // If spawned on Bravo side (z < 0), rotate 180 deg so KeyW moves forward (+Z) toward center
    if (initPos.z < 0) {
      await playerA.page.evaluate(() => {
        const store = (window as any).__PULSEFIRE_DEBUG__.getStore();
        const sens = store.mouseSensitivity || 0.002;
        // Lock pointer simulation or direct mousemove when locked: first click canvas
        window.dispatchEvent(new MouseEvent('mousemove', { movementX: Math.PI / sens, movementY: 0 }));
      });
      // Actually ensure pointer is locked first so mousemove takes effect
      await playerA.page.mouse.click(640, 360);
      await new Promise((r) => setTimeout(r, 150));
      await playerA.page.evaluate(() => {
        const state = (window as any).__PULSEFIRE_DEBUG__.getState();
        const store = (window as any).__PULSEFIRE_DEBUG__.getStore();
        const sens = store.mouseSensitivity || 0.002;
        const dYaw = Math.PI - state.player.rotation.yaw;
        window.dispatchEvent(new MouseEvent('mousemove', { movementX: -dYaw / sens, movementY: 0 }));
      });
      await new Promise((r) => setTimeout(r, 150));
    }

    const startPos = (await harness.getPlayerState(playerA)).player.position;

    // Walk forward (KeyW)
    await playerA.page.keyboard.down('KeyW');
    await new Promise((r) => setTimeout(r, 1000));
    await playerA.page.keyboard.up('KeyW');
    await new Promise((r) => setTimeout(r, 150));

    const afterW = (await harness.getPlayerState(playerA)).player.position;
    const walkDist = Math.hypot(afterW.x - startPos.x, afterW.z - startPos.z);
    console.log(`   After KeyW pos: (${afterW.x.toFixed(2)}, ${afterW.z.toFixed(2)}), walkDist = ${walkDist.toFixed(2)}m`);
    if (walkDist < 1.5) {
      throw new Error(`WASD forward movement too small: ${walkDist.toFixed(2)}m`);
    }

    // Move Right (D)
    await playerA.page.keyboard.down('KeyD');
    await new Promise((r) => setTimeout(r, 800));
    await playerA.page.keyboard.up('KeyD');
    await new Promise((r) => setTimeout(r, 150));

    const afterD = (await harness.getPlayerState(playerA)).player.position;
    const strafeDist = Math.hypot(afterD.x - afterW.x, afterD.z - afterW.z);
    if (strafeDist < 0.8) {
      throw new Error(`Strafe right (D) failed: moved only ${strafeDist.toFixed(2)}m`);
    }
    console.log(`✅ WASD movement verified! Strafe D dist = ${strafeDist.toFixed(2)}m`);
    await harness.captureEvidence(playerA, SUITE, '01_wasd_movement');

    // -------------------------------------------------------------
    // Step 3: Test Sprinting (ShiftLeft + KeyW)
    // -------------------------------------------------------------
    console.log('\n[Step 3] Testing Sprint (Shift + KeyW)...');
    const beforeSprint = (await harness.getPlayerState(playerA)).player.position;
    await playerA.page.keyboard.down('ShiftLeft');
    await playerA.page.keyboard.down('KeyW');
    await new Promise((r) => setTimeout(r, 1000));
    const midSprintState = await harness.getPlayerState(playerA);
    await playerA.page.keyboard.up('KeyW');
    await playerA.page.keyboard.up('ShiftLeft');
    await new Promise((r) => setTimeout(r, 150));

    const afterSprint = (await harness.getPlayerState(playerA)).player.position;
    const sprintDist = Math.hypot(afterSprint.x - beforeSprint.x, afterSprint.z - beforeSprint.z);
    const sprintSpeed = Math.hypot(midSprintState.player.velocity.vx, midSprintState.player.velocity.vz);
    console.log(`   Sprint distance (800ms): ${sprintDist.toFixed(2)}m (Walk was ${walkDist.toFixed(2)}m), speed=${sprintSpeed.toFixed(2)} m/s`);
    if (sprintDist <= walkDist * 1.15 && sprintSpeed < 8.5) {
      throw new Error(`Sprint did not increase speed significantly: sprint=${sprintDist.toFixed(2)}m vs walk=${walkDist.toFixed(2)}m, speed=${sprintSpeed.toFixed(2)}`);
    }
    console.log('✅ Sprint speed boost verified!');

    // -------------------------------------------------------------
    // Step 4: Test Crouch (KeyC)
    // -------------------------------------------------------------
    console.log('\n[Step 4] Testing Crouch (KeyC)...');
    await playerA.page.keyboard.down('KeyC');
    const crouchState = await harness.waitForPlayerState(
      playerA,
      (s) => s.player.isCrouching === true,
      3000,
      'Player did not enter crouch state on KeyC'
    );
    console.log('✅ Crouch active (isCrouching = true)!');
    await harness.captureEvidence(playerA, SUITE, '02_crouching');

    await playerA.page.keyboard.up('KeyC');
    await harness.waitForPlayerState(
      playerA,
      (s) => s.player.isCrouching === false,
      3000,
      'Player did not stand up on KeyC release'
    );
    console.log('✅ Crouch release verified (isCrouching = false)!');

    // -------------------------------------------------------------
    // Step 5: Test Jump (Space) & Gravity Landing
    // -------------------------------------------------------------
    console.log('\n[Step 5] Testing Jump (Space) and landing...');
    await playerA.page.keyboard.down('Space');
    const airState = await harness.waitForPlayerState(
      playerA,
      (s) => s.player.position.y > 0.1 || s.player.velocity.vy > 0.5 || s.player.isGrounded === false,
      3000,
      'Jump did not lift player off the ground'
    );
    await playerA.page.keyboard.up('Space');
    console.log(`✅ Airborne verified! y=${airState.player.position.y.toFixed(2)}, vy=${airState.player.velocity.vy.toFixed(2)}, isGrounded=${airState.player.isGrounded}`);
    await harness.captureEvidence(playerA, SUITE, '03_midair_jump');

    const landedState = await harness.waitForPlayerState(
      playerA,
      (s) => s.player.isGrounded === true && Math.abs(s.player.position.y) < 0.05,
      4000,
      'Player did not land back on ground'
    );
    console.log(`✅ Landed cleanly! y=${landedState.player.position.y.toFixed(2)}, isGrounded=${landedState.player.isGrounded}`);

    // -------------------------------------------------------------
    // Step 6: Test Obstacle Collision (Central Monolith)
    // -------------------------------------------------------------
    console.log('\n[Step 6] Testing solid obstacle collision against Central Monolith...');
    // Align X near 0, then walk into Central Monolith (x:[-6,6], z:[-6,6])
    for (let i = 0; i < 20; i++) {
      const s = await harness.getPlayerState(playerA);
      const curX = s.player.position.x;
      if (Math.abs(curX) <= 2.0) break;
      const cosY = Math.cos(s.player.rotation.yaw);
      // KeyD moves in +cos(yaw) along X, KeyA moves in -cos(yaw) along X
      const desiredXDir = curX > 0 ? -1 : 1;
      const strafeKey = (cosY * desiredXDir) > 0 ? 'KeyD' : 'KeyA';
      await playerA.page.keyboard.down(strafeKey);
      await new Promise((r) => setTimeout(r, 180));
      await playerA.page.keyboard.up(strafeKey);
    }

    const alignedState = await harness.getPlayerState(playerA);
    console.log(`   Aligned pos before monolith push: (${alignedState.player.position.x.toFixed(2)}, ${alignedState.player.position.z.toFixed(2)})`);

    // Determine forward/backward key toward z=0 based on current yaw
    const cosYaw = Math.cos(alignedState.player.rotation.yaw);
    const desiredZDir = alignedState.player.position.z > 0 ? -1 : 1;
    // KeyW moves in -cos(yaw) along Z
    const pushKey = (-cosYaw * desiredZDir) > 0 ? 'KeyW' : 'KeyS';

    await playerA.page.keyboard.down('ShiftLeft');
    await playerA.page.keyboard.down(pushKey);
    await new Promise((r) => setTimeout(r, 4500));
    await playerA.page.keyboard.up(pushKey);
    await playerA.page.keyboard.up('ShiftLeft');
    await new Promise((r) => setTimeout(r, 150));

    const colState = await harness.getPlayerState(playerA);
    console.log(`   Pos after pushing against monolith: (${colState.player.position.x.toFixed(2)}, ${colState.player.position.z.toFixed(2)})`);
    if (Math.abs(colState.player.position.z) > 10.0) {
      throw new Error(`Player did not reach Central Monolith! z=${colState.player.position.z.toFixed(2)}`);
    }
    if (Math.abs(colState.player.position.x) < 6.0 && Math.abs(colState.player.position.z) < 5.5) {
      throw new Error(`Player clipped inside Central Monolith! Pos: (${colState.player.position.x.toFixed(2)}, ${colState.player.position.z.toFixed(2)})`);
    }
    console.log('✅ Solid obstacle collision verified! Player did not clip through Central Monolith.');
    await harness.captureEvidence(playerA, SUITE, '04_obstacle_collision');

    console.log('\n===============================================================');
    console.log('🎉 AUTOMATED MOVEMENT & COLLISION TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ MOVEMENT TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runMovementBrowserTest();
