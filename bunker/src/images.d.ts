// Image files imported from TypeScript resolve to their URL (Vite).
declare module '*.webp' { const url: string; export default url; }
// A style sheet as text (src/fishing/panel.ts puts it in the page itself, so a build without fishing has none of it).
declare module '*.css?inline' { const text: string; export default text; }
