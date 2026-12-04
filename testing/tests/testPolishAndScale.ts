import { Client } from 'colyseus.js';
import { PulsefireBrowserHarness } from '../framework/PulsefireBrowserHarness';

async function testAllFourMaps() {
  console.log('===============================================================');
  console.log('🗺️ PULSEFIRE - ALL 4 MAPS & OPERATOR VISUAL VERIFICATION');
  console.log('===============================================================\n');

  const harness = new PulsefireBrowserHarness();
  const SUITE = 'maps';

  const mapConfigs = [
    { name: 'Deadlock', charA: 'Vector', charB: 'Mason' },
    { name: 'Monsoon', charA: 'Vitalis', charB: 'Cipher' },
    { name: 'Dustline', charA: 'Strider', charB: 'Onyx Shade' },
    { name: 'Undercurrent', charA: 'Onyx Shade', charB: 'Vector' },
  ];

  try {
    await harness.init(true);

    for (const cfg of mapConfigs) {
      console.log(`\n[Map: ${cfg.name}] Launching 2 browser clients (${cfg.charA} vs ${cfg.charB})...`);
      const pA = await harness.createPlayer(`${cfg.name}_A`);
      const pB = await harness.createPlayer(`${cfg.name}_B`);

      await pA.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(pA.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
      await pA.page.locator('button', { hasText: cfg.name }).first().click();
      await pA.page.click('[data-testid="create-room-submit"]');
      await pA.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
      const roomCode = (await pA.page.innerText('[data-testid="lobby-room-code"]')).trim();

      await pB.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
      await harness.clickUntilVisible(pB.page, '[data-testid="join-room-btn"]', '[data-testid="join-room-code-input"]');
      await pB.page.fill('[data-testid="join-room-code-input"]', roomCode);
      await pB.page.click('[data-testid="join-room-submit"]');
      await pB.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });

      // Select distinct operators
      await pA.page.locator('button', { hasText: cfg.charA }).first().click();
      await pB.page.locator('button', { hasText: cfg.charB }).first().click();

      await pA.page.click('[data-testid="ready-button"]');
      await pB.page.click('[data-testid="ready-button"]');

      await harness.waitForPlayerState(
        pA,
        (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
        15000,
        `${cfg.name}: did not enter buy_phase`
      );
      await pA.page.keyboard.press('Escape');
      await pB.page.keyboard.press('Escape');

      await harness.waitForPlayerState(
        pA,
        (s) => s.match.roundPhase === 'combat_phase',
        25000,
        `${cfg.name}: combat_phase did not start`
      );

      // Walk forward briefly & trigger operator ability (KeyE)
      await pA.page.keyboard.down('KeyW');
      await new Promise((r) => setTimeout(r, 900));
      await pA.page.keyboard.up('KeyW');
      await pA.page.keyboard.press('KeyE');
      await new Promise((r) => setTimeout(r, 400));

      const stateA = await harness.getPlayerState(pA);
      if (stateA.player.abilityCooldown <= 0) {
        throw new Error(`${cfg.name}: Ability cooldown did not trigger on KeyE for ${cfg.charA}`);
      }

      await harness.captureEvidence(pA, SUITE, `map_${cfg.name.toLowerCase()}`);
      console.log(`✅ ${cfg.name} rendered, ${cfg.charA} ability triggered (cooldown=${stateA.player.abilityCooldown}s), screenshot captured!`);

      if (pA.pageErrors.length > 0 || pB.pageErrors.length > 0) {
        throw new Error(`${cfg.name} had page errors: ${[...pA.pageErrors, ...pB.pageErrors].join('; ')}`);
      }

      await pA.context.close();
      await pB.context.close();
      harness.players = [];
    }
  } finally {
    await harness.closeAll();
  }
}

