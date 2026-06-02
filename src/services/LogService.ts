import { LogRecord } from '../models/LogRecord';

const STORAGE_KEY = 'api_checker_logs';
const MAX_LOGS = 1000;

export class LogService {
  async save(record: LogRecord): Promise<void> {
    const logs = await this.getAll();
    logs.unshift(record);
    if (logs.length > MAX_LOGS) {
      logs.splice(MAX_LOGS);
    }
    await chrome.storage.local.set({ [STORAGE_KEY]: logs });
  }

  async getAll(): Promise<LogRecord[]> {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return (result[STORAGE_KEY] as LogRecord[]) || [];
  }

  async clear(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEY);
  }
}
