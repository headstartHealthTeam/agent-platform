import { JSDOM } from 'jsdom';
import type { Page } from 'puppeteer-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import {
  createBrowserlessSyntheticSession,
  createBrowserlessPortalSession,
  validateBrowserPortalTarget,
} from './browserless-session.js';

const io = vi.hoisted(() => {
  const mainFrame = { evaluateHandle: vi.fn(), evaluate: vi.fn() };
  const element = {
    evaluate: vi.fn(),
    click: vi.fn(),
    press: vi.fn(),
    type: vi.fn(),
    select: vi.fn(),
    dispose: vi.fn(),
  };
  const cdp = {
    on: vi.fn(),
    send: vi.fn<(method: string, params: unknown) => Promise<unknown>>(),
    detach: vi.fn(),
  };
  const page = {
    mainFrame: (): typeof mainFrame => mainFrame,
    url: vi.fn(),
    mouse: { click: vi.fn(), move: vi.fn(), wheel: vi.fn() },
    isClosed: vi.fn(() => false),
    title: vi.fn(async () => 'Synthetic portal'),
    bringToFront: vi.fn(),
    setDefaultTimeout: vi.fn(),
    setContent: vi.fn(),
    setBypassServiceWorker: vi.fn(),
    setRequestInterception: vi.fn(),
    on: vi.fn<(event: string, listener: (frame: typeof mainFrame) => void) => void>(),
    goto: vi.fn(),
    waitForNavigation: vi.fn(),
    waitForFunction: vi.fn(),
    locator: vi.fn(),
    evaluate: vi.fn(),
    screenshot: vi.fn(),
    evaluateOnNewDocument: vi.fn(),
    $$: vi.fn(),
    createCDPSession: vi.fn(),
    frames: vi.fn(),
  };
  const browser = {
    on: vi.fn<
      (
        event: string,
        listener: (target: { page: () => Promise<typeof page | null> }) => void
      ) => void
    >(),
    newPage: vi.fn(),
    close: vi.fn(),
    pages: vi.fn(),
  };
  const socket = { close: vi.fn(), closed: Promise.resolve() };
  return {
    element,
    cdp,
    page,
    browser,
    socket,
    connect: vi.fn(),
    socketConnect: vi.fn(),
    lookup: vi.fn(),
  };
});
vi.mock('puppeteer-core', () => ({ default: { connect: io.connect } }));
vi.mock('./portal-capture.js', () => ({
  portalScreenshot: (page: Page): Promise<string> =>
    page.screenshot({ type: 'png', encoding: 'base64' }),
}));
vi.mock('./transport.js', () => ({ BrowserSocket: { connect: io.socketConnect } }));
vi.mock('node:dns/promises', () => ({ lookup: io.lookup }));

