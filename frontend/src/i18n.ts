export type I18nTexts = Record<string, string>;

export function t(texts: I18nTexts | undefined, key: string, fallback: string = key): string {
  return texts?.[key] || fallback;
}

const LANGUAGE_LABELS: Record<string, string> = {
  zh_CN: '中文',
  en_US: 'English',
  jp_JP: '日本語',
};

const OPTION_LABEL_KEYS: Record<string, Record<string, string>> = {
  DARK_MODE: {
    light: 'text_light',
    dark: 'text_dark',
    system: 'text_system',
  },
  SERVER_TYPE: {
    GLOBAL: 'config_server_global',
    GLOBAL_EN: 'config_server_global_en',
    JP: 'config_server_jp',
    CN: 'config_server_cn',
    CN_BILI: 'config_server_cn_b',
    PC_STEAM: 'config_server_pc_steam',
    PC_STEAM_EN: 'config_server_pc_steam_en',
    PC_EXE_JP: 'config_server_pc_exe_jp',
  },
  BIG_UPDATE_TYPE: {
    API: 'big_update_type_api',
    DIRECT_GET: 'big_update_type_direct_get',
  },
  SCREENSHOT_METHOD: {
    png: 'screenshot_method_png',
    pipe: 'screenshot_method_pipe',
  },
};

export function optionLabel(texts: I18nTexts | undefined, fieldKey: string, option: string): string {
  if (fieldKey === 'LANGUAGE') return LANGUAGE_LABELS[option] ?? option;
  const labelKey = OPTION_LABEL_KEYS[fieldKey]?.[option];
  return labelKey ? t(texts, labelKey, option) : option;
}
