/**
 * Tìm kiếm đệ quy xem một field có tồn tại ở bất kỳ vị trí nào trong JSON không.
 * Sử dụng khi path KHÔNG bắt đầu bằng "$.".
 */
export function fieldExistsRecursively(obj: unknown, fieldName: string): boolean {
  if (obj === null || typeof obj !== 'object') {
    return false;
  }

  if (Array.isArray(obj)) {
    return obj.some((item) => fieldExistsRecursively(item, fieldName));
  }

  const record = obj as Record<string, unknown>;

  if (Object.prototype.hasOwnProperty.call(record, fieldName)) {
    return true;
  }

  return Object.values(record).some((value) => fieldExistsRecursively(value, fieldName));
}
