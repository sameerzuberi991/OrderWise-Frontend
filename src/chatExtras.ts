// What every login's chats share, shops and distributors alike: their own assistant chat
// (notes, reminders, questions about the notes), and starring, pinning and forwarding
// messages in any chat. Stars and pins are personal: the other side of a chat never
// sees them. The chat hooks (chat.ts, distributorChat.ts) own one of each and feed them
// the "assistant" frames from their WebSocket.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorText } from './api';
import { mergeInto, newMessageId } from './chat';
import type { MessageAction, PendingBubble } from './components/chatUi';
import type { AssistantMessage, ChatPlace, MarkedMessage, MessageKind } from './types';

export const ASSISTANT_NAME = 'My Assistant';
export const ASSISTANT_PLACE: ChatPlace = { kind: 'assistant', id: null };

// ---------------------------------------------------------------- the assistant chat
export function useAssistantChat() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<PendingBubble[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** Notes sent and not yet answered by the server: the assistant may be writing a reply. */
  const [inFlight, setInFlight] = useState(0);
  const pendingRef = useRef<PendingBubble[]>([]);
  pendingRef.current = pending;

  const merge = useCallback((incoming: AssistantMessage[]) => {
    if (incoming.length === 0) return;
    setMessages((prev) => mergeInto(prev, incoming));
    const settled = new Set(incoming.map((m) => m.client_id).filter(Boolean));
    if (settled.size) setPending((prev) => prev.filter((p) => !settled.has(p.id)));
  }, []);

  const load = useCallback(async () => {
    try {
      merge(await api<AssistantMessage[]>('/messages/assistant?limit=100'));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoaded(true);
    }
  }, [merge]);

  // Straight away: the chat list shows its last message.
  useEffect(() => {
    void load();
  }, [load]);

  const post = useCallback(
    async (p: PendingBubble) => {
      setInFlight((n) => n + 1);
      try {
        const body = JSON.stringify({ id: p.id, text: p.text });
        merge([await api<AssistantMessage>('/messages/assistant', { method: 'POST', body })]);
        void load(); // the reply, in case its live push was missed
      } catch (err) {
        setError(errorText(err));
        setPending((prev) => prev.map((x) => (x.id === p.id ? { ...x, failed: true } : x)));
      } finally {
        setInFlight((n) => n - 1);
      }
    },
    [merge, load],
  );

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const p: PendingBubble = { id: newMessageId(), text: trimmed, failed: false };
      setPending((prev) => [...prev, p]);
      setError(null);
      void post(p);
    },
    [post],
  );

  const retry = useCallback(
    (id: string) => {
      const p = pendingRef.current.find((x) => x.id === id);
      if (!p) return;
      setPending((prev) => prev.map((x) => (x.id === id ? { ...x, failed: false } : x)));
      void post({ ...p, failed: false });
    },
    [post],
  );

  // Typing dots once the note is stored (no longer pending) while the server still works on it.
  const thinking = inFlight > 0 && pending.every((p) => p.failed);
  return { messages, loaded, pending, error, thinking, load, merge, send, retry };
}

export type AssistantChat = ReturnType<typeof useAssistantChat>;

// ---------------------------------------------------------------- stars and pins
export function samePlace(a: ChatPlace, b: ChatPlace): boolean {
  return a.kind === b.kind && (a.id ?? null) === (b.id ?? null);
}

function markKey(kind: MessageKind, id: number): string {
  return `${kind}:${id}`;
}

export function useMarks() {
  const [marks, setMarks] = useState<MarkedMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setMarks(await api<MarkedMessage[]>('/messages/marks'));
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const byKey = useMemo(() => new Map(marks.map((m) => [markKey(m.kind, m.message_id), m])), [marks]);
  const isStarred = useCallback((kind: MessageKind, id: number) => byKey.get(markKey(kind, id))?.starred_at != null, [byKey]);
  const isPinned = useCallback((kind: MessageKind, id: number) => byKey.get(markKey(kind, id))?.pinned_at != null, [byKey]);
  /** A chat's pinned messages, the latest pinned first. */
  const pinsIn = useCallback(
    (place: ChatPlace) =>
      marks
        .filter((m) => m.pinned_at != null && samePlace(m.chat, place))
        .sort((a, b) => (b.pinned_at ?? '').localeCompare(a.pinned_at ?? '')),
    [marks],
  );
  const starred = useMemo(
    () => marks.filter((m) => m.starred_at != null).sort((a, b) => (b.starred_at ?? '').localeCompare(a.starred_at ?? '')),
    [marks],
  );

  const change = useCallback(
    async (kind: MessageKind, id: number, to: { starred?: boolean; pinned?: boolean }) => {
      try {
        const updated = await api<MarkedMessage>(`/messages/marks/${kind}/${id}`, {
          method: 'PUT',
          body: JSON.stringify(to),
        });
        setMarks((prev) => {
          const rest = prev.filter((m) => !(m.kind === kind && m.message_id === id));
          return updated.starred_at || updated.pinned_at ? [updated, ...rest] : rest;
        });
        setError(null);
        if (to.pinned) void load(); // a fourth pin in a chat unpins its oldest
      } catch (err) {
        setError(errorText(err));
      }
    },
    [load],
  );

  return { marks, starred, error, load, isStarred, isPinned, pinsIn, change };
}

export type Marks = ReturnType<typeof useMarks>;

// ---------------------------------------------------------------- forwarding
/** A message someone chose to forward. */
export interface ForwardSource {
  kind: MessageKind;
  id: number;
  text: string;
}

/** Send a copy of the message into each chat; returns how many it went to. */
export async function forwardMessage(source: ForwardSource, to: ChatPlace[]): Promise<number> {
  const { sent } = await api<{ sent: number }>('/messages/forward', {
    method: 'POST',
    body: JSON.stringify({ id: newMessageId(), kind: source.kind, message_id: source.id, to }),
  });
  return sent;
}

/** The star, pin and forward props a Thread needs for messages of one kind. */
export function markProps<M extends { id: number; text: string }>(
  kind: MessageKind,
  marks: Marks,
  onForward: (source: ForwardSource) => void,
) {
  return {
    starred: (m: M) => marks.isStarred(kind, m.id),
    pinned: (m: M) => marks.isPinned(kind, m.id),
    onAction: (m: M, action: MessageAction) => {
      if (action === 'star') void marks.change(kind, m.id, { starred: !marks.isStarred(kind, m.id) });
      else if (action === 'pin') void marks.change(kind, m.id, { pinned: !marks.isPinned(kind, m.id) });
      else if (action === 'forward') onForward({ kind, id: m.id, text: m.text });
    },
  };
}

/** A message to scroll to and flash: from a starred message's link (?m=) or a pinned bar. */
export function useFocus(fromRoute: number | null) {
  const [focus, setFocus] = useState<{ id: number; seq: number } | null>(null);
  const focusOn = useCallback((id: number) => setFocus((f) => ({ id, seq: (f?.seq ?? 0) + 1 })), []);
  useEffect(() => {
    if (fromRoute != null) focusOn(fromRoute);
  }, [fromRoute, focusOn]);
  return { focus, focusOn };
}
