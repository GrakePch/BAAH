import type { ConfigSection, TaskStatusItem } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import type { ThemeMode } from './configTypes';

export const MAIN_SECTION_IDS = new Set(['task_order', 'quick_run']);
export const GLOBAL_SETTINGS_SECTION_ID = 'global_settings';
export const BOTTOM_COMMAND_BAR_HEIGHT = 64;
export const LOG_PANEL_HEIGHT = 224;

const TASK_SETTING_SECTION_BY_TASK: Record<string, string> = {
  登录游戏: 'login',
  咖啡馆: 'cafe',
  咖啡馆只摸头: 'cafe',
  课程表: 'timetable',
  制造: 'craft',
  商店: 'shop',
  购买AP: 'buy_ap',
  悬赏通缉: 'wanted',
  特殊任务: 'special',
  学园交流会: 'exchange',
  活动关卡: 'event',
  战术测试: 'exam',
  总力战: 'assault',
  大决战: 'grand_assault',
  一键扫荡: 'oneclick_raid',
  困难关卡: 'hard',
  普通关卡: 'normal',
  自定义任务: 'user_task',
  普通推图: 'explore',
  困难推图: 'explore',
};

export function normalizeThemeMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}

export function stripConfigExtension(name: string) {
  return name.replace(/\.json$/i, '');
}

export function isTaskActive(task: TaskStatusItem | null) {
  if (!task) return false;
  const signal = Number(task.runingSignal ?? 0);
  return task.running || signal !== 0 || task.state === 'running' || task.state === 'starting';
}

export function isTaskTerminalLog(line: string) {
  return line.startsWith('Finished:') || line.startsWith('Stop:');
}

export function findTaskSettingSection(taskName: string, sections: ConfigSection[]): ConfigSection | undefined {
  const sectionId = TASK_SETTING_SECTION_BY_TASK[taskName];
  return sectionId ? sections.find((section) => section.id === sectionId) : undefined;
}

export function buildSettingsSections(sections: ConfigSection[], texts: I18nTexts): ConfigSection[] {
  const globalSettingsSection: ConfigSection = {
    id: GLOBAL_SETTINGS_SECTION_ID,
    title: t(texts, 'setting_global', 'Global Settings'),
    type: 'basic',
    fields: [],
    softwareFields: ['LANGUAGE', 'DARK_MODE'],
  };
  const baseSections = sections.filter((section) => !MAIN_SECTION_IDS.has(section.id));
  const taskOrderSection = sections.find((section) => section.id === 'task_order');
  const dailySettingsFields = taskOrderSection?.fields.filter((field) => field.key === 'RETRY_WHEN_ERROR' || field.key === 'RETRY_WHEN_ERROR_FROM_LAST_TASK') ?? [];
  if (!dailySettingsFields.length) return [globalSettingsSection, ...baseSections];

  const dailySettingsSection: ConfigSection = {
    id: 'daily_settings',
    title: t(texts, 'setting_daily', 'Daily'),
    type: 'daily',
    fields: dailySettingsFields,
    softwareFields: [],
  };
  const loginIndex = baseSections.findIndex((section) => section.id === 'login');
  if (loginIndex < 0) return [globalSettingsSection, ...baseSections, dailySettingsSection];
  return [globalSettingsSection, ...baseSections.slice(0, loginIndex), dailySettingsSection, ...baseSections.slice(loginIndex)];
}
