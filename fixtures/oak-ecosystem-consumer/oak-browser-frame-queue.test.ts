import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOakBrowserFrameQueueV1 } from './oak-browser-frame-queue.js';

function setup() {
  vi.useFakeTimers();
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 0x9117,
    ALREADY_SIGNALED: 0x911A,
    TIMEOUT_EXPIRED: 0x911B,
    CONDITION_SATISFIED: 0x911C,
    WAIT_FAILED: 0x911D,
    fenceSync: vi.fn((): WebGLSync | null => ({})),
    flush: vi.fn(),
    clientWaitSync: vi.fn(() => 0x911B),
    deleteSync: vi.fn(),
  } as const;
  const request = vi.fn();
  const fail = vi.fn();
  const queue = createOakBrowserFrameQueueV1(gl, request, fail);
  return { gl, request, fail, queue, now };
}

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('oak browser frame queue', () => {
  it('waits even for the first draw and re-arms once for either completion status', async () => {
    const { gl, request, fail, queue } = setup();
    queue.afterDraw();
    expect(request).not.toHaveBeenCalled();
    const oldest = gl.fenceSync.mock.results[0]!.value;
    const drawn = queue.whenDrawn();
    vi.advanceTimersToNextTimer();
    expect(gl.clientWaitSync).toHaveBeenCalledWith(oldest, 0, 0);
    expect(request).not.toHaveBeenCalled();
    gl.clientWaitSync.mockReturnValueOnce(gl.CONDITION_SATISFIED);
    vi.advanceTimersToNextTimer();
    await drawn;
    expect(request).toHaveBeenCalledTimes(1);
    expect(gl.deleteSync).toHaveBeenCalledWith(oldest);
    gl.clientWaitSync.mockReturnValueOnce(gl.ALREADY_SIGNALED);
    queue.afterDraw();
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledTimes(2);
    expect(gl.flush).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
    expect(fail).not.toHaveBeenCalled();
    queue.dispose();
    expect(gl.deleteSync).toHaveBeenCalledTimes(2);
  });

  it('releases manual callers before resuming slow background draws', async () => {
    const { gl, request, queue, now } = setup();
    queue.afterDraw();
    const drawn = queue.whenDrawn();
    now.mockReturnValue(120);
    gl.clientWaitSync.mockReturnValueOnce(gl.ALREADY_SIGNALED);
    vi.advanceTimersToNextTimer();
    await drawn;
    expect(request).not.toHaveBeenCalled();
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledOnce();
    queue.dispose();
  });

  it('a newer command supersedes outstanding work and prioritises pending presentation', async () => {
    const { gl, request, queue, now } = setup();
    queue.afterDraw();
    const first = queue.whenDrawn();
    queue.afterDraw(true);
    const last = queue.whenDrawn();
    expect(vi.getTimerCount()).toBe(1);
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
    now.mockReturnValue(150);
    gl.clientWaitSync.mockReturnValueOnce(gl.CONDITION_SATISFIED);
    vi.advanceTimersToNextTimer();
    await Promise.all([first, last]);
    expect(gl.clientWaitSync).toHaveBeenCalledWith(gl.fenceSync.mock.results[1]!.value, 0, 0);
    expect(gl.deleteSync).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenCalledOnce();
    queue.dispose();
  });

  it('coalesces view input and gives it priority without bypassing the pending draw', () => {
    const { gl, request, queue, now } = setup();
    queue.afterDraw();
    queue.requestViewUpdate();
    queue.requestViewUpdate();
    expect(request).not.toHaveBeenCalled();
    now.mockReturnValue(120);
    gl.clientWaitSync.mockReturnValueOnce(gl.ALREADY_SIGNALED);
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledOnce();
    queue.afterDraw();
    now.mockReturnValue(240);
    gl.clientWaitSync.mockReturnValueOnce(gl.ALREADY_SIGNALED);
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledOnce();
    queue.requestViewUpdate();
    queue.requestViewUpdate();
    vi.runAllTimers();
    expect(request).toHaveBeenCalledTimes(2);
    queue.dispose();
  });

  it('cancels pending work and releases both fences on repeated teardown', async () => {
    const { gl, request, queue } = setup();
    queue.afterDraw();
    queue.afterDraw();
    const waiting = queue.whenDrawn();
    queue.dispose();
    queue.dispose();
    await expect(waiting).rejects.toThrow(/disposed/);
    expect(vi.getTimerCount()).toBe(0);
    expect(gl.deleteSync).toHaveBeenCalledTimes(2);
    expect(request).not.toHaveBeenCalled();
  });

  for (const fault of ['allocation', 'wait']) {
    it('surfaces ' + fault + ' failure and rejects outstanding work', async () => {
      const { gl, request, queue, fail } = setup();
      queue.afterDraw();
      const waiting = queue.whenDrawn();
      if (fault === 'allocation') {
        gl.fenceSync.mockReturnValueOnce(null);
        queue.afterDraw();
      } else {
        gl.clientWaitSync.mockReturnValueOnce(gl.WAIT_FAILED);
        vi.advanceTimersToNextTimer();
      }
      await expect(waiting).rejects.toThrow(/WebGL/);
      expect(fail).toHaveBeenCalledWith(expect.any(Error));
      expect(request).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
      queue.dispose();
      expect(gl.deleteSync).toHaveBeenCalledTimes(1);
    });
  }
});
