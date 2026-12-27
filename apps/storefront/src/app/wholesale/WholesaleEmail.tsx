"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { Button, Card, Input, Select, Textarea } from "@/lib/ui";
import {
  codeFor, dateNote, EMAIL, EMPTY_DRAFT, FIELD_LIMITS, findProducts, LINE_LIMIT, localDay, lookup, namedProducts, ownLines, packDraft, plainDate, productName, readTyped, STORE_KEY,
  unitsOf, unitWord, unpackDraft, writeEmail, type Draft, type Line, type Side,
} from "./list";
import { CHECKED, GAMES, LANGUAGES, SEALED_PRODUCTS, type Edition, type ProductGame, type SealedProduct, type Unit } from "./sealed-products";

/**
 * WholesaleEmail — turns a list into an email the visitor sends themselves.
 *
 * It makes no request. What is typed stays in this tab (sessionStorage, so
 * that coming back from the mail program doesn't lose it) until it is
 * cleared or the tab is closed; /privacy says so.
 *
 * Only a tap on a named product gives a line a code. Everything else stays in
 * the sender's own words, and no number is ever filled in for them.
 */

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";
const step = "font-display text-lg font-semibold text-ink";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const SHOWN = 6;

const noun = (side: Side | null, need: string, have: string, either: string) => (side === "need" ? need : side === "have" ? have : either);
type Missing = Partial<Record<"side" | "list" | "name" | "town", string>>;