const config = {
  origin: 'https://production-sfo.browserless.io',
  token: 'synthetic-private-token',
  maximumSessionDurationMs: 120_000,
};
const viewer = 'https://production-sfo.browserless.io/live/index.html?i=synthetic';
beforeEach(() => {
  vi.resetAllMocks();
  io.socketConnect.mockResolvedValue(io.socket);
  io.connect.mockResolvedValue(io.browser);
  io.browser.newPage.mockResolvedValue(io.page);
  io.browser.pages.mockResolvedValue([io.page]);
  io.page.frames.mockReturnValue([io.page]);
  io.page.mainFrame().evaluateHandle.mockResolvedValue({ asElement: () => null, dispose: vi.fn() });
  io.page.bringToFront.mockResolvedValue(undefined);
  io.page.url.mockReturnValue('https://payer.example/login');
  io.element.evaluate.mockResolvedValue({ visible: false });
  io.lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
  io.page.goto.mockResolvedValue({ status: () => 200 });
  io.page.waitForNavigation.mockResolvedValue(null);
  io.page.waitForFunction.mockResolvedValue({ dispose: vi.fn() });
  io.page.locator.mockReturnValue({
    map: () => ({ wait: async (): Promise<string> => 'Synthetic page' }),
  });
  io.page.evaluate.mockResolvedValue(false);
  io.page.screenshot.mockResolvedValue('aW1hZ2U=');
  io.page.$$.mockResolvedValue([io.element]);
  io.page.createCDPSession.mockResolvedValue(io.cdp);
  io.cdp.detach.mockResolvedValue(undefined);
  io.cdp.send.mockResolvedValue({
    error: null,
    liveURL: viewer,
    liveURLId: 'synthetic',
    timeout: 10_000,
  });
});
describe('documented Browserless CDP control', () => {
  it('opens a portal privately and permits observation only after acknowledged handoff', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example/login',
      Date.now() + 90000
    );
    expect(io.page.setContent).not.toHaveBeenCalled();
    expect(io.page.setBypassServiceWorker).toHaveBeenCalledWith(true);
    expect(io.page.setRequestInterception).toHaveBeenCalledWith(true);
    expect(io.page.goto).toHaveBeenCalledWith('https://payer.example/login', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'human_control' });
    await expect(session.watch()).rejects.toMatchObject({ code: 'human_control' });
    await session.startHumanControl();
    expect(io.cdp.send).toHaveBeenCalledWith(
      'Browserless.liveURL',
      expect.objectContaining({ interactable: true, resizable: true, showBrowserInterface: true })
    );
    await expect(session.execute({ kind: 'inspect' })).rejects.toMatchObject({
      code: 'human_control',
    });
    await expect(session.execute({ kind: 'click', selector: '#submit' })).rejects.toMatchObject({
      code: 'human_control',
    });
    expect(io.page.screenshot).not.toHaveBeenCalled();
    expect(io.page.$$).not.toHaveBeenCalled();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    await expect(session.inspectComputer()).resolves.toHaveProperty('image');
    expect(io.page.evaluateOnNewDocument).not.toHaveBeenCalled();
    await expect(session.execute({ kind: 'inspect' })).resolves.toHaveProperty('image');
    await expect(session.execute({ kind: 'click', selector: '#submit' })).rejects.toMatchObject({
      code: 'dispatch_uncertain',
    });
    expect(io.element.click).not.toHaveBeenCalled();
    await session.stop();
  });
  it('binds shared portal work to its reviewed destination before opening the browser and after a sign-in redirect', async () => {
    const shared = { ...config, interactionOrigin: 'https://payer.example' };
    await expect(
      createBrowserlessPortalSession(shared, 'https://elsewhere.example/', Date.now() + 90000)
    ).rejects.toMatchObject({ code: 'invalid_action' });
    expect(io.socketConnect).not.toHaveBeenCalled();
    const session = await createBrowserlessPortalSession(
      shared,
      'https://payer.example/login',
      Date.now() + 90000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    const screenshotsBeforeRedirect = io.page.screenshot.mock.calls.length;
    io.page.url.mockReturnValue('https://elsewhere.example/profile');
    await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'read_failed' });
    expect(io.page.screenshot).toHaveBeenCalledTimes(screenshotsBeforeRedirect);
    await session.stop();
  });
  it('requires confirmation of a public redirect and never shares the private path or authorizes a later redirect', async () => {
    const session = await createBrowserlessPortalSession(
      { ...config, interactionOrigin: 'https://payer.example' },
      'https://payer.example/login',
      Date.now() + 90_000
    );
    let generation = 0;
    async function share(origin?: string): Promise<void> {
      const liveURLId = 'private-' + String(++generation);
      io.cdp.send.mockResolvedValueOnce({
        error: null,
        liveURL: viewer.replace('synthetic', liveURLId),
        liveURLId,
        timeout: 10_000,
      });
      await session.startHumanControl();
      io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId });
      await session.resumeAutomation(origin);
    }
    try {
      const portal = 'https://apply.example';
      io.page.url.mockReturnValue(portal + '/account?session=synthetic');
      await expect(share(portal)).rejects.toMatchObject({
        code: 'human_control',
        redirectOrigin: undefined,
      });
      await expect(share()).rejects.toMatchObject({
        code: 'human_control',
        redirectOrigin: portal,
      });
      expect(io.page.screenshot).not.toHaveBeenCalled();
      io.page.url.mockReturnValue('https://changed.example/home');
      await expect(share(portal)).rejects.toMatchObject({
        code: 'human_control',
        redirectOrigin: 'https://changed.example',
      });
      io.page.url.mockReturnValue(portal + '/draft');
      await expect(share('https://changed.example')).rejects.toMatchObject({
        code: 'human_control',
        redirectOrigin: portal,
      });
      await share(portal);
      await expect(session.inspectComputer()).resolves.toHaveProperty('image');
      io.page.url.mockReturnValue('https://payer.example/private');
      await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'read_failed' });
    } finally {
      await session.stop();
    }
  });
  it('withholds redirect suggestions for private destinations', async () => {
    const session = await createBrowserlessPortalSession(
      { ...config, interactionOrigin: 'https://payer.example' },
      'https://payer.example/login',
      Date.now() + 90_000
    );
    try {
      await session.startHumanControl();
      io.page.url.mockReturnValue('https://localhost/private');
      io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
      await expect(session.resumeAutomation()).rejects.toMatchObject({
        code: 'human_control',
        redirectOrigin: undefined,
      });
      expect(io.page.screenshot).not.toHaveBeenCalled();
    } finally {
      await session.stop();
    }
  });
  it('keeps a selected sign-in popup without credential fields private until the operator returns to the reviewed portal', async () => {
    const receipts: boolean[] = [];
    const revoked: string[] = [];
    io.cdp.send.mockImplementation(async (method, params) => {
      if (method === 'Browserless.liveURL') {
        receipts.push(z.object({ interactable: z.boolean() }).parse(params).interactable);
        const id = 'viewer-' + String(receipts.length);
        return {
          error: null,
          liveURL: config.origin + '/live/index.html?i=' + id,
          liveURLId: id,
          timeout: 10_000,
        };
      }
      if (method === 'Browserless.closeLiveURL') {
        const { liveURLId } = z.object({ liveURLId: z.string() }).parse(params);
        revoked.push(liveURLId);
        return { error: null, liveURLId };
      }
      return {};
    });
    let portalFocused = false;
    const focusRead = (operation: unknown): boolean =>
      typeof operation === 'function' && String(operation).includes('document.hasFocus()');
    io.page.evaluate.mockImplementation(
      async (operation: unknown) => focusRead(operation) && portalFocused
    );
    const popup = {
      ...io.page,
      url: vi.fn(() => 'https://signin.example/complete'),
      title: vi.fn(async () => 'Private identity title'),
      screenshot: vi.fn(),
      frames: vi.fn(() => []),
      evaluate: vi.fn(async (operation: unknown) => focusRead(operation) && !portalFocused),
      setRequestInterception: vi.fn(),
    };
    const session = await createBrowserlessPortalSession(
      { ...config, interactionOrigin: 'https://payer.example' },
      'https://payer.example/login',
      Date.now() + 90_000
    );
    try {
      const first = await session.startHumanControl();
      const opened = io.browser.on.mock.calls.find(([event]) => event === 'targetcreated')?.[1];
      if (!opened) throw new Error('Missing popup listener');
      opened({ page: async () => popup });
      io.browser.pages.mockResolvedValue([io.page, popup]);
      await vi.waitFor(() => {
        expect(popup.setRequestInterception).toHaveBeenCalled();
      });
      await expect(session.resumeAutomation()).rejects.toMatchObject({
        code: 'human_control',
        phase: 'handoff-observation',
      });
      expect(revoked).toEqual([first.liveURLId]);
      expect(receipts).toEqual([true]);
      expect(popup.screenshot).not.toHaveBeenCalled();
      expect(popup.title).not.toHaveBeenCalled();
      await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'human_control' });
      await expect(session.watch()).rejects.toMatchObject({ code: 'human_control' });
      const replacement = await session.startHumanControl();
      expect(replacement.liveURL).not.toBe(first.liveURL);
      expect(replacement.liveURLId).not.toBe(first.liveURLId);
      portalFocused = true;
      await session.resumeAutomation();
      expect(revoked).toEqual([first.liveURLId, replacement.liveURLId]);
      expect(receipts).toEqual([true, true, false]);
      const observed = await session.inspectComputer();
      expect(observed.text).toContain('Synthetic portal');
      expect(observed.text).not.toContain('Private identity title');
      expect(popup.screenshot).not.toHaveBeenCalled();
      expect(popup.title).not.toHaveBeenCalled();
    } finally {
      await session.stop();
    }
  });
  it('returns control to the original tab after a separate same-origin provider profile opens', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example/login',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    const first = await session.inspectComputer();
    const tabs = (text: string): { tabId: string; title: string; current: boolean }[] =>
      z
        .array(z.object({ tabId: z.uuid(), title: z.string(), current: z.boolean() }))
        .parse(JSON.parse(text.split('Browser tabs (untrusted titles): ')[1] ?? 'null'));
    const original = tabs(first.text).find((tab) => tab.current);
    if (!original) throw new Error('Expected initial tab');
    const popup = {
      ...io.page,
      title: vi.fn(async () => 'Fictional second practice'),
      bringToFront: vi.fn(),
      isClosed: vi.fn(() => false),
    };
    const opened = io.browser.on.mock.calls.find(([name]) => name === 'targetcreated')?.[1];
    if (typeof opened !== 'function') throw new Error('Missing popup handler');
    opened({ page: async (): Promise<typeof popup> => popup });
    io.browser.pages.mockResolvedValue([io.page, popup]);
    await vi.waitFor(async () => {
      expect(tabs((await session.inspectComputer()).text)).toContainEqual(
        expect.objectContaining({ title: 'Fictional second practice', current: true })
      );
    });
    const returned = await session.computer({ type: 'select_tab', tabId: original.tabId }, []);
    expect(tabs(returned.text)).toContainEqual({ ...original, current: true });
    popup.isClosed.mockReturnValue(true);
    expect(tabs((await session.inspectComputer()).text)).toHaveLength(1);
    await session.stop();
  });
  it('requires inspection before using a surviving portal tab and reuses its observed ID', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    const popup = {
      ...io.page,
      isClosed: vi.fn(() => false),
      title: vi.fn(async () => 'Other draft'),
      createCDPSession: vi.fn(async () => io.cdp),
    };
    io.page.isClosed.mockReturnValue(true);
    io.browser.pages.mockResolvedValue([popup]);
    await expect(session.validateComputer({ type: 'screenshot' }, [])).rejects.toMatchObject({
      code: 'invalid_action',
    });
    const fresh = await session.inspectComputer();
    expect(fresh.text).toContain('"title":"Other draft","current":true');
    expect((await session.inspectComputer()).text).toBe(fresh.text);
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    io.cdp.send.mockResolvedValueOnce({
      error: null,
      liveURL: viewer + '-new',
      liveURLId: 'synthetic-new',
      timeout: 5000,
    });
    await session.startHumanControl();
    expect(popup.createCDPSession).toHaveBeenCalled();
    await session.stop();
  });
  it('labels the captured tab if a popup opens while reading its title', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    const popup = { ...io.page, title: vi.fn(async () => 'Popup target'), bringToFront: vi.fn() };
    const opened = io.browser.on.mock.calls.find(([name]) => name === 'targetcreated')?.[1];
    if (!opened) throw new Error('Expected popup handler');
    io.page.title.mockImplementationOnce(async () => {
      opened({ page: async () => popup });
      io.browser.pages.mockResolvedValue([io.page, popup]);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      return 'Original draft';
    });
    expect((await session.inspectComputer()).text).toContain(
      '"title":"Original draft","current":true'
    );
    await expect(session.validateComputer({ type: 'screenshot' }, [])).rejects.toMatchObject({
      code: 'invalid_action',
    });
    await session.stop();
  });
  it('returns to private control after a section-qualified OTP remains at handoff', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example',
      Date.now() + 90000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    io.cdp.detach.mockRejectedValueOnce(new Error('Closed auxiliary CDP target'));
    const dom = new JSDOM('<input autocomplete="section-login ONE-TIME-CODE">');
    const input = dom.window.document.querySelector('input');
    if (!input) throw new Error('Missing fixture');
    Object.defineProperty(input, 'getClientRects', { value: () => [{}] });
    const evaluate = async <T>(routine: (selector: string) => T, selector: string): Promise<T> =>
      routine(selector);
    vi.stubGlobal('document', dom.window.document);
    try {
      io.page.frames.mockReturnValue([{ evaluate }]);
      await expect(session.resumeAutomation()).rejects.toMatchObject({
        code: 'human_control',
        phase: 'authentication',
      });
      expect(io.page.screenshot).not.toHaveBeenCalled();
      io.cdp.send.mockResolvedValueOnce({
        error: null,
        liveURL: viewer + '-replacement',
        liveURLId: 'synthetic-replacement',
        timeout: 5000,
      });
      expect((await session.startHumanControl()).liveURLId).toBe('synthetic-replacement');
    } finally {
      dom.window.close();
      vi.unstubAllGlobals();
      await session.stop();
    }
  });
  it('rejects a stale action when a popup becomes selected during asynchronous admission', async () => {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example',
      Date.now() + 90000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    const popup = { ...io.page, title: vi.fn(async () => 'Other draft'), bringToFront: vi.fn() };
    const opened = io.browser.on.mock.calls.find(([name]) => name === 'targetcreated')?.[1];
    if (!opened) throw new Error('Missing popup handler');
    io.page.bringToFront.mockImplementationOnce(async () => {
      opened({ page: async () => popup });
      io.browser.pages.mockResolvedValue([io.page, popup]);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    await expect(session.validateComputer({ type: 'screenshot' }, [])).rejects.toMatchObject({
      code: 'invalid_action',
    });
    expect((await session.inspectComputer()).text).toContain(
      '"title":"Other draft","current":true'
    );
    await session.stop();
  });
  async function observedPortalWithPopup(): Promise<{
    session: Awaited<ReturnType<typeof createBrowserlessPortalSession>>;
    openPopup: () => Promise<void>;
  }> {
    const session = await createBrowserlessPortalSession(
      config,
      'https://payer.example',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    await session.resumeAutomation();
    await session.inspectComputer();
    const popup = {
      ...io.page,
      title: vi.fn(async () => 'Fictional popup'),
      bringToFront: vi.fn(),
    };
    const opened = io.browser.on.mock.calls.find(([name]) => name === 'targetcreated')?.[1];
    if (!opened) throw new Error('Expected popup handler');
    const openPopup = async (): Promise<void> => {
      opened({ page: async () => popup });
      io.browser.pages.mockResolvedValue([io.page, popup]);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    };
    return { session, openPopup };
  }
  it('withholds a reviewed coordinate from a new same-tab provider until the model sees it', async () => {
    const { session } = await observedPortalWithPopup();
    try {
      const reviewed = await session.inspectComputer();
      const move = { type: 'move', x: 2, y: 3 };
      io.page.title.mockResolvedValue('Fictional second provider');
      io.page.screenshot.mockResolvedValue('bmV3');
      const fresh = await session.computer(move, ['Released field'], reviewed);
      expect(fresh.text).toContain('Fictional second provider');
      expect(fresh.dispatched).toBe(false);
      expect(io.page.mouse.move).not.toHaveBeenCalled();
      expect((await session.computer(move, ['Released field'], fresh)).dispatched).toBeUndefined();
      expect(io.page.mouse.move).toHaveBeenCalledOnce();
    } finally {
      await session.stop();
    }
  });
  it.each([
    'public',
    'capture-timeout',
    'unknown-timeout',
    'late-event',
    'private',
    'no-navigation',
    'unreadable',
    'dispatch-failed',
  ] as const)(
    'handles a replaced execution context after a native click (%s)',
    async (destination) => {
      const { session } = await observedPortalWithPopup();
      const contextGone = new Error(
        'Execution context was destroyed, most likely because of a navigation.'
      );
      try {
        io.page.screenshot.mockClear();
        io.page.mouse.click.mockImplementationOnce(async () => {
          const navigation = io.page.on.mock.calls.find(
            ([event]) => event === 'framenavigated'
          )?.[1];
          if (destination === 'late-event')
            io.page.waitForNavigation.mockImplementationOnce(async () =>
              navigation?.(io.page.mainFrame())
            );
          else if (destination !== 'no-navigation') navigation?.(io.page.mainFrame());
          if (destination === 'dispatch-failed') throw contextGone;
          if (destination === 'capture-timeout' || destination === 'unknown-timeout') {
            const method =
              destination === 'capture-timeout'
                ? 'Page.captureScreenshot'
                : 'Target.attachToTarget';
            io.page.screenshot.mockRejectedValueOnce(
              Object.assign(new Error(`${method} timed out.`), { name: 'ProtocolError' })
            );
          } else io.page.evaluate.mockRejectedValueOnce(contextGone);
          if (destination === 'private') io.page.evaluate.mockResolvedValue(true);
          if (destination === 'unreadable') io.page.evaluate.mockRejectedValue(contextGone);
          io.page.title.mockResolvedValue('New draft page');
        });
        const result = session.computer({ type: 'click', x: 15, y: 12, button: 'left' }, []);
        if (
          destination === 'public' ||
          destination === 'late-event' ||
          destination === 'capture-timeout'
        ) {
          expect((await result).text).toContain('New draft page');
        } else {
          await expect(result).rejects.toMatchObject({ code: 'dispatch_uncertain' });
          await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'ended' });
          if (destination === 'private') expect(io.page.screenshot).not.toHaveBeenCalled();
        }
        expect(io.page.mouse.click).toHaveBeenCalledOnce();
      } finally {
        await session.stop();
      }
    }
  );
  it('keeps the popup inspectable if it replaces the observed tab after validation and before input', async () => {
    const { session, openPopup } = await observedPortalWithPopup();
    try {
      // The first activation belongs to validation. The second is the actual dispatch path.
      io.page.bringToFront.mockResolvedValueOnce(undefined).mockImplementationOnce(openPopup);
      await expect(
        session.computer({ type: 'click', button: 'left', x: 2, y: 2 }, [])
      ).rejects.toMatchObject({
        name: 'BrowserSessionError',
        code: 'invalid_action',
        phase: 'tab-selection',
      });
      expect(io.page.mouse.click).not.toHaveBeenCalled();
      expect((await session.inspectComputer()).text).toContain(
        '"title":"Fictional popup","current":true'
      );
    } finally {
      await session.stop();
    }
  });

  it('keeps a gesture uncertain if a popup takes selection after its first native input', async () => {
    const { session, openPopup } = await observedPortalWithPopup();
    try {
      io.page.mouse.move.mockImplementationOnce(openPopup);
      await expect(
        session.computer({ type: 'scroll', x: 2, y: 2, scroll_x: 0, scroll_y: 25 }, [])
      ).rejects.toMatchObject({
        code: 'dispatch_uncertain',
        phase: 'tab-selection',
      });
      expect(io.page.mouse.move).toHaveBeenCalledOnce();
      expect(io.page.mouse.wheel).not.toHaveBeenCalled();
      await expect(session.inspectComputer()).rejects.toMatchObject({ code: 'ended' });
    } finally {
      await session.stop();
    }
  });

  it('withholds an observation when authentication remains in another frame or popup', async () => {
    const privateFrame = { evaluate: vi.fn(async () => true) };
    io.browser.pages.mockResolvedValue([
      io.page,
      { frames: (): (typeof privateFrame)[] => [privateFrame] },
    ]);
    const session = await createBrowserlessSyntheticSession(
      config,
      '<p>Public</p>',
      Date.now() + 90000
    );
    await expect(session.execute({ kind: 'inspect' })).rejects.toMatchObject({
      code: 'read_failed',
    });
    expect(io.page.locator).not.toHaveBeenCalled();
    expect(io.page.screenshot).not.toHaveBeenCalled();
    await session.stop();
  });
  it('shares concurrent DNS checks only until the lookup settles', async () => {
    await Promise.all([
      validateBrowserPortalTarget('https://payer.example/a'),
      validateBrowserPortalTarget('https://payer.example/b'),
    ]);
    expect(io.lookup).toHaveBeenCalledOnce();
    await validateBrowserPortalTarget('https://payer.example/next');
    expect(io.lookup).toHaveBeenCalledTimes(2);
  });
  it('rejects private DNS before creating a browser and sanitizes unavailable DNS', async () => {
    io.lookup.mockResolvedValue([{ address: '10.0.0.1', family: 4 }]);
    await expect(
      createBrowserlessPortalSession(config, 'https://payer.example', Date.now() + 90000)
    ).rejects.toMatchObject({ code: 'invalid_action' });
    io.lookup.mockRejectedValue(new Error('private DNS diagnostic'));
    await expect(
      createBrowserlessPortalSession(config, 'https://payer.example', Date.now() + 90000)
    ).rejects.toMatchObject({ code: 'read_failed' });
    expect(io.socketConnect).not.toHaveBeenCalled();
  });
  it.each([null, { status: (): number => 503 }])(
    'closes an unsuccessful portal opening',
    async (response) => {
      io.page.goto.mockResolvedValue(response);
      await expect(
        createBrowserlessPortalSession(config, 'https://payer.example', Date.now() + 90000)
      ).rejects.toMatchObject({ code: 'dispatch_uncertain' });
      expect(io.browser.close).toHaveBeenCalledOnce();
      expect(io.socket.close).toHaveBeenCalledOnce();
    }
  );
  it.each(['click', 'fill', 'select'] as const)(
    'blocks %s before any element operation when authentication is still visible',
    async (kind) => {
      io.page.evaluate.mockResolvedValue(true);
      const session = await createBrowserlessSyntheticSession(
        config,
        '<form></form>',
        Date.now() + 90000
      );
      await expect(
        session.execute({
          kind,
          selector: '#private',
          ...(kind === 'click' ? {} : { value: 'synthetic' }),
        })
      ).rejects.toMatchObject({ code: 'dispatch_uncertain' });
      expect(io.page.$$).not.toHaveBeenCalled();
      expect(io.element.click).not.toHaveBeenCalled();
      expect(io.element.type).not.toHaveBeenCalled();
      expect(io.element.select).not.toHaveBeenCalled();
      expect(io.page.screenshot).not.toHaveBeenCalled();
      await session.stop();
    }
  );
  it('mints initial interactive control then confirms closure before a watch-only replacement', async () => {
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    expect(io.cdp.send).toHaveBeenLastCalledWith(
      'Browserless.liveURL',
      expect.objectContaining({ interactable: true })
    );
    io.cdp.send.mockResolvedValueOnce({ error: null, liveURLId: 'synthetic' });
    expect(io.page.screenshot).not.toHaveBeenCalled();
    await session.resumeAutomation();
    expect(io.cdp.send.mock.calls.map((call) => call[0])).toEqual([
      'Browserless.liveURL',
      'Browserless.closeLiveURL',
      'Browserless.liveURL',
    ]);
    expect(io.cdp.send).toHaveBeenLastCalledWith(
      'Browserless.liveURL',
      expect.objectContaining({ interactable: false })
    );
    expect(io.page.screenshot).toHaveBeenCalledOnce();
    expect(io.cdp.send.mock.invocationCallOrder[1]).toBeLessThan(
      io.page.screenshot.mock.invocationCallOrder[0] ?? 0
    );
    expect(io.page.screenshot.mock.invocationCallOrder[0]).toBeLessThan(
      io.cdp.send.mock.invocationCallOrder[2] ?? 0
    );
    await session.stop();
  });
  it.each([
    { error: 'unknown viewer', liveURLId: 'synthetic' },
    { error: null, liveURLId: 'other' },
  ])('fails closed on a rejected or mismatched interactive revocation', async (response) => {
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await session.startHumanControl();
    io.cdp.send.mockResolvedValueOnce(response);
    await expect(session.resumeAutomation()).rejects.toMatchObject({ code: 'dispatch_uncertain' });
    expect(io.cdp.send).toHaveBeenCalledTimes(2);
    expect(io.page.screenshot).not.toHaveBeenCalled();
    await session.stop();
  });
  it('creates one owned connection, constrains synthetic content and fills without Locator retries', async () => {
    const session = await createBrowserlessSyntheticSession(
      config,
      '<input id="example">',
      Date.now() + 120_000
    );
    expect(io.socketConnect).toHaveBeenCalledTimes(1);
    const endpoint = new URL(String(io.socketConnect.mock.calls[0]?.[0]));
    expect(endpoint.origin).toBe('wss://production-sfo.browserless.io');
    expect(Number(endpoint.searchParams.get('timeout'))).toBeGreaterThan(119_000);
    expect(Number(endpoint.searchParams.get('timeout'))).toBeLessThanOrEqual(120_000);
    expect(io.page.setContent).toHaveBeenCalledWith(expect.stringContaining("form-action 'none'"));
    await expect(
      session.execute({ kind: 'fill', selector: '#example', value: 'Example' })
    ).resolves.toEqual({ text: 'Synthetic page', image: 'data:image/jpeg;base64,aW1hZ2U=' });
    expect(io.element.click).toHaveBeenCalledWith({ count: 3 });
    expect(io.element.press).toHaveBeenCalledWith('Backspace');
    expect(io.element.type).toHaveBeenCalledOnce();
    expect(io.element.dispose).toHaveBeenCalledOnce();
    await session.stop();
    expect(io.browser.close).toHaveBeenCalledOnce();
    expect(io.socket.close).toHaveBeenCalledOnce();
  });
  it.each(['click', 'select'] as const)('performs %s once', async (kind) => {
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await session.execute({
      kind,
      selector: '#test',
      ...(kind === 'select' ? { value: 'test' } : {}),
    });
    expect(kind === 'select' ? io.element.select : io.element.click).toHaveBeenCalledOnce();
    await session.stop();
  });
  it('creates a strictly watch-only same-page viewer and retains its applied lifetime', async () => {
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    const receipt = await session.watch();
    expect(receipt.liveURL).toBe(viewer);
    expect(receipt.notAfter).toBeLessThanOrEqual(Date.now() + 10_000);
    expect(io.cdp.send).toHaveBeenCalledWith(
      'Browserless.liveURL',
      expect.objectContaining({ interactable: false, resizable: true, showBrowserInterface: true })
    );
    expect(io.cdp.detach).toHaveBeenCalledOnce();
    await session.stop();
  });
  it.each([
    'https://evil.example/live/index.html?i=synthetic',
    'https://production-sfo.browserless.io/e/route/account?i=synthetic',
    'https://production-sfo.browserless.io/e/route%2Fother/live/index.html?i=synthetic',
    'https://production-sfo.browserless.io/e/route/other/live/index.html?i=synthetic',
    `${viewer}&token=secret`,
    `${viewer}&i=duplicate`,
    `${viewer}#fragment`,
    'https://user@production-sfo.browserless.io/live/index.html?i=synthetic',
    `${viewer}&secret=synthetic-private-token`,
    `${viewer}&secret=synthetic%2Dprivate%2Dtoken`,
    'https://production-sfo.browserless.io/account?i=synthetic',
  ])('withholds invalid or credential-bearing viewer routing', async (url) => {
    io.cdp.send.mockResolvedValue({
      error: null,
      liveURL: url,
      liveURLId: 'synthetic',
      timeout: 1000,
    });
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await expect(session.watch()).rejects.toMatchObject({ code: 'dispatch_uncertain' });
    await session.stop();
  });
  it('preserves the cloud-returned opaque route rather than constructing a root URL', async () => {
    const routed =
      'https://production-sfo.browserless.io/e/synthetic-route/live/index.html?i=synthetic&t=10000&showBrowserInterface=true';
    io.cdp.send.mockResolvedValue({
      error: null,
      liveURL: routed,
      liveURLId: 'synthetic',
      timeout: 10000,
    });
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90000
    );
    expect((await session.watch()).liveURL).toBe(routed);
    await session.stop();
  });
  it.each([
    { error: 'provider private error' },
    { error: null, liveURL: viewer, liveURLId: 'synthetic', timeout: 999_999 },
  ])('rejects provider failure or an extended viewer deadline', async (value) => {
    io.cdp.send.mockResolvedValue(value);
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await expect(session.watch()).rejects.toMatchObject({ code: 'dispatch_uncertain' });
    await session.stop();
  });
  it('disposes ambiguous matches without acting', async () => {
    io.page.$$.mockResolvedValue([io.element, io.element]);
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await expect(session.execute({ kind: 'click', selector: 'button' })).rejects.toMatchObject({
      code: 'dispatch_uncertain',
    });
    expect(io.element.click).not.toHaveBeenCalled();
    expect(io.element.dispose).toHaveBeenCalledTimes(2);
    await session.stop();
  });
  it('bounds image output', async () => {
    io.page.screenshot.mockResolvedValue('x'.repeat(3_500_001));
    const session = await createBrowserlessSyntheticSession(
      config,
      '<form></form>',
      Date.now() + 90_000
    );
    await expect(session.execute({ kind: 'inspect' })).rejects.toMatchObject({
      code: 'read_failed',
    });
    await session.stop();
  });
  it.each([
    { ...config, origin: 'https://evil.example' },
    { ...config, token: '' },
  ])('rejects unconfigured routing before connecting', async (value) => {
    await expect(
      createBrowserlessSyntheticSession(value, '<form></form>', Date.now() + 90_000)
    ).rejects.toMatchObject({ code: 'invalid_action' });
    expect(io.socketConnect).not.toHaveBeenCalled();
  });
  it('rejects elapsed or invalid content before connecting', async () => {
    await expect(
      createBrowserlessSyntheticSession(config, '<form></form>', Date.now() - 1)
    ).rejects.toMatchObject({ code: 'ended' });
    await expect(createBrowserlessSyntheticSession(config, '', Infinity)).rejects.toMatchObject({
      code: 'invalid_action',
    });
    expect(io.socketConnect).not.toHaveBeenCalled();
  });
  it('settles a failed initialization and hides provider error details', async () => {
    io.page.setContent.mockRejectedValue(new Error('private diagnostic with token'));
    io.browser.close.mockRejectedValue(new Error('private close error'));
    await expect(
      createBrowserlessSyntheticSession(config, '<form></form>', Date.now() + 90_000)
    ).rejects.toThrow('Browser session: dispatch_uncertain');
    expect(io.socket.close).toHaveBeenCalledOnce();
  });
  it('settles the owned socket when Puppeteer initialization fails', async () => {
    io.connect.mockRejectedValue(new Error('private'));
    await expect(
      createBrowserlessSyntheticSession(config, '<form></form>', Date.now() + 90_000)
    ).rejects.toMatchObject({ code: 'dispatch_uncertain' });
    expect(io.socket.close).toHaveBeenCalledOnce();
  });
});
