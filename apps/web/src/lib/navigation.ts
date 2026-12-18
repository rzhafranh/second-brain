export const pages = ['dashboard', 'calendar', 'insights', 'habits', 'journal', 'expenses', 'tasks', 'resources', 'para', 'settings', 'trash'] as const;
export type Page = typeof pages[number];
export function pageHref(page: Page) { return page === 'dashboard' ? '/' : `/${page}`; }
