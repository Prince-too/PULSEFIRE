import { chromium, Browser, BrowserContext, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

export interface PlayerSession {
  name: string;
  context: BrowserContext;
  page: Page;
  consoleErrors: string[];
  consoleLogs: string[];
  pageErrors: string[];
  failedRequests: string[];
}

export class PulsefireBrowserHarness {
  public browser: Browser | null = null;
  public players: PlayerSession[] = [];
  public clientUrl: string;

  constructor(clientUrl = 'http://localhost:3100') {
    this.clientUrl = clientUrl;
  }

  public async init(headless = true) {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless,
        args: [
          '--use-gl=angle',
          '--use-angle=default',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
          '--disable-web-security',
        ],
      });
    }
  }

  public async createPlayer(name: string, viewport = { width: 1280, height: 720 }): Promise<PlayerSession> {
    if (!this.browser) await this.init();

    const context = await this.browser!.newContext({
      viewport,
      permissions: [],
    });

    const page = await context.newPage();
    const session: PlayerSession = {
      name,
      context,
      page,
      consoleErrors: [],
      consoleLogs: [],
      pageErrors: [],
      failedRequests: [],
    };

    // Monitor browser logs and errors
    page.on('console', (msg) => {
      const text = `[${msg.type().toUpperCase()}] ${msg.text()}`;
      session.consoleLogs.push(text);
      if (msg.type() === 'error') {
        session.consoleErrors.push(text);
      }
    });

    page.on('pageerror', (err) => {
      session.pageErrors.push(err.message || String(err));
    });

    page.on('requestfailed', (req) => {
      session.failedRequests.push(`${req.method()} ${req.url()}: ${req.failure()?.errorText || 'Failed'}`);
    });

    this.players.push(session);
    return session;
  }

  public async captureEvidence(session: PlayerSession, suite: string, stepName: string): Promise<string> {
    const dir = path.join(process.cwd(), 'testing', 'reports', suite);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const timestamp = Date.now();
    const cleanStep = stepName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const screenshotPath = path.join(dir, `${timestamp}_${session.name}_${cleanStep}.png`);
    const logPath = path.join(dir, `${timestamp}_${session.name}_${cleanStep}.json`);

    try {
      await session.page.screenshot({ path: screenshotPath, fullPage: true });
    } catch (e: any) {
      console.warn(`[Evidence] Screenshot failed: ${e.message}`);
    }

    let state = null;
    try {
      state = await session.page.evaluate(() => {
        return (window as any).__PULSEFIRE_DEBUG__ ? (window as any).__PULSEFIRE_DEBUG__.getState() : null;
      });
    } catch {}

    const evidenceData = {
      timestamp,
      suite,
      stepName,
      player: session.name,
      state,
      consoleErrors: session.consoleErrors.slice(-10),
      pageErrors: session.pageErrors.slice(-5),
      failedRequests: session.failedRequests.slice(-5),
    };

    fs.writeFileSync(logPath, JSON.stringify(evidenceData, null, 2), 'utf-8');
    return screenshotPath;
  }

  public async clickUntilVisible(page: Page, clickSelector: string, targetSelector: string, maxAttempts = 3) {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        await page.waitForSelector(clickSelector, { state: 'visible', timeout: 4000 });
        await page.click(clickSelector);
        await page.waitForSelector(targetSelector, { state: 'visible', timeout: 2500 });
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 600));
      }
    }
    await page.click(clickSelector);
    await page.waitForSelector(targetSelector, { state: 'visible', timeout: 8000 });
  }

  public async captureAllEvidence(suite: string, stepName: string) {
    for (const p of this.players) {
      await this.captureEvidence(p, suite, stepName);
    }
  }

  public async getPlayerState(session: PlayerSession): Promise<any> {
    return session.page.evaluate(() => {
      if ((window as any).__PULSEFIRE_DEBUG__) {
        return (window as any).__PULSEFIRE_DEBUG__.getState();
      }
      return null;
    });
  }

  public async waitForPlayerState(
    session: PlayerSession,
    predicate: (state: any) => boolean,
    timeoutMs = 12000,
    errorMsg = 'State condition timed out'
  ): Promise<any> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const state = await this.getPlayerState(session);
      if (state && predicate(state)) {
        return state;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    const finalState = await this.getPlayerState(session);
    throw new Error(`${errorMsg}. Last state: ${JSON.stringify(finalState)}`);
  }

  public async closeAll() {
    for (const player of this.players) {
      try {
        await player.context.close();
      } catch {}
    }
    this.players = [];
    if (this.browser) {
      try {
        await this.browser.close();
      } catch {}
      this.browser = null;
    }
  }
}
