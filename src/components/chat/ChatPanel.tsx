// Chatbot van FundamentPlus. Overgenomen van de chatbot op kenazorg.nl en aangepast aan
// de formulieren en huisstijl van FundamentPlus.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Pencil, Phone, X } from "lucide-react";
import { Figures } from "../ui";
import { SITE } from "../../content/site";
import { FIELDS, type Field } from "../../content/forms";
import {
  ACTION_LINKS,
  BOT,
  EMERGENCY_LINKS,
  EMERGENCY_RE,
  EMERGENCY_TEXT,
  QUICK_TOPICS,
  SELFHARM_LINKS,
  SELFHARM_RE,
  SELFHARM_TEXT,
  TOPICS,
  type ChatAction,
  type ChatLink,
} from "../../content/chatbot";
import { sendChat, type ChatTurn } from "../../lib/sendChat";
import { answerFor, loadIndex, searchKb, type KbDoc } from "../../lib/kbSearch";
import { sendForm, type FormKind } from "../../lib/sendForm";
import { track } from "../../lib/analytics";

const PREVIEW = import.meta.env.VITE_PREVIEW === "1";

type SummaryRow = { label: string; value: string; index: number };
type Msg = {
  id: number;
  from: "bot" | "user";
  text: string;
  links?: ChatLink[];
  kind?: "emergency" | "summary";
  meta?: string;
  rows?: SummaryRow[];
};
type Chip = { label: string; pick: () => void; primary?: boolean };
type InputKind = "free" | "text" | "email" | "tel" | "date" | "textarea" | "none";
type FlowId = "aanmelding" | "kennismaking";
type FlowDef = { id: FlowId; kind: FormKind; label: string; consent: boolean; fields: Field[] };
type Flow = { def: FlowDef; idx: number; answers: Record<string, string>; editing: boolean; agreed: boolean };

const FLOWS: Record<FlowId, FlowDef> = {
  aanmelding: { id: "aanmelding", kind: "aanmelden", label: "Aanmelden", consent: true, fields: FIELDS.aanmelden },
  kennismaking: { id: "kennismaking", kind: "contact", label: "Plan een kennismaking", consent: false, fields: FIELDS.contact },
};

let nextId = 1;
const GREETING_RE = /^(hoi|hallo|hey|hi|hello|hee|goedemorgen|goedemiddag|goedenavond|dag|salaam|salam)[!. ]*$/i;
const THANKS_RE = /^((heel )?(erg )?(bedankt|dankjewel|dank je( wel)?|dank u( wel)?|thanks|thank you|merci)|top|super|fijn|oke|oké|ok)[!. ]*$/i;

function validate(f: Field, v: string): string | null {
  if (!v) return f.required ? "Dit veld is verplicht. Vul het in of kies Stoppen." : null;
  if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Dat lijkt geen geldig e-mailadres. Probeer het nog eens.";
  if (f.type === "tel" && !/^[+0-9 ()-]{8,20}$/.test(v)) return "Dat lijkt geen geldig telefoonnummer. Probeer het nog eens.";
  return null;
}

