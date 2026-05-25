// Mirrors getCollectionName() from app-code/js/globals.js.
// Demo mode reads/writes `demo_*` collections; admin mode uses real ones.
// Recruiter mode reads/writes `recruiter_*` collections — isolated sandbox.
export function getCollectionName(
  baseName: string,
  isDemoMode: boolean,
  isRecruiter = false,
): string {
  if (isRecruiter) return `recruiter_${baseName}`;
  return isDemoMode ? `demo_${baseName}` : baseName;
}
