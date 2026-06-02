/**
 * Chạy trong ISOLATED world — có quyền truy cập chrome.runtime API.
 * Lắng nghe message từ interceptor.ts (MAIN world) và chuyển tiếp đến background.
 */
export {};

const INTERCEPTOR_SOURCE = 'API_CHECKER_INTERCEPTOR';

interface InterceptorMessage {
  source: string;
  url: string;
  body: unknown;
}

window.addEventListener('message', (event: MessageEvent<InterceptorMessage>) => {
  // Chỉ nhận message từ cùng cửa sổ
  if (event.source !== window) return;
  if (!event.data || event.data.source !== INTERCEPTOR_SOURCE) return;

  const { url, body } = event.data;

  chrome.runtime
    .sendMessage({
      type: 'API_RESPONSE',
      payload: { url, body },
    })
    .catch(() => {
      // Extension context có thể bị invalidated (ví dụ: reload extension)
    });
});