/** Selects and copies at once, before the mail program takes the screen; then asks the newer way. */
async function copyText(text: string): Promise<boolean> {
  const before = document.activeElement as HTMLElement | null;
  const box = document.createElement("textarea");
  box.value = text;
  box.readOnly = true;
  box.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.select();
  box.setSelectionRange(0, text.length);
  let done = false;
  try { done = document.execCommand("copy"); } catch { /* not offered here */ }
  box.remove();
  before?.focus({ preventScroll: true });
  if (done) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

function openMail(address: string) {
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.click();
}

export function CopyAddress() {
  const [said, setSaid] = useState("");
  return (
    <>
      <Button variant="secondary" size="sm" onClick={async () => setSaid((await copyText(EMAIL)) ? "Copied." : "Your browser didn’t let us copy. Select the address instead.")}>
        Copy address
      </Button>
      <span role="status" className="text-sm text-ink-muted">{said}</span>
    </>
  );
}

function Labelled({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode }) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-sm text-ink-muted">{hint}</p>}
      {children({ id, "aria-describedby": described, ...(error ? { "aria-invalid": true as const } : {}) })}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

function ProductRow({ product, editions, today, listed, unit = null, onPick }: { product: SealedProduct; editions: readonly Edition[]; today: string; listed: ReadonlySet<string>; unit?: Unit | null; onPick: (edition: Edition) => void }) {
  const japanese = product.editions.find((edition) => edition.japanese)?.japanese;
  const notes = [...new Set(editions.map((edition) => {
    const note = dateNote(edition.date, today);
    return note && (editions.length > 1 ? `${LANGUAGES[edition.language]}, ${note.charAt(0).toLowerCase()}${note.slice(1)}` : note);
  }).filter(Boolean))];
  return (
    <li className="py-3 space-y-2">
      <div>
        <p className="text-base text-ink"><strong className="font-semibold">{product.set}</strong> {product.name}</p>
        <p className="text-sm text-ink-muted">{GAMES[product.game]}{japanese && <>{" · "}<span lang="ja">{japanese}</span></>}</p>
        {notes.map((note) => <p key={note} className="text-sm text-ink-muted">{note}</p>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {editions.map((edition) => {
          const added = listed.has(codeFor(edition, unit));
          return (
            <Button key={edition.language} variant="secondary" size="sm" onClick={() => onPick(edition)}>
              <span>{added ? `✓ ${LANGUAGES[edition.language]}, added` : `+ ${LANGUAGES[edition.language]}`}</span>
              <span className="sr-only">: {productName(product)}</span>
            </Button>
          );
        })}
      </div>
    </li>
  );
}

export default function WholesaleEmail() {
  const base = useId();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [ready, setReady] = useState(false);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState("");
  const [game, setGame] = useState<ProductGame | "">("");
  const [asked, setAsked] = useState(false);
  const [sent, setSent] = useState<{ text: string; failed?: boolean } | null>(null);
  const nextId = useRef(1);
  const entry = useRef<HTMLTextAreaElement>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const emailBox = useRef<HTMLPreElement>(null);
  const sentNote = useRef<HTMLParagraphElement>(null);

  // The visitor's own calendar day; nothing shown before the first tap depends on it.
  const today = localDay(new Date());

  useEffect(() => {
    let saved = EMPTY_DRAFT;
    try { saved = unpackDraft(window.sessionStorage.getItem(STORE_KEY)); } catch { /* storage refused */ }
    nextId.current = saved.lines.length + 1;
    // One read of the tab's own storage after hydration, so the server's page and the first render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(saved);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      const empty = !draft.side && !draft.lines.length && !draft.file && !draft.name && !draft.town && !draft.site && !draft.note;
      if (empty) window.sessionStorage.removeItem(STORE_KEY);
      else window.sessionStorage.setItem(STORE_KEY, packDraft(draft, today));
    } catch { /* storage refused: the page still works, a reload loses the list */ }
  }, [draft, ready, today]);

  // What to do if no mail program opened is said here, so bring it into view.
  useEffect(() => { if (sent) sentNote.current?.scrollIntoView?.({ block: "nearest" }); }, [sent]);

  const set = (change: Partial<Draft>) => { setDraft((now) => ({ ...now, ...change })); setSent(null); };
  const { side, lines } = draft;
  const listed = new Set(lines.flatMap((line) => (line.kind === "product" ? [line.code] : [])));
  const matches = findProducts(typed);
  const email = writeEmail(draft, today);

  const missing: Missing = {};
  if (!side) missing.side = "Choose one, so the email says the right thing.";
  if (!lines.length && !draft.file && !draft.note.trim()) missing.list = "Add at least one line, or tick the box to attach a file.";
  if (!draft.name.trim()) missing.name = "Add your business name.";
  if (!draft.town.trim()) missing.town = "Add your town and country.";
  const wrong: Missing = asked ? missing : {};
  const field = (name: string) => `${base}-${name}`;

  function addOwn(text: string) {
    const own = ownLines(text);
    if (!own.length) return;
    if (lines.length + own.length > LINE_LIMIT) {
      setTyped(text);
      setStatus(`That would make ${lines.length + own.length} lines, and the most is ${LINE_LIMIT}. Attach it as a file instead.`);
      return;
    }
    set({ lines: [...lines, ...own.map((words): Line => ({ id: nextId.current++, kind: "text", text: words }))] });
    setTyped("");
    setStatus(own.length === 1 ? `Added as you wrote it: ${own[0]}` : `Added ${own.length} lines as you wrote them.`);
  }

  /** A tap on a product; false if the list is full. `swap` is the typed line it answers for. */
  function pick(product: SealedProduct, edition: Edition, words: string, swap?: Line): boolean {
    const read = readTyped(words);
    const code = codeFor(edition, read.unit);
    const name = `${productName(product)}, ${LANGUAGES[edition.language]}`;
    const already = lines.find((line) => line.kind === "product" && line.code === code);
    if (already) {
      set({ lines: lines.map((line) => (line === already && read.count ? { ...already, count: read.count } as Line : line)) });
      setStatus(read.count ? `Changed to ${read.count}: ${name}` : `Already on your list: ${name}`);
    } else if (!swap && lines.length >= LINE_LIMIT) {
      setStatus(`Your list has ${LINE_LIMIT} lines, and that is the most. Attach a file instead.`);
      return false;
    } else {
      const line: Line = { id: swap?.id ?? nextId.current++, kind: "product", code, count: read.count };
      set({ lines: swap ? lines.map((other) => (other === swap ? line : other)) : [...lines, line] });
      setStatus(`Added: ${read.count && `${read.count} ${unitWord(lookup(code)!.unit, read.count)}, `}${name}${read.count ? "" : ". Put how many in your list below."}`);
    }
    return true;
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // While Japanese is being composed, Enter chooses the word; it doesn't add the line.
    if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    addOwn(typed);
  }
  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const pasted = event.clipboardData.getData("text");
    if (ownLines(pasted).length < 2) return;
    event.preventDefault();
    const { selectionStart, selectionEnd, value } = event.currentTarget;
    addOwn(value.slice(0, selectionStart) + pasted + value.slice(selectionEnd));
  }

  /** Focus stays where the visitor was working; the heading takes it only when no line is left there. */
  const focusLine = (line?: Line) =>
    ((line && document.getElementById(field(`line-${line.id}`))) ?? listHeading.current)?.focus({ preventScroll: Boolean(line) });
  function remove(line: Line) {
    focusLine(lines[lines.indexOf(line) + 1]);
    set({ lines: lines.filter((other) => other !== line) });
    setStatus("Removed.");
  }
  function clearAll() {
    if (!window.confirm("Clear the whole list and everything you typed here?")) return;
    setDraft(EMPTY_DRAFT); setTyped(""); setGame(""); setAsked(false); setSent(null); setStatus("Cleared.");
    listHeading.current?.focus();
  }

  function checked(): boolean {
    if (typed.trim()) {
      setStatus("This line isn’t in your email yet. Press Add, or empty the box.");
      entry.current?.focus();
      return false;
    }
    setAsked(true);
    const first = (["side", "list", "name", "town"] as const).find((name) => missing[name]);
    if (!first) return true;
    document.getElementById(field({ side: "need", list: "entry", name: "name", town: "town" }[first]))?.focus();
    return false;
  }
  function selectEmail() {
    if (!emailBox.current) return;
    window.getSelection()?.selectAllChildren(emailBox.current);
    emailBox.current.focus();
  }
  async function send(open: boolean) {
    if (!checked()) return;
    const copied = await copyText(email.body);
    if (!copied) selectEmail();
    const attach = draft.file ? " Attach your file before you send." : "";
    if (!open) {
      setSent(copied ? { text: `Copied. Paste it into an email to ${EMAIL}, and use the subject shown above.${attach}` } : { failed: true, text: `Your browser didn’t let us copy. The text is selected, so copy it by hand and paste it into an email to ${EMAIL}, with the subject shown above.${attach}` });
      return;
    }
    if (!copied && !email.whole) {
      setSent({ failed: true, text: `Your browser didn’t let us copy, and your list is too long to put in the email for you. The text is selected, so copy it by hand and paste it into an email to ${EMAIL}, with the subject shown above.${attach}` });
      return;
    }
    openMail(email.link);
    setSent({ text: `Your email should be open now. ${email.whole ? "Check it" : "Paste the copied text in and check it"}, then press send there. We get nothing until you do.${attach} Nothing opened? ${copied ? "The text is copied." : "Copy the text above."} Start an email to ${EMAIL}, use the subject shown above, and paste it in.` });
  }

  // A product already on the list isn't offered again, so two typed numbers never become one.
  const swapsFor = (line: Line) => line.kind !== "text" ? [] : namedProducts(line.text)
    .flatMap(({ product, editions }) => editions.map((edition) => ({ product, edition })))
    .filter(({ edition }) => !listed.has(codeFor(edition, readTyped(line.text).unit)));

  return (
    <div inert={!ready} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="min-w-0 space-y-10">
        <fieldset className="space-y-3" aria-describedby={`${field("side-hint")}${wrong.side ? ` ${field("side-error")}` : ""}`}>
          <legend className={step}>1. Do you need stock, or have it?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([["need", "We need stock"], ["have", "We have stock"]] as const).map(([value, label]) => (
              <label key={value} htmlFor={field(value)} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 text-base text-ink ${side === value ? "border-accent bg-surface-subtle font-semibold" : "border-border-strong bg-surface"}`}>
                <input id={field(value)} type="radio" name={field("side")} value={value} checked={side === value} onChange={() => set({ side: value })} className={`size-5 accent-current ${focusRing}`} />
                {label}
              </label>
            ))}
          </div>
          <p id={field("side-hint")} className="text-sm text-ink-muted">Both? Put the other half under &ldquo;Anything else&rdquo;.</p>
          {wrong.side && <p id={field("side-error")} role="alert" className="text-sm text-danger">{wrong.side}</p>}
        </fieldset>

        <section aria-labelledby={field("what")} className="space-y-4">
          <h3 id={field("what")} className={step}>2. {noun(side, "What do you need?", "What do you have?", "What do you need or have?")}</h3>
          <Labelled id={field("entry")} label="Sealed products, singles, anything" error={wrong.list} hint="One thing at a time, or paste a list. For example: 6 OP-18 Japanese. For singles: card, number, language, condition, how many.">
            {(props) => (
              <div className="flex items-start gap-2">
                <Textarea {...props} ref={entry} rows={1} value={typed} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" className="field-sizing-content max-h-32 min-h-12 resize-none!"
                  onKeyDown={onKeyDown} onPaste={onPaste}
                  onChange={(event) => {
                    if (/[\r\n]/.test(event.target.value)) return addOwn(event.target.value);
                    // On a phone the keyboard hides what is below, so bring the box up under the top bar.
                    if (!typed && window.innerWidth < 1024) event.target.scrollIntoView?.({ block: "start" });
                    setStatus("");
                    setTyped(event.target.value);
                  }} />
                <Button onClick={() => { addOwn(typed); entry.current?.focus(); }} className="min-h-12">Add</Button>
              </div>
            )}
          </Labelled>
          <p role="status" className="min-h-5 text-sm text-ink-muted">
            {status || (typed.trim() && (matches.length
              ? "Is it one of these? Tap a language to add it, or press Add to keep your own words."
              : "No match on our sealed list, and that’s fine. Press Add and it goes in as you wrote it."))}
          </p>
          {typed.trim() && matches.length > 0 && (
            <div className="space-y-1">
                <ul className="divide-y divide-border-subtle" aria-label="Matching sealed products">
                  {matches.slice(0, SHOWN).map(({ product, editions }) => (
                    <ProductRow key={`${product.game}-${product.set}-${product.name}`} product={product} editions={editions} today={today} listed={listed} unit={readTyped(typed).unit}
                      onPick={(edition) => { if (pick(product, edition, typed)) setTyped(""); entry.current?.focus(); }} />
                  ))}
                </ul>
              {matches.length > SHOWN && <p className="text-sm text-ink-muted">{matches.length - SHOWN} more. Keep typing to narrow it.</p>}
            </div>
          )}

          <details className="rounded-lg border border-border-subtle bg-surface">
            <summary className={`min-h-12 cursor-pointer rounded-lg px-4 py-3 text-base text-ink ${focusRing}`}>Or pick sealed products by game</summary>
            <div className="space-y-3 border-t border-border-subtle p-4">
              <Labelled id={field("game")} label="Game">
                {(props) => (
                  <Select {...props} value={game} onChange={(event) => setGame(event.target.value as ProductGame | "")}>
                    <option value="">Choose a game</option>
                    {(Object.keys(GAMES) as ProductGame[]).map((code) => <option key={code} value={code}>{GAMES[code]}</option>)}
                  </Select>
                )}
              </Labelled>
              <p className="text-sm text-ink-muted">
                Checked on the makers&rsquo; own websites on {plainDate(CHECKED)}. This isn&rsquo;t every product or every language. If yours is missing, type it in the box. Most English names of Japanese Pokémon sets are our own translation.
              </p>
              {game && (
                <ul className="divide-y divide-border-subtle" aria-label={`${GAMES[game]} sealed products`}>
                  {SEALED_PRODUCTS.filter((product) => product.game === game).map((product) => (
                    <ProductRow key={`${product.set}-${product.name}`} product={product} editions={product.editions} today={today} listed={listed} onPick={(edition) => pick(product, edition, "")} />
                  ))}
                </ul>
              )}
            </div>
          </details>

          <div className="space-y-2">
            <h4 ref={listHeading} tabIndex={-1} className={`text-base font-semibold text-ink ${focusRing}`}>Your list{lines.length ? `: ${lines.length} ${lines.length === 1 ? "line" : "lines"}` : ""}</h4>
            {lines.length === 0 ? <p className="text-sm text-ink-muted">Nothing yet.</p> : (
              <ol className="divide-y divide-border-subtle border-y border-border-subtle">
                {lines.map((line) => {
                  const found = line.kind === "product" ? lookup(line.code) : undefined;
                  const swaps = swapsFor(line);
                  const label = line.kind === "text" ? line.text : found ? `${productName(found.product)}, ${LANGUAGES[found.edition.language]}` : line.code;
                  const note = found && dateNote(found.edition.date, today);
                  return (
                    <li key={line.id} id={field(`line-${line.id}`)} tabIndex={-1} className={`space-y-2 py-3 ${focusRing}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-base text-ink">{label}</p>
                          {note && <p className="text-sm text-ink-muted">{note}</p>}
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => remove(line)}>Remove<span className="sr-only">: {label}</span></Button>
                      </div>
                      {line.kind === "product" && found && (
                        <div className="flex flex-wrap items-end gap-3">
                          <div className="space-y-1.5">
                            <label htmlFor={field(`count-${line.id}`)} className="block text-sm text-ink-muted">How many?<span className="sr-only"> {label}</span></label>
                            <Input id={field(`count-${line.id}`)} inputMode="numeric" autoComplete="off" value={line.count} maxLength={FIELD_LIMITS.count} className="max-w-24"
                              onChange={(event) => set({ lines: lines.map((other) => (other === line ? { ...line, count: event.target.value } : other)) })} />
                          </div>
                          {unitsOf(found.edition).length > 1 ? (
                            <Select aria-label={`Unit for ${label}`} value={found.unit} className="w-auto!"
                              onChange={(event) => set({ lines: lines.map((other) => (other === line ? { ...line, code: found.edition.codes[event.target.value as Unit]! } : other)) })}>
                              {unitsOf(found.edition).map((unit) => <option key={unit} value={unit} disabled={unit !== found.unit && listed.has(found.edition.codes[unit]!)}>{unitWord(unit, "")}</option>)}
                            </Select>
                          ) : <span className="flex min-h-11 items-center text-base text-ink">{unitWord(found.unit, line.count)}</span>}
                        </div>
                      )}
                      {swaps.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm text-ink-muted">On our sealed list? Tap to use the exact product, or leave your own words.</p>
                          <div className="flex flex-wrap gap-2">
                            {swaps.slice(0, 3).map(({ product, edition }) => (
                              <Button key={`${product.name}-${edition.language}`} variant="secondary" size="sm" className="text-left" onClick={() => { pick(product, edition, line.kind === "text" ? line.text : "", line); focusLine(line); }}>
                                {productName(product)}, {LANGUAGES[edition.language]}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            <label htmlFor={field("file")} className="flex min-h-12 cursor-pointer items-center gap-3 text-base text-ink">
              <input id={field("file")} type="checkbox" checked={draft.file} onChange={(event) => set({ file: event.target.checked })} className={`size-5 accent-current ${focusRing}`} />
              I&rsquo;ll attach a file with my list
            </label>
            {draft.file && <p className="text-sm text-ink-muted">You attach it yourself, in your email. Take out cost prices and customers&rsquo; details first.</p>}
          </div>
        </section>

        <section aria-labelledby={field("who")} className="space-y-4">
          <h3 id={field("who")} className={step}>3. Your business</h3>
          <Labelled id={field("name")} label="Business name" error={wrong.name}>
            {(props) => <Input {...props} autoComplete="organization" maxLength={FIELD_LIMITS.name} value={draft.name} className="scroll-mt-24" onChange={(event) => set({ name: event.target.value })} />}
          </Labelled>
          <Labelled id={field("town")} label="Town and country" error={wrong.town}>
            {(props) => <Input {...props} maxLength={FIELD_LIMITS.town} value={draft.town} className="scroll-mt-24" onChange={(event) => set({ town: event.target.value })} />}
          </Labelled>
          <Labelled id={field("site")} label="Website or shop page (optional)" hint="So we can look you up.">
            {(props) => <Input {...props} inputMode="url" autoComplete="url" autoCapitalize="off" maxLength={FIELD_LIMITS.site} value={draft.site} onChange={(event) => set({ site: event.target.value })} />}
          </Labelled>
          <Labelled id={field("note")} label="Anything else (optional)" hint={noun(side,
            "For singles, the lowest condition you’d take, and whose scale that is: Cardmarket’s, for example. When you need it by.",
            "Your smallest order and where you ship. For singles, whose condition scale you use: your own, or Cardmarket’s, for example. No prices needed.",
            "For singles, the condition, and whose scale that is: Cardmarket’s, for example. If you’re selling, your smallest order and where you ship.")}>
            {(props) => <Textarea {...props} rows={3} maxLength={FIELD_LIMITS.note} value={draft.note} onChange={(event) => set({ note: event.target.value })} />}
          </Labelled>
        </section>
      </div>

      <section aria-labelledby={field("email")} className="min-w-0 lg:sticky lg:top-24">
        <Card padding="md" className="space-y-4 lg:flex lg:max-h-[calc(100dvh-7rem)] lg:flex-col">
          <h3 id={field("email")} className={step}>4. Your email</h3>
          <p className="text-sm text-ink-muted">Nothing is sent yet. You send it from your own email, and we answer there.</p>
          <dl className="space-y-1 text-sm text-ink">
            <div><dt className="inline text-ink-muted">To: </dt><dd className="inline break-words">{EMAIL}</dd></div>
            <div><dt className="inline text-ink-muted">Subject: </dt><dd className="inline break-words">{email.subject}</dd></div>
          </dl>
          <pre ref={emailBox} role="group" tabIndex={0} aria-label="The email’s text" className={`max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border-subtle bg-page p-3 font-sans text-sm leading-relaxed text-ink lg:max-h-none lg:min-h-24 ${focusRing}`}>{email.body.replace(/\r\n/g, "\n")}</pre>
          {!email.whole && <p className="text-sm text-ink">Your list is long, so the email will open almost empty. The button copies the full text: paste it into the email.</p>}
          <div className="flex flex-col gap-2">
            <Button onClick={() => send(true)}>Copy and open my email</Button>
            <Button variant="secondary" onClick={() => send(false)}>Only copy the text</Button>
          </div>
          <p ref={sentNote} role="status" className={`scroll-mb-4 text-sm ${sent?.failed ? "text-danger" : "text-ink"}`}>{sent?.text}</p>
          <button type="button" onClick={clearAll} className={`min-h-11 self-start text-sm ${link} ${focusRing}`}>Clear everything</button>
        </Card>
      </section>
    </div>
  );
}
