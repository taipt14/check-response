import { MappingService } from '../services/MappingService';
import { ResponseCheckerService } from '../services/ResponseCheckerService';
import { LogService } from '../services/LogService';
import { LogRecord } from '../models/LogRecord';
import { formatTimestamp } from '../utils/DateUtil';

const mappingService = new MappingService();
const checkerService = new ResponseCheckerService();
const logService = new LogService();

// Load mapping khi service worker khởi động
mappingService.load();

interface ApiResponsePayload {
  url: string;
  body: unknown;
}

chrome.runtime.onMessage.addListener(
  (
    message: { type: string; payload?: ApiResponsePayload },
    _sender,
    sendResponse
  ) => {
    if (message.type === 'API_RESPONSE' && message.payload) {
      handleApiResponse(message.payload)
        .then(() => sendResponse({ ok: true }))
        .catch((e) => {
          console.error('[Background] handleApiResponse error:', e);
          sendResponse({ ok: false });
        });
      return true; // giữ message channel mở cho async response
    }

    if (message.type === 'GET_LOGS') {
      logService
        .getAll()
        .then((logs) => sendResponse({ logs }))
        .catch(() => sendResponse({ logs: [] }));
      return true;
    }

    if (message.type === 'CLEAR_LOGS') {
      logService
        .clear()
        .then(() => sendResponse({ ok: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }

    if (message.type === 'RELOAD_MAPPING') {
      mappingService
        .reload()
        .then(() => sendResponse({ ok: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }

    return false;
  }
);

async function handleApiResponse(payload: ApiResponsePayload): Promise<void> {
  const found = mappingService.findMapping(payload.url);
  if (!found) return;

  const { mapping } = found;
  const timestamp = formatTimestamp();

  for (const rule of mapping.mappings) {
    try {
      const result = checkerService.check(payload.body, rule);
      const record: LogRecord = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
        timestamp,
        apiUrl: payload.url,
        description: mapping.description,
        ...result,
      };
      await logService.save(record);
      console.log(
        `[Background] ${result.status} | ${payload.url} | old:${rule.oldPath} new:${rule.newPath}`
      );
    } catch (e) {
      console.error('[Background] Error checking rule:', rule, e);
    }
  }
}
