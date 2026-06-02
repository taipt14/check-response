/**
 * Chạy trong MAIN world — có quyền truy cập trực tiếp vào fetch/XHR của trang.
 * Gửi dữ liệu intercepted qua window.postMessage đến content.ts (ISOLATED world).
 */
export {};

const INTERCEPTOR_SOURCE = 'API_CHECKER_INTERCEPTOR';

// ─── Intercept fetch ──────────────────────────────────────────────────────────

const originalFetch = window.fetch.bind(window);

window.fetch = async function (...args: Parameters<typeof fetch>): Promise<Response> {
  const response = await originalFetch(...args);

  try {
    const url =
      typeof args[0] === 'string'
        ? args[0]
        : args[0] instanceof URL
        ? args[0].href
        : (args[0] as Request).url;

    const clone = response.clone();
    const contentType = clone.headers.get('content-type') || '';

    if (contentType.includes('application/json') || contentType.includes('text/')) {
      clone
        .text()
        .then((text) => {
          try {
            const body = JSON.parse(text) as unknown;
            window.postMessage({ source: INTERCEPTOR_SOURCE, url, body }, '*');
          } catch {
            // Response không phải JSON, bỏ qua
          }
        })
        .catch(() => {
          // Ignore read errors
        });
    }
  } catch {
    // Không làm crash fetch của trang
  }

  return response;
};

// ─── Intercept XMLHttpRequest ─────────────────────────────────────────────────

const OriginalXHR = window.XMLHttpRequest;

class InterceptedXHR extends OriginalXHR {
  private _xhrUrl = '';

  open(method: string, url: string | URL, async = true, user?: string | null, password?: string | null): void {
    this._xhrUrl = url instanceof URL ? url.href : url;
    super.open(method, url as string, async, user ?? null, password ?? null);
  }

  send(body?: Document | XMLHttpRequestBodyInit | null): void {
    this.addEventListener('load', () => {
      try {
        if (!this.responseText) return;
        const parsed = JSON.parse(this.responseText) as unknown;
        window.postMessage(
          { source: INTERCEPTOR_SOURCE, url: this._xhrUrl, body: parsed },
          '*'
        );
      } catch {
        // Response không phải JSON, bỏ qua
      }
    });

    super.send(body);
  }
}

window.XMLHttpRequest = InterceptedXHR as typeof XMLHttpRequest;
