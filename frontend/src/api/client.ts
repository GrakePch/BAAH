import type { ConfigDetail, HealthPayload, JsonValue, SoftwareConfigDetail, TaskStatusItem } from './types';

const baseFromQuery = new URLSearchParams(globalThis.location?.search ?? '').get('apiBaseUrl');
const baseFromEnv = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = (baseFromQuery || baseFromEnv || '').replace(/\/$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(detail?.detail?.message || detail?.message || response.statusText);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthPayload>('/health'),
  listConfigs: () => request<{ configs: string[] }>('/api/configs'),
  createConfig: (name: string) => request<{ name: string }>('/api/configs', { method: 'POST', body: JSON.stringify({ name }) }),
  copyConfig: (sourceName: string, targetName: string) =>
    request<{ name: string; copiedFrom: string }>('/api/configs/copy', {
      method: 'POST',
      body: JSON.stringify({ sourceName, targetName }),
    }),
  renameConfig: (name: string, targetName: string) =>
    request<{ name: string; renamedFrom: string }>(`/api/configs/${encodeURIComponent(name)}/rename`, {
      method: 'PUT',
      body: JSON.stringify({ targetName }),
    }),
  getConfig: (name: string) => request<ConfigDetail>(`/api/configs/${encodeURIComponent(name)}`),
  saveConfig: (name: string, config: Record<string, JsonValue>, softwareConfig?: Record<string, JsonValue>) =>
    request<ConfigDetail>(`/api/configs/${encodeURIComponent(name)}`, {
      method: 'PUT',
      body: JSON.stringify({ config, softwareConfig }),
    }),
  screencutConfigImage: (name: string) => request<{ path: string }>(`/api/configs/${encodeURIComponent(name)}/screencut`, { method: 'POST' }),
  getSoftwareConfig: () => request<SoftwareConfigDetail>('/api/software-config'),
  saveSoftwareConfig: (softwareConfig: Record<string, JsonValue>) =>
    request<SoftwareConfigDetail>('/api/software-config', {
      method: 'PUT',
      body: JSON.stringify({ softwareConfig }),
    }),
  getI18n: (language: string) => request<Record<string, string>>(`/api/i18n/${encodeURIComponent(language)}`),
  checkVersion: () =>
    request<{ hasNewVersion: boolean; message: string; version: string; updateBodyText: string; updateZipUrl: string; fromSource: string }>(
      '/api/version/check',
    ),
  runTask: (configName: string, taskName?: string) =>
    request<{ tasks: TaskStatusItem[] }>('/api/tasks/run', {
      method: 'POST',
      body: JSON.stringify(taskName ? { configName, taskName } : { configName }),
    }),
  stopTask: (configName: string) => request<{ tasks: TaskStatusItem[] }>('/api/tasks/stop', { method: 'POST', body: JSON.stringify({ configName }) }),
  taskStatus: (configName?: string) =>
    request<{ tasks: TaskStatusItem[] }>(configName ? `/api/tasks/status?configName=${encodeURIComponent(configName)}` : '/api/tasks/status'),
  taskLogs: (configName: string) => request<{ configName: string; logs: string[] }>(`/api/tasks/logs/${encodeURIComponent(configName)}`),
};

export function userStorageImageUrl(path: string): string {
  return `${API_BASE_URL}/api/user-storage/image?path=${encodeURIComponent(path)}`;
}

export function taskLogStreamUrl(configName: string): string {
  return `${API_BASE_URL}/api/tasks/logs/${encodeURIComponent(configName)}/stream`;
}
