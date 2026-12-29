/** What to look for. Of a key, only its first characters: those are all we
 * keep of it to find it by, and a whole key must not go into an address. */
export function searchFor(typed: string): string {
  return /ctcg_[a-z]+_[\w-]{0,7}/.exec(typed)?.[0] ?? typed.trim();
}
