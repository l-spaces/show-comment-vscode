export function buildExtensionSettingsQuery(extensionId: string): string {
  return `@ext:${extensionId}`;
}
