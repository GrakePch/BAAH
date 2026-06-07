import { createContext, useContext, type ReactNode } from 'react';
import type { ConfigDetail, ConfigSection, FieldSchema, HealthPayload, JsonValue } from '../api/types';
import type { I18nTexts } from '../i18n';
import type { MainView } from './configTypes';

export interface ConfigContextValue {
  activeView: MainView;
  health: HealthPayload | null;
  configs: string[];
  selectedName: string;
  detail: ConfigDetail | null;
  loadingDetail: boolean;
  texts: I18nTexts;
  softwareFields: FieldSchema[];
  versionMessage: string;
  dailySection: ConfigSection | undefined;
  quickSection: ConfigSection | undefined;
  selectedConfigDisplayName: string;
  selectConfig: (name: string) => void;
  openCreateConfig: () => void;
  copyProfile: (name: string) => void;
  checkVersion: () => void;
  updateField: (key: string, value: JsonValue) => void;
  updateSoftwareField: (key: string, value: JsonValue) => void;
  runTask: (taskName?: string) => void;
  openTaskSettings: (taskName: string) => void;
  canOpenTaskSettings: (taskName: string) => boolean;
}

const ConfigContext = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ value, children }: { value: ConfigContextValue; children: ReactNode }) {
  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const value = useContext(ConfigContext);
  if (!value) throw new Error('useConfig must be used inside ConfigProvider');
  return value;
}
