import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../api';
import { useAuth } from '../auth';
import type { ChatStatus } from '../chat';
import { ASSISTANT_NAME, ASSISTANT_PLACE, forwardMessage, markProps, useFocus } from '../chatExtras';
import type { ForwardSource } from '../chatExtras';
import { AssistantChatView, ChatPins } from '../components/AssistantChatView';
import {
  AssistantAvatar,
  Avatar,
  ChatLayout,
  ChatRow,
  Composer,
  EmptyHint,
  ForwardDialog,
  ListNote,
  ListSection,
  ListSkeleton,
  NoChatOpen,
  PaneHeader,
  SearchBox,
  StarredList,
  Thread,
  ThreadHeader,
  ThreadNotice,
  formatPhone,
  listTime,
  plainText,
} from '../components/chatUi';
import type { ForwardTarget } from '../components/chatUi';
import { chatKey, useDistributorChats } from '../distributorChat';
import type { ChatKind, ChatRef, DistributorChats as Chats } from '../distributorChat';
import { Icon, LiveDot } from '../components/ui';
import type { ChatMessage, ChatPlace, Contact, MarkedMessage, PeerMessage, ShopContact } from '../types';

// The distributor's chats, WhatsApp style: their shops (the OrderWise assistant answers
// a shop's messages with the distributor's prices and offers; the distributor reads
// along and can write in the chat too) and other distributors (people only). Their own
// assistant chat sits on top, and any message can be starred, pinned or forwarded.

const ASSISTANT_PATH = '/distributor/chats/assistant';

/** A chat named in a forward or a starred message, as a link. */
function placePath(place: ChatPlace): string {
  return place.kind === 'assistant' ? ASSISTANT_PATH : `/distributor/chats/${place.kind}/${place.id}`;
}

/** 'assistant', 'shop:12' or 'distributor:5' (the chat list's keys) as a place. */
function placeOf(key: string): ChatPlace {
  if (key === 'assistant') return ASSISTANT_PLACE;
  const [kind, id] = key.split(':');
  return { kind: kind as 'shop' | 'distributor', id: Number(id) };
}

const STATUS: Record<ChatStatus, { label: string; tone: 'pine' | 'brick' }> = {
  live: { label: 'connected', tone: 'pine' },
  connecting: { label: 'connecting', tone: 'pine' },
  offline: { label: 'reconnecting', tone: 'brick' },
};

const SEARCH_DELAY_MS = 250;
const ASSISTANT = 'OrderWise assistant';

/** Who a chat is with, as the list and the header show them. */
interface Person {
  name: string;
  phone: string;
  area?: string;
}

/** One row of the chat list: a shop or a distributor, with the latest message. */
interface Entry extends Person {
  ref: ChatRef;
  key: string;
  at: string;
  preview: string;
  mine: boolean;
  read: boolean;
}

function chatPath(ref: ChatRef): string {
  return `/distributor/chats/${ref.kind}/${ref.id}`;
}

function routeRef(kind: string | undefined, id: string | undefined): ChatRef | null {
  if ((kind !== 'shop' && kind !== 'distributor') || !id || !/^\d+$/.test(id)) return null;
  return { kind: kind as ChatKind, id: Number(id) };
}

function entriesOf(chats: Chats, me: number): Entry[] {
  const shops: Entry[] = chats.shops.map((s) => {
    const m = s.last_message;
    const byAssistant = m.direction === 'out' && m.author_id == null;
    const ref: ChatRef = { kind: 'shop', id: s.retailer_id };
    return {
      ref,
      key: chatKey(ref),
      name: s.name,
      phone: s.phone,
      area: s.area,
      at: m.created_at,
      preview: `${byAssistant ? 'Assistant: ' : ''}${plainText(m.text)}`,
      mine: m.direction === 'out',
      read: false,
    };
  });
  const peers: Entry[] = chats.peers.map((c) => {
    const m = c.last_message;
    const ref: ChatRef = { kind: 'distributor', id: c.distributor.id };
    return {
      ref,
      key: chatKey(ref),
      name: c.distributor.name,
      phone: c.distributor.phone,
      at: m.created_at,
      preview: plainText(m.text),
      mine: m.sender_id === me,
      read: m.read_at != null,
    };
  });
  return [...shops, ...peers].sort((a, b) => b.at.localeCompare(a.at));
}

