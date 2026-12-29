/** The name in the link an agent hands to its person: /key?for=Claude%20Code.
 * Anyone can write such a link, so this is only ever shown as text: one line,
 * at most 80 characters (what a key's name may have), without control
 * characters or the invisible ones that can turn the words around them. */
export function agentNameFromLink(value: string | string[] | undefined): string {
  const text = (Array.isArray(value) ? value[0] : value) ?? "";
  return text.replace(/\s+/g, " ").slice(0, 80).replace(/\p{C}/gu, "").trim();
}
