// The distributor's chats: with shops (the OrderWise assistant answers the shop's
// messages; the distributor reads along and can write too) and with other distributors
// (people only). One WebSocket brings every new message and read receipt; sending goes
// over POST, the message showing as pending until the server has stored it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorText } from './api';
import { mergeInto, newMessageId, useChatSocket } from './chat';
import { useAssistantChat, useMarks } from './chatExtras';
import type { PendingBubble } from './components/chatUi';
import type { ChatMessage, DistributorServerFrame, InboxEntry, PeerChat, PeerMessage } from './types';

/** A chat with a shop (its retailer id) or with another distributor (their login id). */
export type ChatKind = 'shop' | 'distributor';
export interface ChatRef {
  kind: ChatKind;
  id: number;
}

export function chatKey(ref: ChatRef): string {
  return `${ref.kind}:${ref.id}`;
}

function refOf(key: string): ChatRef {
  const [kind, id] = key.split(':');
  return { kind: kind as ChatKind, id: Number(id) };
}

/** A message typed here that the server has not stored yet, and the chat it is in. */
export interface PendingSend extends PendingBubble {
  chat: string;
}

const SAFETY_POLL_LIVE_MS = 30_000; // the socket pushes everything; this only covers a lost push
const SAFETY_POLL_OFFLINE_MS = 5_000;

