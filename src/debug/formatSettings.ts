/**
 * The format of src/settings/*.json: sorted keys, one value per line, so `git diff` shows
 * exactly which values changed. Shared by the dev-server endpoint and "Copy JSON".
 */
export function formatSettings(values: Record<string, unknown>): string {
  const keys = Object.keys(values).sort()
  if (!keys.length) return '{}\n'
  return '{\n' + keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(values[k])}`).join(',\n') + '\n}\n'
}
