export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type FieldType = 'string' | 'number' | 'integer' | 'boolean' | 'enum' | 'array' | 'object';

export interface FieldSchema {
  key: string;
  label: string;
  type: FieldType;
  options: string[] | null;
  defaultValue: JsonValue | undefined;
}

export interface ConfigSection {
  id: string;
  title: string;
  type: 'basic' | 'daily' | 'quick';
  descriptionKey?: string | null;
  fields: FieldSchema[];
  softwareFields: string[];
}

export interface TaskOption {
  value: string;
  label: string;
  i18nKey: string;
  emoji?: string;
}

export interface ConfigDetail {
  name: string;
  config: Record<string, JsonValue>;
  storage: Record<string, JsonValue>;
  softwareConfig: Record<string, JsonValue>;
  texts: Record<string, string>;
  schema: {
    sections: ConfigSection[];
    taskOptions?: TaskOption[];
  };
}

export interface SoftwareConfigDetail {
  softwareConfig: Record<string, JsonValue>;
  texts: Record<string, string>;
  schema: {
    fields: FieldSchema[];
  };
}

export interface HealthPayload {
  status: string;
  version: string;
  edition: string;
  pid: number;
  cwd: string;
  frontendBuildAvailable: boolean;
}

export interface TaskStatusItem {
  configName: string;
  state: string;
  running: boolean;
  runingSignal: number;
  logLines: number;
}
