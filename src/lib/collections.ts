// Mirrors getCollectionName() from app-code/js/globals.js.
// Demo mode reads/writes `demo_*` collections; admin mode uses real ones.
export function getCollectionName(baseName: string, isDemoMode: boolean): string {
  return isDemoMode ? `demo_${baseName}` : baseName;
}
