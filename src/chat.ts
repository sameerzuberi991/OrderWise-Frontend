// The retailer's in-app chat with the ordering agent, over one WebSocket.
//
// Protocol (backend app/routers/messages.py): the first frame carries the login
// token; the server answers "ready" once it is listening, then pushes every new
// message in this chat (the retailer's own, echoed for other tabs, and the agent's
// replies). Sends are acked with the stored message. When the socket is down,
// sending falls back to POST /messages and the history reloads on reconnect.
import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, api, errorText, getToken } from './api';
import type { ChatMessage, ChatServerFrame } from './types';

export type ChatStatus = 'connecting' | 'live' | 'offline';

/** A message the retailer typed that the server has not stored yet. */
export interface PendingMessage {
  id: string;
  text: string;
  failed: boolean;
}

const RETRY_MAX_MS = 15_000;
const REPLY_POLL_MS = 2_500; // how often to re-read the history while a reply is missing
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

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>('connecting');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const pendingRef = useRef<PendingMessage[]>([]);
  pendingRef.current = pending;

  /** Add stored messages (deduped by id, kept in order) and drop what they settle. */
  const merge = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return;
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      for (const m of incoming) byId.set(m.id, m);
      return [...byId.values()].sort((a, b) => a.id - b.id);
    });
    const settled = new Set(incoming.map((m) => m.client_id).filter(Boolean));
    setPending((prev) => prev.filter((p) => !settled.has(p.id)));
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      merge(await api<ChatMessage[]>('/messages?limit=100'));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoaded(true);
    }
  }, [merge]);

  const sendOverRest = useCallback(
    async (p: PendingMessage) => {
      try {
        merge([await api<ChatMessage>('/messages', { method: 'POST', body: JSON.stringify({ id: p.id, text: p.text }) })]);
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
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'send', id: p.id, text: p.text }));
      else void sendOverRest(p);
    },
    [sendOverRest],
  );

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
        let frame: ChatServerFrame;
        try {
          frame = JSON.parse(event.data as string) as ChatServerFrame;
        } catch {
          return;
        }
        if (frame.type === 'ready') {
          retries = 0;
          setStatus('live');
          void loadHistory();
          // Anything typed while disconnected goes now; the server stores a retry once.
          for (const p of pendingRef.current) if (!p.failed) ws.send(JSON.stringify({ type: 'send', id: p.id, text: p.text }));
        } else if (frame.type === 'message' || frame.type === 'ack') {
          merge([frame.message]);
        } else if (frame.type === 'error') {
          setError(frame.error);
          if (frame.id) setPending((prev) => prev.map((x) => (x.id === frame.id ? { ...x, failed: true } : x)));
        }
      };
      ws.onclose = (event) => {
        if (socket.current === ws) socket.current = null;
        if (stopped) return;
        setStatus('offline');
        if (event.code === NOT_LOGGED_IN) {
          void loadHistory(); // a 401 there ends the session and returns to login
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
  }, [loadHistory, merge]);

  // Safety net for the live push: while the newest message is the retailer's and no
  // reply has come, re-read the history now and then. With Redis pushing normally the
  // reply arrives first and this never fires; it covers a push that was lost.
  const newest = messages.length ? messages[messages.length - 1] : undefined;
  useEffect(() => {
    if (!newest || newest.direction !== 'in') return;
    if (Date.now() - new Date(newest.created_at).getTime() > REPLY_WAIT_MS) return;
    const timer = setTimeout(() => void loadHistory(), REPLY_POLL_MS);
    return () => clearTimeout(timer);
  }, [newest, loadHistory]);

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const p: PendingMessage = { id: newMessageId(), text: trimmed, failed: false };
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

  return { messages, pending, status, loaded, error, send, retry };
}
