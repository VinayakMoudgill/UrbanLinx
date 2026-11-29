"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { API_URL, getAccessToken, refreshAccess } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Find me an electrician",
  "What bakeries are there?",
  "How do I pay for an order?",
  "What's the status of my orders?",
];

// Access tokens are short-lived; refresh if it's missing or about to expire.
async function freshToken(loggedIn: boolean): Promise<string | null> {
  if (!loggedIn) return null;
  const t = getAccessToken();
  if (t) {
    try {
      const { exp } = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (exp * 1000 - Date.now() > 30_000) return t;
    } catch {
      /* fall through to refresh */
    }
  }
  return refreshAccess();
}

// Minimal, safe markdown: **bold**, [text](/internal/path), lists and line breaks.
function renderInline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((p, i) => {
    const bold = p.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={`${key}-${i}`}>{bold[1]}</strong>;
    const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      return link[2].startsWith("/") && !link[2].startsWith("//") ? (
        <Link key={`${key}-${i}`} href={link[2]} className="font-medium text-brand-700 underline underline-offset-2">
          {link[1]}
        </Link>
      ) : (
        <Fragment key={`${key}-${i}`}>{link[1]}</Fragment>
      );
    }
    return <Fragment key={`${key}-${i}`}>{p}</Fragment>;
  });
}

function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const item = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/);
        if (item)
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-brand-600">•</span>
              <span>{renderInline(item[1], `l${i}`)}</span>
            </div>
          );
        if (!line.trim()) return <div key={i} className="h-2" />;
        return <div key={i}>{renderInline(line.replace(/^#+\s*/, ""), `l${i}`)}</div>;
      })}
    </>
  );
}

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // A different account shouldn't see the previous user's conversation.
  useEffect(() => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
  }, [user?.id]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    setError(null);
    setInput("");
    const history: Msg[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setBusy(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const token = await freshToken(Boolean(user));
      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        credentials: "include",
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const ev of events) {
          if (!ev.startsWith("data: ")) continue;
          const data = JSON.parse(ev.slice(6));
          if (data.type === "text") {
            reply += data.text;
            setMessages([...history, { role: "assistant", content: reply }]);
          } else if (data.type === "error") {
            throw new Error(data.message);
          }
        }
      }
      if (!reply) throw new Error("No reply received. Please try again.");
    } catch (e: any) {
      if (ctrl.signal.aborted) return;
      setError(e.message || "Something went wrong.");
      // Drop the empty/partial assistant turn so the user can retry cleanly.
      setMessages((m) => (m[m.length - 1]?.role === "assistant" && !m[m.length - 1].content ? m.slice(0, -1) : m));
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setBusy(false);
      }
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setBusy(false);
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="UrbanLinx assistant"
          className="fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100vh-8rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between bg-brand-600 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">Linx · UrbanLinx assistant</p>
              <p className="text-xs text-brand-100">Ask about vendors, services or your orders</p>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button onClick={reset} className="rounded-md px-2 py-1 text-xs hover:bg-brand-700" title="New chat">
                  New chat
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-1 text-lg leading-none hover:bg-brand-700"
                aria-label="Close chat"
              >
                ×
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4 text-sm">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-slate-700 shadow-sm">
                  Hi{user ? ` ${user.name.split(" ")[0]}` : ""}! I can help you find local vendors and services, explain how
                  ordering and payment work{user ? ", or check on your orders" : ""}.
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.filter((s) => user || !s.includes("my orders")).map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs text-brand-700 hover:bg-brand-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-brand-600 px-3 py-2 text-white">
                  {m.content}
                </div>
              ) : m.content ? (
                <div key={i} className="max-w-[90%] space-y-0.5 rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-slate-700 shadow-sm">
                  <Markdown text={m.content} />
                </div>
              ) : (
                <div key={i} className="flex w-14 gap-1 rounded-2xl rounded-tl-sm bg-white px-3 py-3 shadow-sm" aria-label="Typing">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
              )
            )}
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Type your question…"
              className="max-h-28 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat assistant"}
        className="fixed bottom-6 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700"
      >
        {open ? (
          <span className="text-2xl leading-none">×</span>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-9 6 2.5-3H19a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" />
          </svg>
        )}
      </button>
    </>
  );
}