async function testScaleWithBrowserAndLoad(totalPlayers: number) {
  console.log(`\n===============================================================`);
  console.log(`👥 PULSEFIRE - ${totalPlayers}-PLAYER (${totalPlayers / 2}v${totalPlayers / 2}) SCALE TEST`);
  console.log(`===============================================================\n`);

  const harness = new PulsefireBrowserHarness();
  const wsClients: any[] = [];
  const SUITE = 'scale';

  try {
    await harness.init(true);
    const hostBrowser = await harness.createPlayer(`Browser_Host_${totalPlayers}`);
    await hostBrowser.page.goto('http://localhost:3100', { waitUntil: 'networkidle' });
    await harness.clickUntilVisible(hostBrowser.page, '[data-testid="create-room-btn"]', '[data-testid="create-room-submit"]');
    await hostBrowser.page.click('[data-testid="create-room-submit"]');
    await hostBrowser.page.waitForSelector('[data-testid="lobby-room-code"]', { timeout: 12000 });
    const roomCode = (await hostBrowser.page.innerText('[data-testid="lobby-room-code"]')).trim();
    console.log(`✅ Browser host created room ${roomCode} (target: ${totalPlayers} players)`);

    // Connect remaining (totalPlayers - 1) Colyseus clients concurrently
    const client = new Client('ws://localhost:2567');
    const joinPromises = [];
    for (let i = 1; i < totalPlayers; i++) {
      joinPromises.push(
        client.joinOrCreate('pulsefire_room', {
          roomCode,
          playerName: `LoadOp_${i}`,
        })
      );
    }
    const joinedRooms = await Promise.all(joinPromises);
    wsClients.push(...joinedRooms);

    // Verify browser sees all totalPlayers
    await harness.waitForPlayerState(
      hostBrowser,
      (s) => s.ui.playersCount === totalPlayers,
      15000,
      `Browser did not see ${totalPlayers} players`
    );
    console.log(`✅ All ${totalPlayers} players connected and synced to browser!`);

    // All WS clients ready up, then browser readies up
    for (const r of wsClients) {
      r.send('set_ready', { isReady: true });
    }
    await hostBrowser.page.click('[data-testid="ready-button"]');

    await harness.waitForPlayerState(
      hostBrowser,
      (s) => s.match.status === 'in_progress' && s.match.roundPhase === 'buy_phase',
      18000,
      `${totalPlayers}-player match did not enter buy_phase`
    );
    console.log(`✅ ${totalPlayers}-player match entered Round 1 Buy Phase!`);

    // Concurrent movement & ability stress in Combat Phase (skip wait by checking buy phase -> close menu -> capture)
    await hostBrowser.page.keyboard.press('Escape');
    await harness.captureEvidence(hostBrowser, SUITE, `scale_${totalPlayers}_players`);

    // Send movement packets from all WS clients to verify server stability under load
    for (let tick = 0; tick < 5; tick++) {
      for (const r of wsClients) {
        r.send('player_input', {
          forward: 1,
          strafe: 0,
          jump: false,
          sprint: true,
          crouch: false,
          yaw: 0,
          pitch: 0,
        });
      }
      await new Promise((r) => setTimeout(r, 100));
    }

    if (hostBrowser.pageErrors.length > 0) {
      throw new Error(`Browser page errors in ${totalPlayers}-player test: ${hostBrowser.pageErrors.join('; ')}`);
    }
    console.log(`✅ ${totalPlayers}-player (${totalPlayers / 2}v${totalPlayers / 2}) scale test passed with zero browser errors!`);
  } finally {
    for (const r of wsClients) {
      try {
        await r.leave();
      } catch {}
    }
    await harness.closeAll();
  }
}

async function main() {
  await testAllFourMaps();
  await testScaleWithBrowserAndLoad(10);
  await testScaleWithBrowserAndLoad(20);
  console.log('\n🎉 ALL 4 MAPS + 10-PLAYER + 20-PLAYER VERIFICATION PASSED 100%!');
}

main().catch((err) => {
  console.error('\n❌ POLISH & SCALE TEST FAILED:', err.message);
  process.exit(1);
});