function matches(p: Person, q: string): boolean {
  const text = q.toLowerCase();
  const digits = q.replace(/\D/g, '');
  return (
    p.name.toLowerCase().includes(text) ||
    (p.area ?? '').toLowerCase().includes(text) ||
    (digits.length >= 3 && (p.phone.includes(digits) || (digits.startsWith('0') && p.phone.includes(`92${digits.slice(1)}`))))
  );
}

/** Shops and distributors matching what is typed (all of them for nothing), asked as the user types. */
function useDirectory(query: string, enabled: boolean) {
  const [found, setFound] = useState<{ shops: ShopContact[]; distributors: Contact[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const q = query.trim();

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(
      () => {
        const param = encodeURIComponent(q);
        Promise.all([
          api<ShopContact[]>(`/messages/retailers?q=${param}`),
          api<Contact[]>(`/messages/distributors?q=${param}`),
        ])
          .then(([shops, distributors]) => !cancelled && setFound({ shops, distributors }))
          .catch(() => !cancelled && setFound({ shops: [], distributors: [] }))
          .finally(() => !cancelled && setLoading(false));
      },
      q ? SEARCH_DELAY_MS : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, enabled]);

  return { found: enabled ? found : null, loading };
}

/** Who the open chat is with: from what the page already has, else asked of the server. */
function usePerson(ref: ChatRef | null, known: Person | undefined) {
  const [fetched, setFetched] = useState<Record<string, Person | 'missing'>>({});
  const key = ref ? chatKey(ref) : null;

  useEffect(() => {
    if (!ref || !key || known || fetched[key]) return;
    let cancelled = false;
    const load =
      ref.kind === 'shop'
        ? api<ShopContact>(`/messages/retailers/${ref.id}`).then((s) => ({ name: s.name, phone: s.phone, area: s.area }))
        : api<Contact>(`/messages/distributors/${ref.id}`).then((c) => ({ name: c.name, phone: c.phone }));
    load
      .then((p) => !cancelled && setFetched((f) => ({ ...f, [key]: p })))
      .catch(() => !cancelled && setFetched((f) => ({ ...f, [key]: 'missing' })));
    return () => {
      cancelled = true;
    };
  }, [ref, key, known, fetched]);

  if (!key) return { person: null, missing: false };
  if (known) return { person: known, missing: false };
  const found = fetched[key];
  return { person: found && found !== 'missing' ? found : null, missing: found === 'missing' };
}

export default function DistributorChats() {
  const { user } = useAuth();
  const me = user?.id ?? 0;
  const { kind, id } = useParams();
  const assistantOpen = kind === 'assistant';
  const open = routeRef(kind, id);
  const openKey = open ? chatKey(open) : assistantOpen ? 'assistant' : null;
  const [params] = useSearchParams();
  const focusId = /^\d+$/.test(params.get('m') ?? '') ? Number(params.get('m')) : null;
  const navigate = useNavigate();
  const chats = useDistributorChats(me);
  const { openThread } = chats;
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const [showStarred, setShowStarred] = useState(false);
  const [forwarding, setForwarding] = useState<ForwardSource | null>(null);
  const directory = useDirectory(query, picking || query.trim() !== '');

  useEffect(() => openThread(routeRef(kind, id)), [kind, id, openThread]);

  const entries = entriesOf(chats, me);
  const known: Person | undefined = open
    ? entries.find((e) => e.key === openKey) ??
      (open.kind === 'shop'
        ? directory.found?.shops.find((s) => s.retailer_id === open.id)
        : directory.found?.distributors.find((d) => d.id === open.id))
    : undefined;
  const { person, missing } = usePerson(open, known);

  const targets: ForwardTarget[] = [
    { key: 'assistant', title: ASSISTANT_NAME, subtitle: 'Your notes', avatar: <AssistantAvatar size="sm" /> },
    ...entries.map((e) => ({
      key: e.key,
      title: e.name,
      subtitle: e.ref.kind === 'shop' ? ['Shop', e.area].filter(Boolean).join(' · ') : 'Distributor',
      avatar: <Avatar id={e.ref.id} name={e.name} size="sm" />,
    })),
  ];

  return (
    <>
      <ChatLayout
        threadOpen={open != null || assistantOpen}
        list={
          showStarred ? (
            <StarredList
              items={chats.marks.starred}
              linkFor={(m: MarkedMessage) => `${placePath(m.chat)}?m=${m.message_id}`}
              onBack={() => setShowStarred(false)}
              onUnstar={(m) => void chats.marks.change(m.kind, m.message_id, { starred: false })}
            />
          ) : (
            <ChatList
              chats={chats}
              entries={entries}
              openKey={openKey}
              query={query}
              setQuery={setQuery}
              picking={picking}
              setPicking={setPicking}
              directory={directory}
              onShowStarred={() => setShowStarred(true)}
            />
          )
        }
        thread={
          assistantOpen ? (
            <AssistantChatView
              chat={chats.assistant}
              marks={chats.marks}
              backTo="/distributor/chats"
              focusId={focusId}
              onForward={setForwarding}
            />
          ) : open == null ? (
            <NoChatOpen
              title="Your chats"
              body="Shops order from you by chat, and the OrderWise assistant answers them with your prices and offers. Open a chat to read it or write in it yourself, or start one with any shop or distributor."
            />
          ) : open.kind === 'shop' ? (
            <ShopChat
              key={openKey}
              chatRef={open}
              person={person}
              missing={missing}
              chats={chats}
              focusId={focusId}
              onForward={setForwarding}
            />
          ) : (
            <PeerChatView
              key={openKey}
              chatRef={open}
              person={person}
              missing={missing}
              chats={chats}
              me={me}
              focusId={focusId}
              onForward={setForwarding}
            />
          )
        }
      />
      {forwarding && (
        <ForwardDialog
          text={forwarding.text}
          targets={targets}
          onClose={() => setForwarding(null)}
          onSend={async (keys) => {
            try {
              await forwardMessage(forwarding, keys.map(placeOf));
            } catch (err) {
              throw new Error(errorText(err));
            }
            setForwarding(null);
            if (keys.length === 1) navigate(placePath(placeOf(keys[0]))); // open the chat it went to
          }}
        />
      )}
    </>
  );
}

function ChatList({
  chats,
  entries,
  openKey,
  query,
  setQuery,
  picking,
  setPicking,
  directory,
  onShowStarred,
}: {
  chats: Chats;
  entries: Entry[];
  openKey: string | null;
  query: string;
  setQuery: (q: string) => void;
  picking: boolean;
  setPicking: (on: boolean) => void;
  directory: ReturnType<typeof useDirectory>;
  onShowStarred: () => void;
}) {
  const q = query.trim();
  const { label, tone } = STATUS[chats.status];
  const lastNote = chats.assistant.messages[chats.assistant.messages.length - 1];
  const assistantRow = (
    <ChatRow
      to={ASSISTANT_PATH}
      active={openKey === 'assistant'}
      avatar={<AssistantAvatar />}
      title={ASSISTANT_NAME}
      time={lastNote ? listTime(lastNote.created_at) : undefined}
      preview={lastNote ? plainText(lastNote.text) : 'Notes, reminders, and questions about your notes'}
    />
  );
  const listed = new Set(entries.map((e) => e.key));
  const inChats = (ref: ChatRef) => !picking && listed.has(chatKey(ref));
  const shown = q ? entries.filter((e) => matches(e, q)) : entries;
  const shops = (directory.found?.shops ?? []).filter((s) => !inChats({ kind: 'shop', id: s.retailer_id }));
  const distributors = (directory.found?.distributors ?? []).filter((d) => !inChats({ kind: 'distributor', id: d.id }));
  const done = () => {
    setQuery('');
    setPicking(false);
  };

  const row = (ref: ChatRef, p: Person) => (
    <ChatRow
      key={chatKey(ref)}
      to={chatPath(ref)}
      active={chatKey(ref) === openKey}
      onClick={done}
      avatar={<Avatar id={ref.id} name={p.name} />}
      title={p.name}
      preview={[formatPhone(p.phone), p.area].filter(Boolean).join(' · ')}
    />
  );

  return (
    <>
      <PaneHeader>
        {picking ? (
          <>
            <button
              type="button"
              onClick={done}
              aria-label="Back to chats"
              className="-ml-2 rounded-full p-1.5 text-ink-soft transition-colors hover:bg-line/60"
            >
              <Icon name="back" className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-semibold tracking-tight text-ink">New chat</h1>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold tracking-tight text-ink">Chats</h1>
            <span className="ml-auto flex items-center gap-1">
              <LiveDot label={label} tone={tone} />
              <button
                type="button"
                onClick={onShowStarred}
                aria-label="Starred messages"
                title="Starred messages"
                className="ml-1 rounded-full p-2 text-ink-soft transition-colors hover:bg-line/60 hover:text-ink"
              >
                <Icon name="star" className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setPicking(true)}
                aria-label="New chat"
                title="New chat"
                className="rounded-full p-2 text-ink-soft transition-colors hover:bg-line/60 hover:text-ink"
              >
                <Icon name="plus" className="h-5 w-5" />
              </button>
            </span>
          </>
        )}
      </PaneHeader>
      <SearchBox
        value={query}
        onChange={setQuery}
        placeholder={picking ? 'Search shops or distributors' : 'Search chats, shops or distributors'}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!picking && !q ? (
          !chats.listsLoaded ? (
            <ListSkeleton />
          ) : entries.length === 0 ? (
            <>
              {assistantRow}
              <ListNote>
                No chats yet. When a shop messages you, the chat shows here. Tap + to message a shop or another
                distributor.
              </ListNote>
            </>
          ) : (
            <>
              {assistantRow}
              {entries.map((e) => (
              <ChatRow
                key={e.key}
                to={chatPath(e.ref)}
                active={e.key === openKey}
                avatar={<Avatar id={e.ref.id} name={e.name} />}
                title={e.name}
                time={listTime(e.at)}
                preview={e.preview}
                previewIcon={
                  e.mine ? (
                    <Icon name="checks" className={`h-4 w-4 shrink-0 ${e.read ? 'text-read' : 'text-muted'}`} />
                  ) : null
                }
              />
              ))}
            </>
          )
        ) : (
          <>
            {!picking && (shown.length > 0 || ASSISTANT_NAME.toLowerCase().includes(q.toLowerCase())) && (
              <>
                <ListSection>Chats</ListSection>
                {ASSISTANT_NAME.toLowerCase().includes(q.toLowerCase()) && assistantRow}
                {shown.map((e) => (
                  <ChatRow
                    key={e.key}
                    to={chatPath(e.ref)}
                    active={e.key === openKey}
                    onClick={done}
                    avatar={<Avatar id={e.ref.id} name={e.name} />}
                    title={e.name}
                    time={listTime(e.at)}
                    preview={e.preview}
                  />
                ))}
              </>
            )}
            {directory.found === null ? (
              <ListSkeleton />
            ) : (
              <>
                {shops.length > 0 && <ListSection>Shops</ListSection>}
                {shops.map((s) => row({ kind: 'shop', id: s.retailer_id }, s))}
                {distributors.length > 0 && <ListSection>Distributors</ListSection>}
                {distributors.map((d) => row({ kind: 'distributor', id: d.id }, d))}
                {!directory.loading && shown.length + shops.length + distributors.length === 0 && (
                  <ListNote>
                    {q ? `Nothing matches “${q}”. Search by name, area or mobile number.` : 'No shops or distributors yet.'}
                  </ListNote>
                )}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

function NotFound({ backTo, title, body }: { backTo: string; title: string; body: string }) {
  return (
    <>
      <ThreadHeader backTo={backTo} avatar={<Avatar id={0} name="?" size="sm" />} title={title} />
      <NoChatOpen title={title} body={body} />
    </>
  );
}

function ShopChat({
  chatRef,
  person,
  missing,
  chats,
  focusId,
  onForward,
}: {
  chatRef: ChatRef;
  person: Person | null;
  missing: boolean;
  chats: Chats;
  focusId: number | null;
  onForward: (source: ForwardSource) => void;
}) {
  const { focus, focusOn } = useFocus(focusId);
  const key = chatKey(chatRef);
  const messages = chats.shopThreads[chatRef.id] ?? [];
  const pending = chats.pending.filter((p) => p.chat === key);
  const last = messages[messages.length - 1];
  // The assistant is answering the shop's latest message.
  const answering = last?.direction === 'in' && Date.now() - new Date(last.created_at).getTime() < 60_000;

  if (missing) {
    return (
      <NotFound
        backTo="/distributor/chats"
        title="This shop isn't on OrderWise"
        body="It has no app login, so it can't read a chat. Pick another shop from your chats."
      />
    );
  }

  return (
    <>
      <ThreadHeader
        backTo="/distributor/chats"
        avatar={<Avatar id={chatRef.id} name={person?.name ?? ''} size="sm" />}
        title={person?.name ?? 'Loading…'}
        subtitle={person ? [formatPhone(person.phone), person.area].filter(Boolean).join(' · ') : undefined}
      />
      <ChatPins place={{ kind: 'shop', id: chatRef.id }} marks={chats.marks} onOpen={focusOn} />
      <Thread
        loading={!chats.loaded[key]}
        messages={messages}
        // The distributor's side: the assistant's replies and what the distributor writes.
        isMine={(m) => m.direction === 'out'}
        rich={(m) => m.direction === 'out' && m.author_id == null}
        label={(m) => (m.direction === 'out' && m.author_id == null ? ASSISTANT : undefined)}
        pending={pending}
        onRetry={chats.retry}
        typing={answering}
        focus={focus}
        {...markProps<ChatMessage>('shop', chats.marks, onForward)}
        notice={
          <ThreadNotice>
            The OrderWise assistant answers this shop for you, with your prices and offers. Anything you write here
            goes to the shop too.
          </ThreadNotice>
        }
        empty={
          <EmptyHint
            title={`Start a chat with ${person?.name ?? 'this shop'}`}
            body="Your message shows in their chat with you. When they reply, the assistant answers their orders."
          />
        }
      />
      <Composer onSend={(text) => chats.send(chatRef, text)} disabled={!person} error={chats.error ?? chats.marks.error} />
    </>
  );
}

function PeerChatView({
  chatRef,
  person,
  missing,
  chats,
  me,
  focusId,
  onForward,
}: {
  chatRef: ChatRef;
  person: Person | null;
  missing: boolean;
  chats: Chats;
  me: number;
  focusId: number | null;
  onForward: (source: ForwardSource) => void;
}) {
  const { focus, focusOn } = useFocus(focusId);
  const key = chatKey(chatRef);
  const messages = chats.peerThreads[chatRef.id] ?? [];
  const pending = chats.pending.filter((p) => p.chat === key);

  if (missing) {
    return (
      <NotFound
        backTo="/distributor/chats"
        title="This distributor isn't on OrderWise"
        body="The link may be old, or their account was closed. Search for them again from your chats."
      />
    );
  }

  return (
    <>
      <ThreadHeader
        backTo="/distributor/chats"
        avatar={<Avatar id={chatRef.id} name={person?.name ?? ''} size="sm" />}
        title={person?.name ?? 'Loading…'}
        subtitle={person ? `${formatPhone(person.phone)} · Distributor` : undefined}
      />
      <ChatPins place={{ kind: 'distributor', id: chatRef.id }} marks={chats.marks} onOpen={focusOn} />
      <Thread
        loading={!chats.loaded[key]}
        messages={messages}
        isMine={(m) => m.sender_id === me}
        isRead={(m) => m.read_at != null}
        pending={pending}
        onRetry={chats.retry}
        focus={focus}
        {...markProps<PeerMessage>('peer', chats.marks, onForward)}
        empty={
          <EmptyHint
            title={`Say salaam to ${person?.name ?? 'them'}`}
            body="Messages between distributors go only to the two of you. The assistant doesn't take part."
          />
        }
      />
      <Composer onSend={(text) => chats.send(chatRef, text)} disabled={!person} error={chats.error ?? chats.marks.error} />
    </>
  );
}
