// Image files imported from TypeScript resolve to their URL (Vite).
declare module '*.webp' { const url: string; export default url; }
// A style sheet as text (src/fishing/panel.ts puts it in the page itself, so a build without fishing has none of it).
declare module '*.css?inline' { const text: string; export default text; }
/** Whether this build has fishing in it (src/fishing/on.ts), set in vite.config.ts and vite.world.config.ts. */
declare const __FISHING__: boolean | 'shared';
