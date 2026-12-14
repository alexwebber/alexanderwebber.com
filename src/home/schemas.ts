// The file schema the home page's own text is validated against (schemas/home/page.schema.json, $id
// https://alexanderwebber.com/schemas/home/page.schema.json; specs/006-home-page/contracts/home-text.md).
// gen-types writes its TypeScript type into ./generated/. Kept free of imports, so gen-types can read
// it before the types exist.
export const HOME_SCHEMAS = ['home/page'] as const;
export type HomeSchema = (typeof HOME_SCHEMAS)[number];
