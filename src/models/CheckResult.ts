export interface CheckResult {
  oldPath: string;
  newPath: string;
  oldExists: boolean;
  newExists: boolean;
  status: 'PASS' | 'FAIL';
  reason: string;
}