export function useDistributorChats(me: number) {
  const [shops, setShops] = useState<InboxEntry[]>([]);
  const [peers, setPeers] = useState<PeerChat[]>([]);
  const [listsLoaded, setListsLoaded] = useState(false);
  /** Messages per shop chat (retailer id) and per distributor chat (their login id). */
  const [shopThreads, setShopThreads] = useState<Record<number, ChatMessage[]>>({});
  const [peerThreads, setPeerThreads] = useState<Record<number, PeerMessage[]>>({});
  /** Chats (by key) whose history has been read at least once. */
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<PendingSend[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<ChatRef | null>(null);
  /** Their own assistant chat, and what they starred or pinned anywhere. */
  const assistant = useAssistantChat();
  const marks = useMarks();

  const openRef = useRef<ChatRef | null>(null);
  const pendingRef = useRef<PendingSend[]>([]);
  pendingRef.current = pending;
  const listedRef = useRef({ shops: new Set<number>(), peers: new Set<number>() });
  listedRef.current = {
    shops: new Set(shops.map((s) => s.retailer_id)),
    peers: new Set(peers.map((p) => p.distributor.id)),
  };

  const loadLists = useCallback(async () => {
    try {
      const [shopChats, peerChats] = await Promise.all([
        api<InboxEntry[]>('/messages/inbox'),
        api<PeerChat[]>('/messages/peers'),
      ]);
      setShops(shopChats);
      setPeers(peerChats);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setListsLoaded(true);
    }
  }, []);

  const settle = useCallback((clientIds: (string | null)[]) => {
    const settled = new Set(clientIds.filter(Boolean));
    if (settled.size) setPending((prev) => prev.filter((p) => !settled.has(p.id)));
  }, []);

  /** Stored shop-chat messages into their chats, and the list's last message. */
  const mergeShop = useCallback(
    (incoming: ChatMessage[], retailerId?: number) => {
      const byShop = new Map<number, ChatMessage[]>();
      for (const m of incoming) {
        const id = m.retailer_id ?? retailerId;
        if (id != null) byShop.set(id, [...(byShop.get(id) ?? []), m]);
      }
      if (byShop.size === 0) return;
      setShopThreads((prev) => {
        const next = { ...prev };
        for (const [id, list] of byShop) next[id] = mergeInto(prev[id], list);
        return next;
      });
      settle(incoming.map((m) => m.client_id));
      if ([...byShop.keys()].some((id) => !listedRef.current.shops.has(id))) {
        void loadLists(); // a new chat: the list needs the shop's name
        return;
      }
      setShops((prev) =>
        prev.map((s) => {
          const newest = byShop.get(s.retailer_id)?.reduce((a, b) => (b.id > a.id ? b : a));
          return newest && newest.id >= s.last_message.id ? { ...s, last_message: newest } : s;
        }),
      );
    },
    [loadLists, settle],
  );

  /** Stored messages between distributors into their chats, and the list's last message. */
  const mergePeer = useCallback(
    (incoming: PeerMessage[]) => {
      const byPeer = new Map<number, PeerMessage[]>();
      for (const m of incoming) {
        const other = m.sender_id === me ? m.recipient_id : m.sender_id;
        byPeer.set(other, [...(byPeer.get(other) ?? []), m]);
      }
      if (byPeer.size === 0) return;
      setPeerThreads((prev) => {
        const next = { ...prev };
        for (const [id, list] of byPeer) next[id] = mergeInto(prev[id], list);
        return next;
      });
      settle(incoming.map((m) => m.client_id));
      if ([...byPeer.keys()].some((id) => !listedRef.current.peers.has(id))) {
        void loadLists();
        return;
      }
      setPeers((prev) =>
        prev.map((c) => {
          const newest = byPeer.get(c.distributor.id)?.reduce((a, b) => (b.id > a.id ? b : a));
          return newest && newest.id >= c.last_message.id ? { ...c, last_message: newest } : c;
        }),
      );
    },
    [me, loadLists, settle],
  );

  /** `reader` has read the messages I sent them, up to `upTo`: their ticks turn blue. */
  const markRead = useCallback(
    (reader: number, upTo: number, by: 'me' | 'them') => {
      const now = new Date().toISOString();
      const fits = (m: PeerMessage) =>
        !m.read_at && m.id <= upTo && (by === 'them' ? m.sender_id === me && m.recipient_id === reader : m.sender_id === reader);
      setPeerThreads((prev) =>
        prev[reader] ? { ...prev, [reader]: prev[reader].map((m) => (fits(m) ? { ...m, read_at: now } : m)) } : prev,
      );
      setPeers((prev) =>
        prev.map((c) =>
          c.distributor.id === reader && fits(c.last_message) ? { ...c, last_message: { ...c.last_message, read_at: now } } : c,
        ),
      );
    },
    [me],
  );

  const loadThread = useCallback(
    async (ref: ChatRef) => {
      try {
        if (ref.kind === 'shop') mergeShop(await api<ChatMessage[]>(`/messages/inbox/${ref.id}?limit=100`), ref.id);
        else mergePeer(await api<PeerMessage[]>(`/messages/peers/${ref.id}?limit=100`));
      } catch (err) {
        setError(errorText(err));
      } finally {
        const key = chatKey(ref);
        setLoaded((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
      }
    },
    [mergeShop, mergePeer],
  );

  /** The chat on screen (null: none). Reads its history now and after every reconnect. */
  const openThread = useCallback(
    (ref: ChatRef | null) => {
      openRef.current = ref;
      setOpen(ref);
      if (ref) void loadThread(ref);
    },
    [loadThread],
  );

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const { status } = useChatSocket<DistributorServerFrame>(
    (frame) => {
      if (frame.type === 'ready') {
        void loadLists(); // catch up on anything missed while disconnected
        if (openRef.current) void loadThread(openRef.current);
        void assistant.load();
        void marks.load();
      } else if (frame.type === 'message') {
        mergeShop([frame.message]);
      } else if (frame.type === 'assistant') {
        assistant.merge([frame.message]);
      } else if (frame.type === 'direct') {
        mergePeer([frame.message]);
      } else if (frame.type === 'read') {
        markRead(frame.by, frame.up_to, 'them');
      } else if (frame.type === 'error') {
        setError(frame.error);
      }
    },
    () => void loadLists(), // a 401 there ends the session and returns to login
  );

  // Safety net: re-read the lists and the open chat now and then (often while offline).
  useEffect(() => {
    const timer = setInterval(
      () => {
        if (document.visibilityState !== 'visible') return;
        void loadLists();
        if (openRef.current) void loadThread(openRef.current);
      },
      status === 'live' ? SAFETY_POLL_LIVE_MS : SAFETY_POLL_OFFLINE_MS,
    );
    return () => clearInterval(timer);
  }, [status, loadLists, loadThread]);

  // Reading a distributor's chat: once it is on screen, what they sent is read (their ticks turn blue).
  const [visible, setVisible] = useState(document.visibilityState === 'visible');
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  const openPeer = open?.kind === 'distributor' ? open.id : null;
  const unreadFromPeer =
    openPeer != null ? (peerThreads[openPeer] ?? []).some((m) => m.sender_id === openPeer && !m.read_at) : false;
  useEffect(() => {
    if (openPeer == null || !unreadFromPeer || !visible) return;
    api<{ read_up_to: number | null }>(`/messages/peers/${openPeer}/read`, { method: 'POST' })
      .then(({ read_up_to }) => read_up_to != null && markRead(openPeer, read_up_to, 'me'))
      .catch(() => undefined); // tried again when the next message arrives
  }, [openPeer, unreadFromPeer, visible, markRead]);

  const post = useCallback(
    async (p: PendingSend) => {
      const ref = refOf(p.chat);
      const body = JSON.stringify({ id: p.id, text: p.text });
      try {
        if (ref.kind === 'shop') {
          mergeShop([await api<ChatMessage>(`/messages/inbox/${ref.id}`, { method: 'POST', body })], ref.id);
        } else {
          mergePeer([await api<PeerMessage>(`/messages/peers/${ref.id}`, { method: 'POST', body })]);
        }
      } catch (err) {
        setError(errorText(err));
        setPending((prev) => prev.map((x) => (x.id === p.id ? { ...x, failed: true } : x)));
      }
    },
    [mergeShop, mergePeer],
  );

  const send = useCallback(
    (ref: ChatRef, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const p: PendingSend = { id: newMessageId(), text: trimmed, failed: false, chat: chatKey(ref) };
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
      setError(null);
      void post({ ...p, failed: false });
    },
    [post],
  );

  return {
    shops,
    peers,
    listsLoaded,
    shopThreads,
    peerThreads,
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

export type DistributorChats = ReturnType<typeof useDistributorChats>;
