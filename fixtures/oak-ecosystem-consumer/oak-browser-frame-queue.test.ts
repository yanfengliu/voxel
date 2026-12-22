import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOakBrowserFrameQueueV1 } from './oak-browser-frame-queue.js';

function setup() {
  vi.useFakeTimers();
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
  return { gl, request, fail, queue };
}

afterEach(() => { vi.useRealTimers(); });

describe('oak browser frame queue', () => {
  it('allows two submissions, then yields until the oldest draw completes', () => {
    const { gl, request, fail, queue } = setup();
    queue.afterDraw();
    expect(request).toHaveBeenCalledTimes(1);
    queue.afterDraw();
    const oldest = gl.fenceSync.mock.results[0]!.value;
    expect(gl.flush).toHaveBeenCalledTimes(2);
    expect(gl.clientWaitSync).toHaveBeenCalledWith(oldest, 0, 0);
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledTimes(1);
    gl.clientWaitSync.mockReturnValueOnce(gl.CONDITION_SATISFIED);
    vi.advanceTimersToNextTimer();
    expect(request).toHaveBeenCalledTimes(2);
    expect(gl.deleteSync).toHaveBeenCalledWith(oldest);
    gl.clientWaitSync.mockReturnValueOnce(gl.ALREADY_SIGNALED);
    queue.afterDraw();
    expect(request).toHaveBeenCalledTimes(3);
    expect(vi.getTimerCount()).toBe(0);
    expect(fail).not.toHaveBeenCalled();
    queue.dispose();
    expect(gl.deleteSync).toHaveBeenCalledTimes(3);
  });

  it('cancels the pending check and releases both fences on teardown', () => {
    const { gl, request, queue } = setup();
    queue.afterDraw();
    queue.afterDraw();
    queue.dispose();
    queue.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(gl.deleteSync).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('reports fence allocation failure and leaves the preceding fence for disposal', () => {
    const { gl, request, queue, fail } = setup();
    queue.afterDraw();
    gl.fenceSync.mockReturnValueOnce(null);
    queue.afterDraw();
    expect(fail).toHaveBeenCalledWith(expect.any(Error));
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    queue.dispose();
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
  });

  it('surfaces a failed GPU wait without scheduling another frame', () => {
    const { gl, request, queue, fail } = setup();
    queue.afterDraw();
    queue.afterDraw();
    gl.clientWaitSync.mockReturnValueOnce(gl.WAIT_FAILED);
    vi.advanceTimersToNextTimer();
    expect(fail).toHaveBeenCalledWith(expect.any(Error));
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    queue.dispose();
    expect(gl.deleteSync).toHaveBeenCalledTimes(2);
  });
});
