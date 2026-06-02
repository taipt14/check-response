import { LogRecord } from '../models/LogRecord';

export class CsvExportService {
  toCsv(logs: LogRecord[]): string {
    const header =
      'Timestamp,ApiUrl,Description,OldPath,NewPath,OldExists,NewExists,Status,Reason';

    const rows = logs.map((log) =>
      [
        log.timestamp,
        log.apiUrl,
        log.description,
        log.oldPath,
        log.newPath,
        String(log.oldExists),
        String(log.newExists),
        log.status,
        log.reason,
      ]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(',')
    );

    return [header, ...rows].join('\n');
  }
}
