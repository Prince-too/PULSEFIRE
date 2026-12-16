import { PulsefireBrowserHarness } from '../framework/PulsefireBrowserHarness';

async function runBuyPhaseBrowserTest() {
  console.log('===============================================================');
  console.log('🛒 PULSEFIRE - AUTONOMOUS BROWSER BUY PHASE TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'buy-phase';

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch Player A & Player B
    // -------------------------------------------------------------
    console.log('[Step 1] Launching Player A and Player B in separate browser contexts...');
    const playerA = await harness.createPlayer('Alpha_Lead');
    const playerB = await harness.createPlayer('Bravo_Scout');

    console.log('   Navigating Player A to homepage...');
    await playerA.page.goto('http://localhost:3100', { waitUntil: 'domcontentloaded' });
    await playerA.page.waitForSelector('[data-testid="create-room-btn"]', { timeout: 15000 });
    await harness.captureEvidence(playerA, SUITE, '01_homepage_loaded');
    console.log('✅ Player A loaded homepage.');

    // -------------------------------------------------------------
    // Step 2: Player A creates a Tactical match room
    // -------------------------------------------------------------
    console.log('\n[Step 2] Player A creating Tactical room...');
    await harness.clickUntilVisible(playerA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await harness.captureEvidence(playerA, SUITE, '02_create_modal_opened');

    await playerA.page.click('[data-testid="create-room-submit"]');
    await playerA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

    const roomCode = (await playerA.page.innerText('[data-testid="lobby-room-code"]')).trim();
    console.log(`✅ Room established! Code: "${roomCode}"`);
    await harness.captureEvidence(playerA, SUITE, '03_playerA_in_lobby');

    // -------------------------------------------------------------
    // Step 3: Player B joins the room using room code
    // -------------------------------------------------------------
    console.log(`\n[Step 3] Player B joining sector "${roomCode}"...`);
    await playerB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(playerB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
    await playerB.page.fill('[data-testid="join-room-code-input"]', roomCode);
    await harness.captureEvidence(playerB, SUITE, '04_playerB_join_modal');

    await playerB.page.click('[data-testid="join-room-submit"]');
    await playerB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    console.log('✅ Player B joined the lobby!');
    await harness.captureEvidence(playerB, SUITE, '05_playerB_in_lobby');

    // -------------------------------------------------------------
    // Step 4: Both players ready up & host starts the match
    // -------------------------------------------------------------
    console.log('\n[Step 4] Both operators readying up and deploying...');
    await playerA.page.click('[data-testid="ready-button"]');
    await playerB.page.click('[data-testid="ready-button"]');

    // Host may click start-match-button if not already auto-started by all-ready
    try {
      const startBtn = await playerA.page.$('[data-testid="start-match-button"]');
      if (startBtn && (await startBtn.isVisible())) {
        await startBtn.click();
      }
    } catch {}

    console.log('   Waiting for match deploy and buy phase...');

    // Wait for buy phase to become active in Player A
    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
      12000,
      'Player A did not enter buy phase'
    );
    await harness.waitForPlayerState(
      playerB,
      (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
      12000,
      'Player B did not enter buy phase'
    );

    console.log('✅ Match in progress! Round 1 Buy Phase is active on both browsers.');

    // -------------------------------------------------------------
    // Step 5: Verify Buy Menu is open & interactive
    // -------------------------------------------------------------
    console.log('\n[Step 5] Verifying buy menu UI and initial credits...');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { timeout: 15000 });
    await harness.captureEvidence(playerA, SUITE, '06_buy_phase_started');
    const timerText = await playerA.page.innerText('[data-testid="buy-menu-timer"]');
    const creditsText = await playerA.page.innerText('[data-testid="buy-menu-credits"]');
    console.log(`   Buy Menu UI visible: Timer = "${timerText}", Credits = "${creditsText}"`);

    const stateA1 = await harness.getPlayerState(playerA);
    console.log(`   State check: Credits = $${stateA1.player.credits}, Armor = ${stateA1.player.armor}`);
    if (stateA1.player.credits !== 800) {
      throw new Error(`Expected $800 starting credits, got $${stateA1.player.credits}`);
    }

    // -------------------------------------------------------------
    // Step 6: Test Purchasing Armor
    // -------------------------------------------------------------
    console.log('\n[Step 6] Purchasing Light Armor ($400) via browser click...');
    await playerA.page.click('[data-testid="buy-armor-light_armor"]');

    // Wait for state to reflect armor = 25 and credits = 400
    const stateA2 = await harness.waitForPlayerState(
      playerA,
      (s) => s.player.armor === 25 && s.player.credits === 400,
      6000,
      'Armor purchase was not applied'
    );
    console.log(`✅ Light Armor purchase verified in state! Credits: $${stateA2.player.credits}, Armor: ${stateA2.player.armor}`);
    await harness.captureEvidence(playerA, SUITE, '07_armor_purchased');

    // -------------------------------------------------------------
    // Step 7: Test Unaffordable Purchase Rejection
    // -------------------------------------------------------------
    console.log('\n[Step 7] Attempting to buy unaffordable Valkyrie-3 ($2800) with $400...');
    const rifleBtn = await playerA.page.$('[data-testid="buy-weapon-burst_rifle"]');
    const isDisabled = await rifleBtn?.isDisabled();
    console.log(`   Rifle button disabled attribute in browser: ${isDisabled}`);

    // Click it anyway (simulating user click on unaffordable button)
    try {
      await playerA.page.click('[data-testid="buy-weapon-burst_rifle"]', { timeout: 1000, force: true });
    } catch {}

    await new Promise((r) => setTimeout(r, 400));
    const stateA3 = await harness.getPlayerState(playerA);
    if (stateA3.player.credits !== 400 || stateA3.player.currentWeapon === 'burst_rifle') {
      throw new Error(`Server accepted over-budget purchase! Credits: $${stateA3.player.credits}`);
    }
    console.log('✅ Over-budget purchase properly rejected! Credits remained $400.');

    // -------------------------------------------------------------
    // Step 8: Close Buy Menu using Keyboard B
    // -------------------------------------------------------------
    console.log('\n[Step 8] Testing Buy Menu toggle with keyboard [B]...');
    await playerA.page.keyboard.press('KeyB');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'hidden', timeout: 5000 });
    console.log('✅ Buy Menu closed with KeyB!');
    await harness.captureEvidence(playerA, SUITE, '08_buy_menu_closed_with_B');

    // Reopen with B
    await playerA.page.keyboard.press('KeyB');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'visible', timeout: 5000 });
    console.log('✅ Buy Menu reopened with KeyB!');

    // Close with ESC
    await playerA.page.keyboard.press('Escape');
    await playerA.page.waitForSelector('[data-testid="buy-menu"]', { state: 'hidden', timeout: 5000 });
    console.log('✅ Buy Menu closed with Escape key!');

    // -------------------------------------------------------------
    // Step 9: Wait for Buy Timer to Expire -> Combat Phase Starts
    // -------------------------------------------------------------
    console.log('\n[Step 9] Waiting for Buy Timer to expire and combat phase to initiate...');
    await harness.waitForPlayerState(
      playerA,
      (s) => s.match.roundPhase === 'combat_phase',
      35000,
      'Combat phase did not start after buy timer expired'
    );
    console.log('✅ Buy phase automatically concluded! Combat phase is active.');
    await harness.captureEvidence(playerA, SUITE, '09_combat_phase_started');

    // -------------------------------------------------------------
    // Step 10: Verify Purchasing is blocked during Combat Phase
    // -------------------------------------------------------------
    console.log('\n[Step 10] Verifying Buy Menu cannot be opened during active combat...');
    await playerA.page.keyboard.press('KeyB');
    await new Promise((r) => setTimeout(r, 500));
    const isMenuOpenDuringCombat = await playerA.page.isVisible('[data-testid="buy-menu"]');
    if (isMenuOpenDuringCombat) {
      throw new Error('Buy Menu opened during combat phase!');
    }
    console.log('✅ Pressing B during combat phase correctly does NOT open buy menu!');

    console.log('\n===============================================================');
    console.log('🎉 AUTOMATED BUY PHASE BROWSER TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ BUY PHASE BROWSER TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runBuyPhaseBrowserTest();
