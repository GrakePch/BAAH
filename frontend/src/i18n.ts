export type I18nTexts = Record<string, string>;

export function t(texts: I18nTexts | undefined, key: string, fallback: string = key): string {
  return texts?.[key] || fallback;
}
