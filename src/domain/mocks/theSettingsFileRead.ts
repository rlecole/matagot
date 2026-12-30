import { parseSettingsFile } from '../parseSettingsFile';
import type { ReadSettingsFile } from '../settingsFile';
import { theValueOf } from './theValueOf';

export const theSettingsFileRead = (raw: unknown): ReadSettingsFile => theValueOf(parseSettingsFile(raw));
