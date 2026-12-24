"use client";
import { useEffect, useRef, useState } from "react";
import { IconMessageCircle, IconSend, IconX } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { trackEvent } from "@/lib/client/gtag";

// The chat bubble and window on Doorstep pages. Answers come from /api/chat. The chat is kept in this
// browser tab only, so it survives moving between pages. Microsoft Clarity never records it (data-clarity-mask).

export const OPEN_CHAT = "doorstep:open-chat";
type Msg = { role: "user" | "assistant"; text: string };

const KEY = "doorstep_chat";
const MAX_MESSAGES = 40;
const starters = ["How much does it cost?", "Do you serve my area?", "How does the free trial work?", "I'd like to talk to a person"];

function saved(): Msg[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const { phone, phoneHref, email } = residential.contact;
const linkable = /((?:https?:\/\/)?(?:www\.)?yourdoorstepdisposal\.com(?:\/[\w\-/#]*)?|(?:https?:\/\/)?(?:www\.)?valetwastedisposal\.com|contact@yourdoorstepdisposal\.com|619-324-8875)/g;

// Turns only our own pages, phone number and email into links.
function Linked({ text, onPage }: { text: string; onPage: () => void }) {
  const cls = "font-semibold text-res-teal-dark underline underline-offset-2 break-words";
  return text.split(linkable).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part === phone) return <a key={i} href={`tel:${phoneHref}`} className={`${cls} whitespace-nowrap`}>{part}</a>;
    if (part === email) return <a key={i} href={`mailto:${email}`} className={cls}>{part}</a>;
    if (part.includes("valetwastedisposal.com")) return <a key={i} href="https://valetwastedisposal.com" className={cls}>{part}</a>;
    const path = part.replace(/^.*?yourdoorstepdisposal\.com/, "") || "/";
    return <a key={i} href={path} onClick={onPage} className={cls}>{part}</a>;
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const bubble = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const show = () => {
      setMessages((m) => (m.length ? m : saved()));
      setOpen(true);
      trackEvent("open_chat");
    };
    window.addEventListener(OPEN_CHAT, show);
    return () => window.removeEventListener(OPEN_CHAT, show);
  }, []);

  useEffect(() => {
    if (open) box.current?.focus();
  }, [open]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [open, messages, busy, error]);

  function close() {
    setOpen(false);
    setTimeout(() => bubble.current?.focus());
  }

  async function send(said: string) {
    const question = said.trim();
    if (!question || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: question }];
    setMessages(next);
    setText("");
    setError("");
    setBusy(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: next }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (res?.ok && data?.reply) {
      const all: Msg[] = [...next, { role: "assistant", text: data.reply }];
      setMessages(all);
      try {
        sessionStorage.setItem(KEY, JSON.stringify(all));
      } catch {}
    } else {
      // Put the question back so they can try again.
      setMessages(messages);
      setText(question);
      setError(data?.error ?? `Something went wrong. Please call or text ${phone}.`);
    }
  }

  function startOver() {
    setMessages([]);
    setError("");
    try {
      sessionStorage.removeItem(KEY);
    } catch {}
    box.current?.focus();
  }

  if (!open) {
    return (
      <button
        ref={bubble}
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_CHAT))}
        className="fixed right-4 bottom-24 md:right-6 md:bottom-6 z-40 inline-flex items-center gap-2 rounded-full bg-res-navy p-3.5 md:px-4 md:py-3 font-semibold text-white shadow-lg ring-2 ring-white/70 hover:bg-res-teal-dark"
      >
        <IconMessageCircle size={22} aria-hidden="true" /> <span className="sr-only md:not-sr-only">Chat</span>
      </button>
    );
  }

  const full = messages.length >= MAX_MESSAGES;
  const said = "max-w-[85%] rounded-2xl px-4 py-2.5 whitespace-pre-line [overflow-wrap:anywhere]";
  return (
    <div
      role="dialog"
      aria-label="Chat with Doorstep Disposal"
      data-clarity-mask="true"
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="fixed inset-0 z-50 flex flex-col bg-white text-[15px] text-res-navy md:inset-auto md:right-6 md:bottom-6 md:h-[min(36rem,calc(100vh-3rem))] md:w-[24rem] md:overflow-hidden md:rounded-2xl md:border md:border-slate-200 md:shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 bg-res-navy px-4 py-3 text-white">
        <div>
          <p className="font-bold">Doorstep Disposal</p>
          <p className="text-xs text-white/80">Automated assistant</p>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && !busy && (
            <button type="button" onClick={startOver} className="rounded-full px-3 py-2 text-xs font-semibold hover:bg-white/10">Start over</button>
          )}
          <button type="button" onClick={close} aria-label="Close chat" className="rounded-full p-2 hover:bg-white/10"><IconX size={22} aria-hidden="true" /></button>
        </div>
      </div>

      <div ref={list} className="flex-1 overflow-y-auto px-4 py-4" role="log" aria-live="polite">
        <div className="grid grid-cols-1 gap-3">
          <p className={`${said} bg-res-mist`}>Hi! I&apos;m an automated assistant. Ask me about pricing, our service area or how it works.</p>
          {messages.map((m, i) => (
            <p key={i} className={`${said} ${m.role === "user" ? "justify-self-end bg-res-navy text-white" : "bg-res-mist"}`}>
              {m.role === "user" ? m.text : <Linked text={m.text} onPage={() => window.innerWidth < 768 && setOpen(false)} />}
            </p>
          ))}
          {busy && <p className={`${said} animate-pulse bg-res-mist text-slate-600`}>Typing…</p>}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          {!messages.length && !busy && (
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-full border-2 border-res-teal-dark px-3 py-1.5 text-sm font-semibold text-res-teal-dark hover:bg-res-teal-dark hover:text-white">{s}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="border-t border-slate-200 px-4 pt-3 pb-4"
      >
        {/* Shown before anyone types. Keep in step with the chat section of the privacy notice. */}
        <p className="mb-2 text-xs text-slate-600">
          Chats are answered by AI from Anthropic. If you ask us to contact you, our team gets a copy. By chatting, you agree to our{" "}
          <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Notice</a>. Please don&apos;t send card numbers or gate codes.
        </p>
        {full ? (
          <p className="text-sm">This chat is full. Start over, or call or text <a href={`tel:${phoneHref}`} className="font-semibold underline">{phone}</a>.</p>
        ) : (
          <div className="flex items-end gap-2">
            <label htmlFor="chat-text" className="sr-only">Your message</label>
            <textarea
              id="chat-text"
              ref={box}
              rows={1}
              maxLength={600}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(text);
                }
              }}
              placeholder="Type your question"
              className="flex-1 min-w-0 resize-none rounded-2xl border border-slate-300 px-4 py-2.5 text-base focus:border-res-teal focus:outline-none [field-sizing:content] max-h-32"
            />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="shrink-0 rounded-full bg-res-teal-dark p-3 text-white hover:bg-res-navy disabled:opacity-50"><IconSend size={20} aria-hidden="true" /></button>
          </div>
        )}
      </form>
    </div>
  );
}
