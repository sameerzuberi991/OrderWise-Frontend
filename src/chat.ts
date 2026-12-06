// The retailer's chats: one with each distributor they pick, all over one WebSocket.
// The ordering agent answers every chat for that distributor.
//
// Protocol (backend app/routers/messages.py): the first frame carries the login
// token; the server answers "ready" once it is listening, then pushes every new
// message in any of this login's chats (the retailer's own, echoed for other tabs,
// and the agent's replies), each with its distributor_id. Sends are acked with the
// stored message. When the socket is down, sending falls back to POST /messages and
// the open chat reloads on reconnect.
import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, api, errorText, getToken } from './api';
import { useAssistantChat, useMarks } from './chatExtras';
import type { ChatMessage, ChatServerFrame, Conversation } from './types';

export type ChatStatus = 'connecting' | 'live' | 'offline';

/** A message the retailer typed that the server has not stored yet. */
export interface PendingMessage {
  id: string;
  text: string;
  failed: boolean;
  /** The chat it was typed in. */
  distributorId: number;
}

const RETRY_MAX_MS = 15_000;
const REPLY_POLL_MS = 2_500; // how often to re-read the open chat while a reply is missing
const REPLY_WAIT_MS = 45_000; // and for how long after the retailer's message
const NOT_LOGGED_IN = 4401; // the server's close code for a missing or expired token

function chatSocketUrl(): string {
  return `${API_URL.replace(/^http/, 'ws')}/messages/ws`;
}

/** A random id for a message, so a retried send is stored once. */
export function newMessageId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16)); // randomUUID needs https or localhost
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** A chat's messages plus new ones, deduped by id and kept in order. */
export function mergeInto<M extends { id: number }>(list: M[] | undefined, add: M[]): M[] {
  const byId = new Map((list ?? []).map((m) => [m.id, m]));
  for (const m of add) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

/**
 * The chat WebSocket, open while the page is: it logs in with its first frame, hands
 * every frame the server sends to `onFrame` ("ready" too, the moment to catch up on
 * anything missed), and reconnects with backoff when it drops. `onLoggedOut` runs
 * when the server refuses the login.
 */
export function useChatSocket<F extends { type: string }>(
  onFrame: (frame: F, ws: WebSocket) => void,
  onLoggedOut: () => void,
) {
  const [status, setStatus] = useState<ChatStatus>('connecting');
  const socket = useRef<WebSocket | null>(null);
  const handlers = useRef({ onFrame, onLoggedOut });
  handlers.current = { onFrame, onLoggedOut };

  useEffect(() => {
    let stopped = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      setStatus('connecting');
      const ws = new WebSocket(chatSocketUrl());
      socket.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token: getToken() }));
      ws.onmessage = (event) => {
        let frame: F;
        try {
          frame = JSON.parse(event.data as string) as F;
        } catch {
          return;
        }
        if (frame.type === 'ready') {
          retries = 0;
          setStatus('live');
        }
        handlers.current.onFrame(frame, ws);
      };
      ws.onclose = (event) => {
        if (socket.current === ws) socket.current = null;
        if (stopped) return;
        setStatus('offline');
        if (event.code === NOT_LOGGED_IN) {
          handlers.current.onLoggedOut();
          return;
        }
        timer = setTimeout(connect, Math.min(1000 * 2 ** retries++, RETRY_MAX_MS));
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.current?.close();
    };
  }, []);

  return { status, socket };
}

function sendFrame(p: PendingMessage): string {
  return JSON.stringify({ type: 'send', id: p.id, text: p.text, distributor_id: p.distributorId });
}

