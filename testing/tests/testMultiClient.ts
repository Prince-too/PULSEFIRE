import { PulsefireBrowserHarness, PlayerSession } from '../framework/PulsefireBrowserHarness';

async function runMultiClientStressTest() {
  console.log('===============================================================');
  console.log('👥 PULSEFIRE - 5-CLIENT REAL BROWSER MULTIPLAYER TEST');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'ui';
  const CLIENT_COUNT = 5;

  try {
    await harness.init(true);

    // -------------------------------------------------------------
    // Step 1: Launch 5 independent browser contexts
    // -------------------------------------------------------------
    console.log(`[Step 1] Launching ${CLIENT_COUNT} independent Chromium browser contexts...`);
    const players: PlayerSession[] = [];
    for (let i = 0; i < CLIENT_COUNT; i++) {
      players.push(await harness.createPlayer(`Operator_${i + 1}`));
    }

    // Host creates room
    const host = players[0];
    await host.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(host.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await host.page.click('[data-testid="create-room-submit"]');
    await host.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const roomCode = (await host.page.innerText('[data-testid="lobby-room-code"]')).trim();
    console.log(`✅ Host created room: ${roomCode}`);

    // -------------------------------------------------------------
    // Step 2: Other 4 clients join concurrently
    // -------------------------------------------------------------
    console.log(`\n[Step 2] Connecting 4 additional browser clients to room ${roomCode}...`);
    await Promise.all(
      players.slice(1).map(async (p) => {
        await p.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
        await harness.clickUntilVisible(p.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
        await p.page.fill('[data-testid="join-room-code-input"]', roomCode);
        await p.page.click('[data-testid="join-room-submit"]');
        await p.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 15000 });
      })
    );

    // Verify all 5 players see playersCount === 5
    await Promise.all(
      players.map((p) =>
        harness.waitForPlayerState(
          p,
          (s) => s.ui.playersCount === CLIENT_COUNT,
          10000,
          `${p.name} did not see all ${CLIENT_COUNT} players`
        )
      )
    );
    console.log(`✅ All ${CLIENT_COUNT} browser clients connected and synced playersCount = ${CLIENT_COUNT}!`);
    await harness.captureEvidence(host, SUITE, '01_5_players_in_lobby');

    // -------------------------------------------------------------
    // Step 3: All 5 players ready up & enter Round 1 Buy Phase
    // -------------------------------------------------------------
    console.log('\n[Step 3] All 5 players readying up...');
    for (const p of players) {
      await p.page.click('[data-testid="ready-button"]');
    }

    await Promise.all(
      players.map((p) =>
        harness.waitForPlayerState(
          p,
          (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
          25000,
          `${p.name} did not enter buy_phase`
        )
      )
    );
    console.log(`✅ All ${CLIENT_COUNT} browser clients entered Round 1 Buy Phase!`);

    // -------------------------------------------------------------
    // Step 4: All 5 clients purchase Light Armor concurrently
    // -------------------------------------------------------------
    console.log('\n[Step 4] All 5 clients purchasing Light Armor ($400) simultaneously...');
    await Promise.all(
      players.map(async (p) => {
        const t0 = Date.now();
        await p.page.waitForSelector('[data-testid="buy-armor-light_armor"]', { timeout: 29000 });
        console.log(`   [${p.name}] Buy menu visible in ${Date.now() - t0}ms`);
        await p.page.click('[data-testid="buy-armor-light_armor"]');
        await harness.waitForPlayerState(
          p,
          (s) => s.player.armor === 25 && s.player.credits === 400,
          10000,
          `${p.name} armor purchase not reflected`
        );
      })
    );
    console.log(`✅ All ${CLIENT_COUNT} concurrent armor purchases verified!`);
    await harness.captureEvidence(host, SUITE, '02_5_players_in_match');

    // Verify zero pageErrors across all 5 clients
    for (const p of players) {
      if (p.pageErrors.length > 0) {
        throw new Error(`${p.name} had uncaught page errors: ${p.pageErrors.join('; ')}`);
      }
    }
    console.log('✅ Zero uncaught page errors across all 5 browser clients!');

    console.log('\n===============================================================');
    console.log('🎉 5-CLIENT REAL BROWSER MULTIPLAYER TEST PASSED 100%!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ MULTI-CLIENT TEST FAILED:', err.message);
    await harness.captureAllEvidence(SUITE, 'error_failure_state');
    process.exit(1);
  } finally {
    await harness.closeAll();
  }
}

runMultiClientStressTest();
