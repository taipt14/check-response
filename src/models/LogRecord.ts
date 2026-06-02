export interface LogRecord {
  id: string;
  timestamp: string;
  apiUrl: string;
  description: string;
  oldPath: string;
  newPath: string;
  oldExists: boolean;
  newExists: boolean;
  status: 'PASS' | 'FAIL';
  reason: string;
}
