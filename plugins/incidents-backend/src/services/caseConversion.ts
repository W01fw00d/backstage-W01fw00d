export function toSnakeCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

export function toCamelCase(value: string): string {
  return value.replace(/_([a-z0-9])/g, (_match, character: string) =>
    character.toUpperCase(),
  );
}

function isRow(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !ArrayBuffer.isView(value)
  );
}

function mapRowKeysToCamelCase(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [toCamelCase(key), value]),
  );
}

export function mapPropertyNamesToCamelCase(result: unknown): unknown {
  if (Array.isArray(result)) {
    return result.map(row =>
      isRow(row) ? mapRowKeysToCamelCase(row) : row,
    );
  }
  if (isRow(result)) {
    return mapRowKeysToCamelCase(result);
  }
  return result;
}
