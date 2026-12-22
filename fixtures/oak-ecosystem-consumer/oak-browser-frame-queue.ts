import { OAK_BROWSER_FIXED_FRAME_MS_V1 } from './oak-browser-frame-clock.js';

type DrawContext = Pick<WebGL2RenderingContext,
  'fenceSync' | 'clientWaitSync' | 'flush' | 'deleteSync'
  | 'SYNC_GPU_COMMANDS_COMPLETE' | 'TIMEOUT_EXPIRED'
  | 'CONDITION_SATISFIED' | 'ALREADY_SIGNALED'>;

// On software WebGL the GPU can take many display intervals to draw one tree.
// Pace background animation by completed draws, leaving time for input when
// overloaded. Manual commands may draw immediately. The newest fence covers
// all earlier work on this context, including any superseded manual draw.
export function createOakBrowserFrameQueueV1(
  gl: DrawContext,
  requestFrame: () => void,
  fail: (error: Error) => void,
) {
  let pending: WebGLSync | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped: Error | undefined;
  let viewRequested = false;
  const resume = (): void => {
    timer = undefined;
    viewRequested = false;
    requestFrame();
  };
  const waiters: { resolve: () => void; reject: (error: Error) => void }[] = [];

  const stop = (error: Error): void => {
    if (stopped) return;
    stopped = error;
    clearTimeout(timer);
    if (pending !== null) gl.deleteSync(pending);
    pending = null;
    for (const waiter of waiters.splice(0)) waiter.reject(error);
  };

  const abort = (error: Error): void => {
    stop(error);
    fail(error);
  };

  return {
    afterDraw(urgent = false): void {
      if (stopped) return;
      clearTimeout(timer);
      if (pending !== null) gl.deleteSync(pending);
      pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (pending === null) {
        abort(new Error('Could not create an oak WebGL frame fence.'));
        return;
      }
      const submitted = performance.now();
      gl.flush();
      const check = (): void => {
        if (pending === null) return;
        const status = gl.clientWaitSync(pending, 0, 0);
        if (status === gl.TIMEOUT_EXPIRED) {
          timer = setTimeout(check, OAK_BROWSER_FIXED_FRAME_MS_V1);
          return;
        }
        if (status !== gl.ALREADY_SIGNALED && status !== gl.CONDITION_SATISFIED) {
          abort(new Error('Could not wait for the oak WebGL frame to finish.'));
          return;
        }
        gl.deleteSync(pending);
        pending = null;
        for (const waiter of waiters.splice(0)) waiter.resolve();
        // Only paused, idle animation yields extra time to input and compositing.
        // Cap recovery at the FPS readout's 250 ms publication interval.
        const overrun = performance.now() - submitted - OAK_BROWSER_FIXED_FRAME_MS_V1;
        if (urgent || viewRequested || overrun <= 0) resume();
        else timer = setTimeout(resume, Math.min(250, overrun * 2));
      };
      timer = setTimeout(check, 0);
    },
    requestViewUpdate(): void {
      if (stopped) return;
      if (pending !== null) viewRequested = true;
      else if (timer !== undefined) {
        clearTimeout(timer);
        resume();
      }
    },
    whenDrawn(): Promise<void> {
      if (stopped) return Promise.reject(stopped);
      if (pending === null) return Promise.resolve();
      return new Promise<void>((resolve, reject) => { waiters.push({ resolve, reject }); });
    },
    dispose(): void {
      stop(new Error('The oak WebGL frame queue was disposed.'));
    },
  };
}
