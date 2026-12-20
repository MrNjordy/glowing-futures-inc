// Set by Vite at startup. Keep the original player and tile loaders in sync.
declare const __LOCAL_PACK__: boolean;
export const useLocalArt = __LOCAL_PACK__ && !new URLSearchParams(location.search).has('noart');
