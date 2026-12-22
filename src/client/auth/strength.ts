/**
 * The passphrase strength rule (FR-047): shorter than 12 is refused; 12–19
 * needs three of the four character classes; 20 or more is accepted. Counted
 * in characters (code points), so an emoji is one character, not two.
 */
export type Shortfall = "length" | "classes";

export function passphraseShortfall(passphrase: string): Shortfall | null {
  const length = Array.from(passphrase).length;
  if (length >= 20) return null;
  if (length < 12) return "length";
  const classes = [/\p{Ll}/u, /\p{Lu}/u, /\p{Nd}/u, /[^\p{Ll}\p{Lu}\p{Nd}]/u].filter((c) =>
    c.test(passphrase),
  ).length;
  return classes >= 3 ? null : "classes";
}
