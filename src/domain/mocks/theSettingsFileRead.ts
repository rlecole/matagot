import { parseSettingsFile } from '@/domain/settingsFile/parseSettingsFile';
import type { ReadSettingsFile } from '@/domain/settingsFile/settingsFile';
import { theValueOf } from './theValueOf';

export const theSettingsFileRead = (raw: unknown): ReadSettingsFile => theValueOf(parseSettingsFile(raw));
