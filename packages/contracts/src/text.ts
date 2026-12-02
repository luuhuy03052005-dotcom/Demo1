export const MAX_CODE_BYTES = 51_200;
export const MAX_CODE_LINES = 500;

export function normalizeSourceText(source: string): string {
  return source.replace(/\r\n?/g, '\n');
}

export function countUtf8Bytes(source: string): number {
  return new TextEncoder().encode(source).byteLength;
}

export function countSourceLines(source: string): number {
  return source.split('\n').length;
}
