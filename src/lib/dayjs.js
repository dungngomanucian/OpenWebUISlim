import dayjs from 'dayjs';

// Locales load on demand; English is built into dayjs.
/** @type {Record<string, () => Promise<unknown>>} */
const locales = { vi: () => import('dayjs/locale/vi') };

/** @param {string | undefined} language */
export const getDayjsLocale = (language) => {
	const code = (language ?? 'en').toLowerCase();
	return [code, code.split('-')[0], 'en'].find((candidate) => dayjs.Ls[candidate]);
};

/**
 * Load the locale for a language, then return the name to pass to dayjs.locale().
 * @param {string | undefined} language
 */
export const loadDayjsLocale = async (language) => {
	const code = (language ?? 'en').toLowerCase();
	const name = [code, code.split('-')[0]].find((candidate) => candidate in locales);
	if (name && !dayjs.Ls[name]) await locales[name]().catch(() => {});
	return getDayjsLocale(language);
};

export default dayjs;
