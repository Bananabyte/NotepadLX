import { LanguageId } from './editor';

export type TemplateFieldType = 'text' | 'select' | 'boolean' | 'number' | 'font' | 'colors';

export type TemplateGroupId = 'html' | 'css' | 'bootstrap' | 'code';

export interface TemplateField {
  key: string;
  label: string;
  type: TemplateFieldType;
  defaultValue: string;
  options?: string[];
  placeholder?: string;
}

export interface CodeTemplate {
  id: string;
  name: string;
  description: string;
  language: LanguageId;
  group?: TemplateGroupId;
  suggestedFilename: string;
  body: string;
  fields: TemplateField[];
  builtin?: boolean;
  updatedAt: number;
}
