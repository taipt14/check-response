/**
 * Xử lý JSONPath đơn giản, hỗ trợ:
 *   $.field
 *   $.field.nested
 *   $.data[*].field
 *   $.data[*].person.name
 */

type KeySegment = { type: 'key'; key: string };
type WildcardSegment = { type: 'wildcard' };
type PathSegment = KeySegment | WildcardSegment;

function parsePath(path: string): PathSegment[] | null {
  if (!path.startsWith('$.')) return null;

  const rest = path.slice(2);
  if (!rest) return [];

  const segments: PathSegment[] = [];
  const parts = rest.split('.');

  for (const part of parts) {
    if (!part) return null;

    if (part.endsWith('[*]')) {
      const key = part.slice(0, -3);
      if (key) {
        segments.push({ type: 'key', key });
      }
      segments.push({ type: 'wildcard' });
    } else {
      segments.push({ type: 'key', key: part });
    }
  }

  return segments;
}

function evaluate(obj: unknown, segments: PathSegment[]): unknown[] {
  if (segments.length === 0) {
    return [obj];
  }

  const [head, ...rest] = segments;

  if (head.type === 'key') {
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
      return [];
    }
    const record = obj as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, head.key)) {
      return [];
    }
    return evaluate(record[head.key], rest);
  }

  // wildcard: obj phải là array
  if (!Array.isArray(obj)) {
    return [];
  }
  return obj.flatMap((item) => evaluate(item, rest));
}

/**
 * Kiểm tra xem path JSONPath có tồn tại trong obj không.
 * Trả về true nếu path resolve được ít nhất một giá trị.
 */
export function jsonPathExists(obj: unknown, path: string): boolean {
  try {
    const segments = parsePath(path);
    if (!segments) return false;
    const results = evaluate(obj, segments);
    return results.length > 0;
  } catch {
    return false;
  }
}
