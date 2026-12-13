(() => {
  const t = globalThis.igdlI18n.t;
  class RequestError extends Error {
    constructor(message, status = 0) {
      super(message);
      this.status = status;
    }
  }

  function temporaryStatus(status) {
    return status === 408 || [500, 502, 503, 504].includes(status);
  }

  function wait(signal, delay) {
    return new Promise((resolve, reject) => {
      signal?.throwIfAborted();
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", cancel);
        resolve();
      }, delay);
      function cancel() {
        clearTimeout(timer);
        reject(signal.reason);
      }
      signal?.addEventListener("abort", cancel, {once: true});
    });
  }

  async function retryRequest(signal, request) {
    const delays = [0, 500, 1000];
    for (const [index, delay] of delays.entries()) {
      if (delay) await wait(signal, delay);
      signal?.throwIfAborted();
      try {
        return await request();
      } catch (error) {
        signal?.throwIfAborted();
        const network = error instanceof TypeError || error.name === "TimeoutError";
        if (!network && !(error instanceof RequestError && temporaryStatus(error.status))) throw error;
        if (index === delays.length - 1) {
          if (!network) throw error;
          throw new RequestError(error.name === "TimeoutError" ? t("serverTimeout")
            : t("connectionLost"));
        }
      }
    }
  }

  function fetchText(url, options, timeout, accept) {
    return retryRequest(options.signal, async () => {
      const timer = AbortSignal.timeout(timeout);
      const response = await fetch(url, {...options, signal: options.signal ? AbortSignal.any([options.signal, timer]) : timer});
      if (temporaryStatus(response.status)) throw new RequestError(t("serverError", [String(response.status)]), response.status);
      const text = response.ok && (!accept || response.headers.get("content-type")?.includes(accept))
        ? await response.text() : null;
      return {response, text};
    });
  }

  globalThis.igdlTransport = Object.freeze({RequestError, temporaryStatus, retryRequest, fetchText, wait});
})();
