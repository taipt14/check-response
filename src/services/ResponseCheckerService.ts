import { CheckResult } from '../models/CheckResult';
import { MappingRule } from '../models/MappingRule';
import { jsonPathExists } from '../utils/JsonPathUtil';
import { fieldExistsRecursively } from '../utils/RecursiveFieldFinder';

export class ResponseCheckerService {
  /**
   * Kiểm tra một rule mapping trên response body.
   *
   * PASS: oldPath không tồn tại VÀ newPath tồn tại
   * FAIL: oldPath tồn tại HOẶC newPath không tồn tại
   */
  check(responseBody: unknown, rule: MappingRule): CheckResult {
    const oldExists = this.pathExists(responseBody, rule.oldPath);
    const newExists = this.pathExists(responseBody, rule.newPath);

    const pass = !oldExists && newExists;

    let reason: string;
    if (!oldExists && newExists) {
      reason = 'Old field removed, new field exists';
    } else if (oldExists && newExists) {
      reason = 'Old field still exists';
    } else if (oldExists && !newExists) {
      reason = 'Old field still exists, new field not found';
    } else {
      reason = 'New field not found';
    }

    return {
      oldPath: rule.oldPath,
      newPath: rule.newPath,
      oldExists,
      newExists,
      status: pass ? 'PASS' : 'FAIL',
      reason,
    };
  }

  private pathExists(obj: unknown, path: string): boolean {
    if (path.startsWith('$.')) {
      return jsonPathExists(obj, path);
    }
    return fieldExistsRecursively(obj, path);
  }
}
