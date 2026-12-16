// Image files imported from TypeScript resolve to their URL (Vite).
declare module '*.webp' { const url: string; export default url; }
