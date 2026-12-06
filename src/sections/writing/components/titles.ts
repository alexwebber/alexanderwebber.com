// Writing's page titles, in the site's pattern (`<page> · <section> · Alexander Webber`, as Running's
// SectionLayout writes them): `Writing · Alexander Webber` for the list, `Agentic Perspectives · Writing
// · Alexander Webber` for the intro, `<brief title> · Writing · Alexander Webber` for a brief, each part
// from the files. Pure.
export const SITE_NAME = 'Alexander Webber';

export const pageTitle = (...parts: string[]): string => [...parts, SITE_NAME].join(' · ');
