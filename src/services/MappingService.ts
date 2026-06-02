import { ApiMapping, MappingConfig } from '../models/Mapping';

export class MappingService {
  private config: MappingConfig = {};
  private loaded = false;

  async load(): Promise<void> {
    try {
      const url = chrome.runtime.getURL('config/mapping.json');
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.config = (await response.json()) as MappingConfig;
      this.loaded = true;
      console.log('[MappingService] Loaded', Object.keys(this.config).length, 'patterns');
    } catch (e) {
      console.error('[MappingService] Failed to load mapping:', e);
    }
  }

  /**
   * Tìm ApiMapping phù hợp với apiUrl.
   * So khớp bằng cách kiểm tra url có chứa pattern không.
   */
  findMapping(apiUrl: string): { pattern: string; mapping: ApiMapping } | null {
    for (const [pattern, mapping] of Object.entries(this.config)) {
      if (apiUrl.includes(pattern)) {
        return { pattern, mapping };
      }
    }
    return null;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  /** Reload mapping (dùng khi người dùng cập nhật file mapping) */
  async reload(): Promise<void> {
    this.loaded = false;
    this.config = {};
    await this.load();
  }
}
