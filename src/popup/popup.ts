import { LogRecord } from '../models/LogRecord';
import { CsvExportService } from '../services/CsvExportService';

const csvService = new CsvExportService();

let allLogs: LogRecord[] = [];
let currentFilter: 'ALL' | 'PASS' | 'FAIL' = 'ALL';
let urlFilter = '';

// ─── Load & Render ────────────────────────────────────────────────────────────

async function loadLogs(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_LOGS' });
    allLogs = (response?.logs as LogRecord[]) || [];
  } catch {
    allLogs = [];
  }
  render();
}

function render(): void {
  const filtered = allLogs.filter((log) => {
    if (currentFilter !== 'ALL' && log.status !== currentFilter) return false;
    if (urlFilter && !log.apiUrl.toLowerCase().includes(urlFilter.toLowerCase())) return false;
    return true;
  });

  renderStats();
  renderTopFail();
  renderLogs(filtered);
}

function renderStats(): void {
  const pass = allLogs.filter((l) => l.status === 'PASS').length;
  const fail = allLogs.filter((l) => l.status === 'FAIL').length;
  setText('stat-total', String(allLogs.length));
  setText('stat-pass', String(pass));
  setText('stat-fail', String(fail));
}

function renderTopFail(): void {
  const failCounts: Record<string, number> = {};
  allLogs
    .filter((l) => l.status === 'FAIL')
    .forEach((l) => {
      failCounts[l.apiUrl] = (failCounts[l.apiUrl] || 0) + 1;
    });

  const topFails = Object.entries(failCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topList = document.getElementById('top-fail-list')!;
  if (topFails.length === 0) {
    topList.innerHTML = '<li class="empty">Không có API bị FAIL</li>';
    return;
  }

  topList.innerHTML = topFails
    .map(
      ([url, count]) =>
        `<li>
          <span class="url" title="${escapeHtml(url)}">${escapeHtml(url)}</span>
          <span class="count fail">${count}</span>
        </li>`
    )
    .join('');
}

function renderLogs(logs: LogRecord[]): void {
  const container = document.getElementById('log-container')!;

  if (logs.length === 0) {
    container.innerHTML = '<div class="empty-message">Không có log nào</div>';
    return;
  }

  // Hiển thị tối đa 100 log gần nhất
  container.innerHTML = logs.slice(0, 100).map(renderLogItem).join('');
}

function renderLogItem(log: LogRecord): string {
  const oldExistsIcon = log.oldExists ? '<span class="exists">✓ tồn tại</span>' : '<span class="not-exists">✗ không có</span>';
  const newExistsIcon = log.newExists ? '<span class="exists">✓ tồn tại</span>' : '<span class="not-exists">✗ không có</span>';

  return `
    <div class="log-item ${log.status.toLowerCase()}">
      <div class="log-header">
        <span class="badge ${log.status.toLowerCase()}">${log.status}</span>
        <span class="log-url" title="${escapeHtml(log.apiUrl)}">${escapeHtml(log.apiUrl)}</span>
        <span class="log-time">${escapeHtml(log.timestamp)}</span>
      </div>
      <div class="log-desc">${escapeHtml(log.description)}</div>
      <div class="log-paths">
        <div>Old: <code>${escapeHtml(log.oldPath)}</code> → ${oldExistsIcon}</div>
        <div>New: <code>${escapeHtml(log.newPath)}</code> → ${newExistsIcon}</div>
      </div>
      <div class="log-reason">${escapeHtml(log.reason)}</div>
    </div>
  `;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function setText(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Event listeners ──────────────────────────────────────────────────────────

document.querySelectorAll('.btn-filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-filter').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = (btn as HTMLElement).dataset['filter'] as 'ALL' | 'PASS' | 'FAIL';
    render();
  });
});

document.getElementById('filter-url')!.addEventListener('input', (e) => {
  urlFilter = (e.target as HTMLInputElement).value;
  render();
});

document.getElementById('btn-export')!.addEventListener('click', () => {
  if (allLogs.length === 0) {
    alert('Không có log để export.');
    return;
  }
  const csv = csvService.toCsv(allLogs);
  // BOM để Excel đọc đúng UTF-8
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `api-check-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('btn-clear')!.addEventListener('click', async () => {
  if (!confirm('Xóa toàn bộ log? Hành động này không thể hoàn tác.')) return;
  await chrome.runtime.sendMessage({ type: 'CLEAR_LOGS' });
  await loadLogs();
});

document.getElementById('btn-reload')!.addEventListener('click', async () => {
  const btn = document.getElementById('btn-reload') as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = 'Đang tải...';
  try {
    await chrome.runtime.sendMessage({ type: 'RELOAD_MAPPING' });
    btn.textContent = '✓ Đã tải lại';
    setTimeout(() => {
      btn.textContent = 'Tải lại Mapping';
      btn.disabled = false;
    }, 1500);
  } catch {
    btn.textContent = 'Lỗi!';
    btn.disabled = false;
  }
});

// ─── Init ─────────────────────────────────────────────────────────────────────

loadLogs();
