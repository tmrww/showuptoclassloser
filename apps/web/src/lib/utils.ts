export { cn } from 'cn';

// "2026-09-02T17:00:00.000Z" -> "Joined Sep 2026"
export function formatJoinedAt(iso: string): string {
  const date = new Date(iso);
  return `Joined ${date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`;
}