export function useChats() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoaded, setConversationsLoaded] = useState(false);
  /** Messages per chat, keyed by distributor id. */
  const [threads, setThreads] = useState<Record<number, ChatMessage[]>>({});
  /** Chats whose history has been read at least once. */
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  /** Their own assistant chat, and what they starred or pinned anywhere. */
  const assistant = useAssistantChat();
  const marks = useMarks();

  const pendingRef = useRef<PendingMessage[]>([]);
  pendingRef.current = pending;
  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;
  const openRef = useRef<number | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      setConversations(await api<Conversation[]>('/messages/conversations'));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setConversationsLoaded(true);
    }
  }, []);

  /** Add stored messages to their chats, settle the sends they answer, and move their
   *  chats to the top of the list. `chatId` names the chat for old messages that don't. */
  const merge = useCallback(
    (incoming: ChatMessage[], chatId?: number) => {
      const byChat = new Map<number, ChatMessage[]>();
      for (const m of incoming) {
        const id = m.distributor_id ?? chatId;
        if (id == null) continue;
        byChat.set(id, [...(byChat.get(id) ?? []), { ...m, distributor_id: id }]);
      }
      if (byChat.size === 0) return;

      setThreads((prev) => {
        const next = { ...prev };
        for (const [id, list] of byChat) next[id] = mergeInto(prev[id], list);
        return next;
      });
      const settled = new Set(incoming.map((m) => m.client_id).filter(Boolean));
      setPending((prev) => prev.filter((p) => !settled.has(p.id)));

      // A chat the list doesn't have yet (the first message to a new distributor): reload it.
      const listed = new Set(conversationsRef.current.map((c) => c.distributor.id));
      if ([...byChat.keys()].some((id) => !listed.has(id))) {
        void loadConversations();
        return;
      }
      setConversations((prev) =>
        prev
          .map((c) => {
            const newest = byChat.get(c.distributor.id)?.reduce((a, b) => (b.id > a.id ? b : a));
            return newest && newest.id > c.last_message.id ? { ...c, last_message: newest } : c;
          })
          .sort((a, b) => b.last_message.id - a.last_message.id),
      );
    },
    [loadConversations],
  );

  const loadThread = useCallback(
    async (distributorId: number) => {
      try {
        merge(await api<ChatMessage[]>(`/messages?distributor_id=${distributorId}&limit=100`), distributorId);
        setError(null);
      } catch (err) {
        setError(errorText(err));
      } finally {
        setLoaded((prev) => (prev[distributorId] ? prev : { ...prev, [distributorId]: true }));
      }
    },
    [merge],
  );

  /** The chat on screen (null: none). Reads its history now and after every reconnect. */
  const openThread = useCallback(
    (distributorId: number | null) => {
      openRef.current = distributorId;
      setOpenId(distributorId);
      if (distributorId != null) void loadThread(distributorId);
    },
    [loadThread],
  );

  // The chat list, straight away (not only once the socket is up).
  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const { status, socket } = useChatSocket<ChatServerFrame>(
    (frame, ws) => {
      if (frame.type === 'ready') {
        // Catch up on anything missed while disconnected.
        void loadConversations();
        if (openRef.current != null) void loadThread(openRef.current);
        void assistant.load();
        void marks.load();
        // Anything typed while disconnected goes now; the server stores a retry once.
        for (const p of pendingRef.current) if (!p.failed) ws.send(sendFrame(p));
      } else if (frame.type === 'message' || frame.type === 'ack') {
        merge([frame.message]);
      } else if (frame.type === 'assistant') {
        assistant.merge([frame.message]);
      } else if (frame.type === 'error') {
        setError(frame.error);
        if (frame.id) setPending((prev) => prev.map((x) => (x.id === frame.id ? { ...x, failed: true } : x)));
      }
    },
    () => void loadConversations(), // a 401 there ends the session and returns to login
  );

  const sendOverRest = useCallback(
    async (p: PendingMessage) => {
      try {
        const stored = await api<ChatMessage>('/messages', {
          method: 'POST',
          body: JSON.stringify({ id: p.id, text: p.text, distributor_id: p.distributorId }),
        });
        merge([stored], p.distributorId);
      } catch (err) {
        setError(errorText(err));
        setPending((prev) => prev.map((x) => (x.id === p.id ? { ...x, failed: true } : x)));
      }
    },
    [merge],
  );

  const transmit = useCallback(
    (p: PendingMessage) => {
      const ws = socket.current;
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(sendFrame(p));
      else void sendOverRest(p);
    },
    [sendOverRest, socket],
  );

  // Safety net for the live push: while the open chat's newest message is the retailer's
  // and no reply has come, re-read that chat now and then. With Redis pushing normally the
  // reply arrives first and this never fires; it covers a push that was lost.
  const openMessages = openId != null ? threads[openId] : undefined;
  const newest = openMessages?.[openMessages.length - 1];
  useEffect(() => {
    if (openId == null || !newest || newest.direction !== 'in') return;
    if (Date.now() - new Date(newest.created_at).getTime() > REPLY_WAIT_MS) return;
    const timer = setTimeout(() => void loadThread(openId), REPLY_POLL_MS);
    return () => clearTimeout(timer);
  }, [openId, newest, loadThread]);

  const send = useCallback(
    (distributorId: number, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const p: PendingMessage = { id: newMessageId(), text: trimmed, failed: false, distributorId };
      setPending((prev) => [...prev, p]);
      setError(null);
      transmit(p);
    },
    [transmit],
  );

  const retry = useCallback(
    (id: string) => {
      const p = pendingRef.current.find((x) => x.id === id);
      if (!p) return;
      setPending((prev) => prev.map((x) => (x.id === id ? { ...x, failed: false } : x)));
      transmit({ ...p, failed: false });
    },
    [transmit],
  );

  return {
    conversations,
    conversationsLoaded,
    threads,
    loaded,
    pending,
    status,
    error,
    openThread,
    send,
    retry,
    assistant,
    marks,
  };
}

export type Chats = ReturnType<typeof useChats>;
