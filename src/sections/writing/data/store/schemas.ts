// The file schemas Writing's data is validated against (schemas/<name>.schema.json, $ids
// https://alexanderwebber.com/schemas/writing/<name>.schema.json; specs/005-writing/contracts/content-files.md).
// gen-types writes their TypeScript types into ./generated/. Slices 3 and 4 add writing/living and
// writing/post. Kept free of imports, so gen-types can read it before the types exist.
export const WRITING_SCHEMAS = ['writing/section', 'writing/strand', 'writing/sources', 'writing/brief'] as const;
export type WritingSchema = (typeof WRITING_SCHEMAS)[number];