/** Het logo als avatar: de vier figuren */
function BotIcon({ size = "h-11 w-11", inner = "w-6" }: { size?: string; inner?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-white`}>
      <Figures className={`${inner} h-auto`} />
    </span>
  );
}

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chips, setChips] = useState<Chip[]>([]);
  const [input, setInput] = useState("");
  const [inputKind, setInputKind] = useState<InputKind>("free");
  const [busy, setBusy] = useState(false);
  const flowRef = useRef<Flow | null>(null);
  const history = useRef<ChatTurn[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const started = useRef(false);

  const push = useCallback((m: Omit<Msg, "id">) => setMsgs((list) => [...list, { ...m, id: nextId++ }]), []);
  const bot = useCallback((text: string, extra: Partial<Msg> = {}) => push({ from: "bot", text, ...extra }), [push]);
  const user = useCallback((text: string) => push({ from: "user", text }), [push]);

  // ---------- Hoofdmenu ----------
  const mainChips = useCallback(() => {
    setInputKind("free");
    setChips([
      { label: "Aanmelden", pick: () => startFlow("aanmelding"), primary: true },
      { label: "Plan een kennismaking", pick: () => startFlow("kennismaking"), primary: true },
      ...QUICK_TOPICS.map((id) => TOPICS.find((t) => t.id === id)!).map((t) => ({ label: t.label, pick: () => showTopic(t.id) })),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const menuChip: Chip = {
    label: "Menu",
    pick: () => {
      user("Menu");
      bot("Waarmee kan ik je nog meer helpen?");
      mainChips();
    },
  };

  const actionChips = (actions: ChatAction[] = []) => {
    const list: Chip[] = [];
    if (actions.includes("aanmelding")) list.push({ label: "Aanmelden", pick: () => startFlow("aanmelding"), primary: true });
    if (actions.includes("kennismaking")) list.push({ label: "Plan een kennismaking", pick: () => startFlow("kennismaking"), primary: true });
    list.push(menuChip);
    setInputKind("free");
    setChips(list);
  };
  const actionLinks = (actions: ChatAction[] = []) =>
    actions.filter((a) => a !== "aanmelding" && a !== "kennismaking").map((a) => ACTION_LINKS[a]);

  const showTopic = (id: string) => {
    const t = TOPICS.find((x) => x.id === id);
    if (!t) return;
    user(t.label);
    bot(t.text, { links: [...(t.links ?? []), ...actionLinks(t.actions)] });
    actionChips(t.actions);
  };

  useEffect(() => {
    if (open && !started.current) {
      started.current = true;
      bot(BOT.welcome);
      mainChips();
    }
    if (open) {
      void loadIndex();
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, bot, mainChips]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy, chips]);

  // Op mobiel vult de chat het scherm: de pagina erachter niet laten meescrollen.
  useEffect(() => {
    if (!open || window.innerWidth >= 640) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // ---------- Aanmelden / kennismaking in de chat ----------
  function startFlow(id: FlowId) {
    const def = FLOWS[id];
    user(def.label);
    flowRef.current = { def, idx: 0, answers: {}, editing: false, agreed: false };
    bot(
      id === "aanmelding"
        ? `Fijn! Ik stel je dezelfde ${def.fields.length} vragen als het aanmeldformulier. Vragen met "optioneel" kun je overslaan, en je kunt altijd stoppen. Meld je iemand anders aan? Vul dan de gegevens van de jongere in.`
        : `Fijn! Ik stel je ${def.fields.length} korte vragen. Daarna nemen we contact met je op voor een kennismaking.`,
      id === "aanmelding" ? { links: [{ label: "Liever het formulier", to: "/aanmelden/" }] } : {},
    );
    track("chat_flow_start", { form_name: def.label });
    askCurrent();
  }

  function stopFlow() {
    user("Stoppen");
    flowRef.current = null;
    bot("Oké, ik ben gestopt. Er is niets verstuurd. Waarmee kan ik je nog helpen?");
    mainChips();
  }

  function askCurrent() {
    const fl = flowRef.current!;
    const f = fl.def.fields[fl.idx];
    const hint = f.hint && f.hint !== "Niet verplicht" ? f.hint : "";
    bot(`${f.label}${f.required ? "" : " (optioneel)"}`, {
      meta: `Vraag ${fl.idx + 1} van ${fl.def.fields.length}${hint ? ` · ${hint}` : ""}`,
    });
    const stop: Chip = { label: "Stoppen", pick: stopFlow };
    const skip: Chip | null = f.required ? null : { label: "Overslaan", pick: () => handleAnswer(null) };
    if (f.options) {
      setInputKind("none");
      setChips([...f.options.map((o) => ({ label: o, pick: () => handleAnswer(o) })), ...(skip ? [skip] : []), stop]);
      return;
    }
    const t = f.type ?? "text";
    setInputKind(t === "email" || t === "tel" || t === "date" || t === "textarea" ? t : "text");
    setChips([...(skip ? [skip] : []), stop]);
    setTimeout(() => inputRef.current?.focus(), 60);
  }

  function handleAnswer(value: string | null) {
    const fl = flowRef.current;
    if (!fl) return;
    const f = fl.def.fields[fl.idx];
    const v = value?.trim() ?? "";
    if (value === null || (!v && !f.required)) {
      user("Overgeslagen");
      delete fl.answers[f.name];
    } else {
      const err = validate(f, v);
      if (err) {
        bot(err);
        return;
      }
      user(f.type === "date" ? new Date(v).toLocaleDateString("nl-NL") : v);
      fl.answers[f.name] = v;
    }
    advance();
  }

  function advance() {
    const fl = flowRef.current!;
    if (fl.editing) {
      fl.editing = false;
      showSummary();
      return;
    }
    fl.idx++;
    if (fl.idx < fl.def.fields.length) askCurrent();
    else if (fl.def.consent && !fl.agreed) askConsent();
    else showSummary();
  }

  function askConsent() {
    setInputKind("none");
    bot("Ga je akkoord met de verwerking van deze gegevens zoals beschreven in ons privacybeleid?", {
      links: [{ label: "Privacybeleid", to: "/privacy/" }],
    });
    setChips([
      {
        label: "Ik ga akkoord",
        primary: true,
        pick: () => {
          user("Ik ga akkoord");
          flowRef.current!.agreed = true;
          showSummary();
        },
      },
      { label: "Stoppen", pick: stopFlow },
    ]);
  }

  function showSummary() {
    const fl = flowRef.current!;
    const rows = fl.def.fields
      .map((f, index) => {
        const raw = fl.answers[f.name];
        const value = raw ? (f.type === "date" ? new Date(raw).toLocaleDateString("nl-NL") : raw) : "–";
        return { label: f.label, value, index, required: f.required };
      })
      .filter((r) => r.value !== "–" || r.required)
      .map(({ label, value, index }) => ({ label, value, index }));
    setInputKind("none");
    bot("Dit heb je ingevuld. Klopt alles? Met het potlood pas je een antwoord aan.", { kind: "summary", rows });
    setChips([
      { label: "Versturen", pick: submit, primary: true },
      { label: "Stoppen", pick: stopFlow },
    ]);
  }

  function editField(index: number) {
    const fl = flowRef.current;
    if (!fl) return;
    fl.idx = index;
    fl.editing = true;
    askCurrent();
  }

  async function submit() {
    const fl = flowRef.current;
    if (!fl) return;
    user("Versturen");
    setChips([]);
    setBusy(true);
    const fd = new FormData();
    fd.set("bron", "chatbot");
    fd.set("website", "");
    if (fl.agreed) fd.set("akkoord", "ja");
    for (const [k, v] of Object.entries(fl.answers)) fd.set(k, v);
    const res = PREVIEW ? ({ ok: true } as const) : await sendForm(fl.def.kind, fd);
    setBusy(false);
    if (res.ok) {
      track("generate_lead", { form_name: `Chatbot – ${fl.def.label}` });
      const first = String(fl.answers.voornaam ?? "").split(" ")[0];
      bot(
        `Bedankt${first && fl.def.id === "kennismaking" ? `, ${first}` : ""}! Je ${fl.def.id === "aanmelding" ? "aanmelding" : "aanvraag voor een kennismaking"} is verstuurd naar FundamentPlus. Je ontvangt een bevestiging per e-mail en we nemen zo snel mogelijk contact met je op.${PREVIEW ? " (Dit is de preview: er is niets echt verstuurd.)" : ""}`,
      );
      flowRef.current = null;
      mainChips();
    } else {
      bot(`${res.message ?? "Het versturen is niet gelukt."} Je antwoorden zijn bewaard, je kunt het opnieuw proberen.`, {
        links: [ACTION_LINKS.bellen, ACTION_LINKS.contact],
      });
      setChips([
        { label: "Opnieuw versturen", pick: submit, primary: true },
        { label: "Stoppen", pick: stopFlow },
      ]);
    }
  }

  // ---------- Vrije vragen ----------
  async function ask(text: string) {
    user(text);
    if (GREETING_RE.test(text.trim())) {
      bot("Hoi! Waarmee kan ik je helpen? Stel gerust je vraag, of kies een onderwerp.");
      mainChips();
      return;
    }
    if (THANKS_RE.test(text.trim())) {
      bot("Graag gedaan! Kan ik je nog ergens anders mee helpen?");
      mainChips();
      return;
    }
    if (SELFHARM_RE.test(text)) bot(SELFHARM_TEXT, { kind: "emergency", links: SELFHARM_LINKS });
    else if (EMERGENCY_RE.test(text)) bot(EMERGENCY_TEXT, { kind: "emergency", links: EMERGENCY_LINKS });
    history.current.push({ role: "user", content: text });
    setBusy(true);
    setChips([]);
    const res = await sendChat(history.current);
    setBusy(false);
    if (res.ok) {
      const actions = res.actions.filter((a): a is ChatAction => a in ACTION_LINKS);
      history.current.push({ role: "assistant", content: res.answer });
      bot(res.answer, { links: actionLinks(actions) });
      actionChips(actions);
      track("chat_question", { source: "ai" });
      return;
    }
    // Zonder AI: zoeken in alle tekst van de website.
    const kb = await searchKb(text);
    if (kb.answer) {
      history.current.push({ role: "assistant", content: kb.answer.text });
      bot(kb.answer.text, { links: [...kb.answer.links, ...actionLinks(kb.answer.actions)] });
      actionChips(kb.answer.actions);
      track("chat_question", { source: "website" });
    } else if (kb.suggestions.length) {
      bot(BOT.suggest, { links: [ACTION_LINKS.bellen, ACTION_LINKS.contact] });
      setInputKind("free");
      setChips([
        ...kb.suggestions.map((d) => ({ label: d.label.length > 60 ? d.label.slice(0, 57) + "…" : d.label, pick: () => showDoc(d) })),
        menuChip,
      ]);
      track("chat_question", { source: "suggesties" });
    } else {
      bot(BOT.unknown, { links: [ACTION_LINKS.bellen, ACTION_LINKS.contact] });
      actionChips([]);
      track("chat_question", { source: "onbekend" });
    }
  }

  function showDoc(d: KbDoc) {
    user(d.label);
    const a = answerFor(d, d.label);
    history.current.push({ role: "user", content: d.label }, { role: "assistant", content: a.text });
    bot(a.text, { links: [...a.links, ...actionLinks(a.actions)] });
    actionChips(a.actions);
  }

  function submitInput() {
    const v = input.trim();
    if (busy) return;
    if (flowRef.current && inputKind !== "free" && inputKind !== "none") {
      setInput("");
      handleAnswer(v);
      return;
    }
    if (!v) return;
    setInput("");
    void ask(v.slice(0, 1000));
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitInput();
    }
  };

  const closeOnNarrow = () => {
    if (window.innerWidth < 640) onClose();
  };

  const linkCls = "inline-flex items-center gap-1.5 rounded-full bg-plum-soft px-3 py-1.5 text-[14px] font-bold text-plum hover:bg-[#EED3EA]";
  const renderLinks = (links?: ChatLink[]) =>
    links?.length ? (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {links.map((l) =>
          l.to ? (
            <Link key={l.label} to={l.to} onClick={closeOnNarrow} className={linkCls}>
              {l.label}
            </Link>
          ) : (
            <a key={l.label} href={l.href} className={linkCls}>
              {l.href?.startsWith("tel:") && <Phone size={13} aria-hidden="true" />}
              {l.label}
            </a>
          ),
        )}
      </div>
    ) : null;

  const placeholder = inputKind === "free" ? "Stel je vraag…" : inputKind === "none" ? "Kies hierboven een optie" : "Typ je antwoord…";
  const lastBot = [...msgs].reverse().find((m) => m.from === "bot")?.id;

  return (
    <div
      role="dialog"
      aria-label="Chat met de digitale assistent van FundamentPlus"
      aria-hidden={!open}
      className={`${open ? "flex" : "hidden"} fixed inset-0 z-50 flex-col bg-paper sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,calc(100vh-48px))] sm:w-[410px] sm:overflow-hidden sm:rounded-[1.75rem] sm:shadow-[0_24px_60px_-12px_rgba(36,32,42,.45)]`}
    >
      <header className="flex items-center gap-3 chat-gradient px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] text-white">
        <BotIcon />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[20px] font-bold leading-none">{BOT.name}</p>
          <p className="mt-1 truncate text-[13px] text-white/95">{BOT.subtitle}</p>
        </div>
        <a href={SITE.phoneHref} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10" aria-label={`Bel FundamentPlus: ${SITE.phone}`}>
          <Phone size={19} aria-hidden="true" />
        </a>
        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10" aria-label="Chat sluiten">
          <X size={22} aria-hidden="true" />
        </button>
      </header>

      <div ref={logRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {msgs.map((m) => {
          if (m.from === "user")
            return (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1.25rem] rounded-br-md chat-gradient px-4 py-2.5 text-[15px] text-white">{m.text}</p>
              </div>
            );
          return (
            <div key={m.id} className="flex items-end gap-2">
              <span className={m.id === lastBot ? "" : "invisible"} aria-hidden="true">
                <BotIcon size="h-8 w-8" inner="w-[18px]" />
              </span>
              <div
                className={`max-w-[85%] rounded-[1.25rem] rounded-bl-md px-4 py-2.5 text-[15px] leading-relaxed ${
                  m.kind === "emergency" ? "bg-[#FDE8EE] text-[#6B0F2E] ring-1 ring-[#B5006B]/30" : "bg-white text-ink shadow-[0_1px_2px_rgba(36,32,42,.08)]"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.meta && <p className="mt-1 text-[12.5px] text-mute">{m.meta}</p>}
                {m.rows && (
                  <dl className="mt-2 text-[14px]">
                    {m.rows.map((r) => (
                      <div key={r.index} className="flex items-start gap-2 border-t border-ink/10 py-2">
                        <div className="min-w-0 flex-1">
                          <dt className="text-mute">{r.label}</dt>
                          <dd className="break-words font-semibold">{r.value}</dd>
                        </div>
                        <button
                          type="button"
                          onClick={() => editField(r.index)}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-plum hover:bg-plum-soft"
                          aria-label={`Wijzig: ${r.label}`}
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </dl>
                )}
                {renderLinks(m.links)}
              </div>
            </div>
          );
        })}
        {busy && (
          <div className="flex items-end gap-2" aria-label="De assistent typt">
            <BotIcon size="h-8 w-8" inner="w-[18px]" />
            <span className="flex gap-1 rounded-[1.25rem] rounded-bl-md bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(36,32,42,.08)]">
              {["#9D258F", "#ED008C", "#FF8804"].map((c, i) => (
                <span key={c} className="h-2 w-2 animate-bounce rounded-full" style={{ background: c, animationDelay: `${i * 120}ms` }} />
              ))}
            </span>
          </div>
        )}
        {!busy && chips.length > 0 && (
          <div className="flex flex-wrap gap-2 pl-10 pt-1">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.pick}
                className={`inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-left text-[14px] font-bold transition-colors ${
                  c.primary ? "bg-sun text-ink hover:bg-[#ff9a2a]" : "bg-white text-ink ring-1 ring-ink/15 hover:bg-plum-soft"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitInput();
        }}
        className="border-t border-ink/10 bg-white px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5"
      >
        <div className="flex items-end gap-2">
          <label htmlFor="fp-chat-input" className="sr-only">
            {placeholder}
          </label>
          {inputKind === "free" || inputKind === "textarea" || inputKind === "none" ? (
            <textarea
              id="fp-chat-input"
              ref={inputRef}
              rows={inputKind === "textarea" ? 3 : 1}
              value={input}
              disabled={inputKind === "none" || busy}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={inputKind === "textarea" ? 5000 : 1000}
              placeholder={placeholder}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-ink/15 bg-paper px-4 py-2.5 text-[16px] text-ink focus:border-sky focus:outline-none disabled:opacity-60"
            />
          ) : (
            <input
              id="fp-chat-input"
              ref={inputRef}
              type={inputKind}
              value={input}
              disabled={busy}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={200}
              inputMode={inputKind === "tel" ? "tel" : inputKind === "email" ? "email" : undefined}
              autoComplete={inputKind === "email" ? "email" : inputKind === "tel" ? "tel" : "off"}
              placeholder={placeholder}
              className="min-h-[44px] flex-1 rounded-2xl border border-ink/15 bg-paper px-4 py-2.5 text-[16px] text-ink focus:border-sky focus:outline-none"
            />
          )}
          <button
            type="submit"
            disabled={busy || inputKind === "none"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full chat-gradient text-white transition duration-300 disabled:opacity-40"
            aria-label="Versturen"
          >
            <ArrowUp size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 px-1 text-[12px] leading-snug text-mute">
          {BOT.privacyNote}{" "}
          <Link to="/privacy/" onClick={closeOnNarrow} className="underline underline-offset-2">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link to="/contact/" onClick={closeOnNarrow} className="underline underline-offset-2">
            Contactformulier
          </Link>
        </p>
      </form>
    </div>
  );
}
