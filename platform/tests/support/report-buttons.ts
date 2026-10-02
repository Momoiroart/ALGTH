import type { Page } from '@playwright/test';
import { reportsEn } from '../../apps/web/src/i18n/reports.en';
import { reportsTh } from '../../apps/web/src/i18n/reports.th';

const exactly = (...names: string[]) =>
  new RegExp(`^(?:${names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`);

/**
 * "Class not on the calendar?" on the reports screen, in either language. The extra-meeting button beside it
 * shares its style class, so it is found by its accessible name.
 */
export const customReportButton = (page: Page) =>
  page.getByRole('button', { name: exactly(reportsEn.customOpen, reportsTh.customOpen) });
