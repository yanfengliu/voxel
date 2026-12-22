type DrawContext = Pick<WebGL2RenderingContext,
  'fenceSync' | 'clientWaitSync' | 'flush' | 'deleteSync'
  | 'SYNC_GPU_COMMANDS_COMPLETE' | 'TIMEOUT_EXPIRED'
  | 'CONDITION_SATISFIED' | 'ALREADY_SIGNALED'>;

// SwiftShader can take longer than a display interval to finish an oak frame. Allow one draw
// behind the current one. If both are outstanding, yield to input and the GPU before requesting
// the next native animation frame. Every delivered frame still draws and supplies its own timestamp.
export function createOakBrowserFrameQueueV1(
  gl: DrawContext,
  requestFrame: () => void,
  fail: (error: Error) => void,
) {
  const pending: WebGLSync[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const check = (): void => {
    timer = undefined;
    const oldest = pending[0]!;
    const status = gl.clientWaitSync(oldest, 0, 0);
    if (status === gl.TIMEOUT_EXPIRED) {
      timer = setTimeout(check, 0);
      return;
    }
    if (status !== gl.ALREADY_SIGNALED && status !== gl.CONDITION_SATISFIED) {
      fail(new Error('Could not wait for the oak WebGL frame to finish.'));
      return;
    }
    gl.deleteSync(oldest);
    pending.shift();
    requestFrame();
  };

  return {
    afterDraw(): void {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence === null) {
        fail(new Error('Could not create an oak WebGL frame fence.'));
        return;
      }
      pending.push(fence);
      gl.flush();
      if (pending.length === 1) requestFrame();
      else check();
    },
    dispose(): void {
      clearTimeout(timer);
      for (const fence of pending) gl.deleteSync(fence);
      pending.length = 0;
    },
  };
}
