import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../../api';
import { useChats } from '../../chat';
import type { ChatStatus, Chats } from '../../chat';
import { ASSISTANT_NAME, ASSISTANT_PLACE, forwardMessage, markProps, useFocus } from '../../chatExtras';
import type { ForwardSource } from '../../chatExtras';
import { AssistantChatView, ChatPins } from '../../components/AssistantChatView';
import {
  AssistantAvatar,
  Avatar,
  ChatLayout,
  ChatRow,
  Composer,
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
} from '../../components/chatUi';
import type { ForwardTarget } from '../../components/chatUi';
import { Icon, LiveDot } from '../../components/ui';
import type { ChatMessage, ChatPlace, Contact, MarkedMessage } from '../../types';

// The retailer's chats: they find a distributor by name or number and chat with them.
// The ordering agent answers each chat for that distributor: the retailer types an order
// the way they would say it (English, Urdu or Roman Urdu), gets a priced quote, and
// nothing is ordered until they answer "haan". Their own assistant chat sits on top, and
// any message can be starred, pinned or forwarded.

const ASSISTANT_PATH = '/retailer/chat/assistant';

/** A chat named in a forward or a starred message, as a link. */
function chatPath(place: ChatPlace): string {
  return place.kind === 'assistant' ? ASSISTANT_PATH : `/retailer/chat/${place.id}`;
}

function placeOf(key: string): ChatPlace {
  return key === 'assistant' ? ASSISTANT_PLACE : { kind: 'distributor', id: Number(key.split(':')[1]) };
}

const QUICK = ['2 carton surf chahiye', 'haan', 'nahi', 'mera khata batao', 'wohi pichla order bhej do'];

const STATUS: Record<ChatStatus, { label: string; tone: 'pine' | 'brick' }> = {
  live: { label: 'connected', tone: 'pine' },
  connecting: { label: 'connecting', tone: 'pine' },
  offline: { label: 'reconnecting', tone: 'brick' },
};

const SEARCH_DELAY_MS = 250;

/** Distributors matching what is typed (all of them for nothing), asked as the user types. */
function useDistributorSearch(query: string) {
  const [results, setResults] = useState<Contact[] | null>(null);
  const [loading, setLoading] = useState(true);
  const q = query.trim();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(
      () => {
        api<Contact[]>(`/messages/distributors?q=${encodeURIComponent(q)}`)
          .then((found) => !cancelled && setResults(found))
          .catch(() => !cancelled && setResults([]))
          .finally(() => !cancelled && setLoading(false));
      },
      q ? SEARCH_DELAY_MS : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  return { results, loading };
}

/** Who the open chat is with: from what the page already has, else asked of the server. */
function useContact(id: number | null, known: Contact | undefined) {
  const [fetched, setFetched] = useState<Record<number, Contact | 'missing'>>({});

  useEffect(() => {
    if (id == null || known || fetched[id]) return;
    let cancelled = false;
    api<Contact>(`/messages/distributors/${id}`)
      .then((c) => !cancelled && setFetched((f) => ({ ...f, [id]: c })))
      .catch(() => !cancelled && setFetched((f) => ({ ...f, [id]: 'missing' })));
    return () => {
      cancelled = true;
    };
  }, [id, known, fetched]);

  if (id == null) return { contact: null, missing: false };
  if (known) return { contact: known, missing: false };
  const found = fetched[id];
  return { contact: found && found !== 'missing' ? found : null, missing: found === 'missing' };
}

export default function ChatPage() {
  const { distributorId } = useParams();
  const assistantOpen = distributorId === 'assistant';
  const openId = distributorId && /^\d+$/.test(distributorId) ? Number(distributorId) : null;
  const [params] = useSearchParams();
  const focusId = /^\d+$/.test(params.get('m') ?? '') ? Number(params.get('m')) : null;
  const navigate = useNavigate();
  const chats = useChats();
  const { openThread } = chats;
  const [query, setQuery] = useState('');
  const [showStarred, setShowStarred] = useState(false);
  const [forwarding, setForwarding] = useState<ForwardSource | null>(null);
  const search = useDistributorSearch(query);

  useEffect(() => openThread(openId), [openId, openThread]);

  const known =
    chats.conversations.find((c) => c.distributor.id === openId)?.distributor ??
    search.results?.find((c) => c.id === openId);
  const { contact, missing } = useContact(openId, known);

  const targets: ForwardTarget[] = [
    { key: 'assistant', title: ASSISTANT_NAME, subtitle: 'Your notes', avatar: <AssistantAvatar size="sm" /> },
    ...chats.conversations.map((c) => ({
      key: `distributor:${c.distributor.id}`,
      title: c.distributor.name,
      subtitle: formatPhone(c.distributor.phone),
      avatar: <Avatar id={c.distributor.id} name={c.distributor.name} size="sm" />,
    })),
  ];
  const starredLink = (m: MarkedMessage) => `${chatPath(m.chat)}?m=${m.message_id}`;

  return (
    <>
      <ChatLayout
        threadOpen={openId != null || assistantOpen}
        list={
          showStarred ? (
            <StarredList
              items={chats.marks.starred}
              linkFor={starredLink}
              onBack={() => setShowStarred(false)}
              onUnstar={(m) => void chats.marks.change(m.kind, m.message_id, { starred: false })}
            />
          ) : (
            <ChatList
              chats={chats}
              openId={openId}
              assistantOpen={assistantOpen}
              query={query}
              setQuery={setQuery}
              search={search}
              onShowStarred={() => setShowStarred(true)}
            />
          )
        }
        thread={
          assistantOpen ? (
            <AssistantChatView
              chat={chats.assistant}
              marks={chats.marks}
              backTo="/retailer/chat"
              focusId={focusId}
              onForward={setForwarding}
            />
          ) : openId == null ? (
            <NoChatOpen
              title="Order from your distributor by chat"
              body="Pick a chat, or search for your distributor by name or number. Type your order the way you'd say it; nothing is ordered until you reply haan."
            />
          ) : (
            <OpenChat
              key={openId}
              id={openId}
              contact={contact}
              missing={missing}
              chats={chats}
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
            if (keys.length === 1) navigate(chatPath(placeOf(keys[0]))); // open the chat it went to
          }}
        />
      )}
    </>
  );
}

function ChatList({
  chats,
  openId,
  assistantOpen,
  query,
  setQuery,
  search,
  onShowStarred,
}: {
  chats: Chats;
  openId: number | null;
  assistantOpen: boolean;
  query: string;
  setQuery: (q: string) => void;
  search: { results: Contact[] | null; loading: boolean };
  onShowStarred: () => void;
}) {
  const searching = query.trim() !== '';
  const inChats = new Set(chats.conversations.map((c) => c.distributor.id));
  const others = (search.results ?? []).filter((c) => !inChats.has(c.id));
  const { label, tone } = STATUS[chats.status];
  const lastNote = chats.assistant.messages[chats.assistant.messages.length - 1];

  return (
    <>
      <PaneHeader>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Chats</h1>
        <span className="ml-auto flex items-center gap-2">
          <LiveDot label={label} tone={tone} />
          <button
            type="button"
            onClick={onShowStarred}
            aria-label="Starred messages"
            title="Starred messages"
            className="rounded-full p-2 text-ink-soft transition-colors hover:bg-line/60 hover:text-ink"
          >
            <Icon name="star" className="h-5 w-5" />
          </button>
        </span>
      </PaneHeader>
      <SearchBox value={query} onChange={setQuery} placeholder="Search distributors by name or number" />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {searching ? (
          search.loading && !search.results?.length ? (
            <ListSkeleton />
          ) : search.results?.length ? (
            <>
              <ListSection>Distributors</ListSection>
              {search.results.map((c) => (
                <ChatRow
                  key={c.id}
                  to={`/retailer/chat/${c.id}`}
                  active={c.id === openId}
                  onClick={() => setQuery('')}
                  avatar={<Avatar id={c.id} name={c.name} />}
                  title={c.name}
                  preview={formatPhone(c.phone)}
                />
              ))}
            </>
          ) : (
            <ListNote>
              No distributor matches “{query.trim()}”. Check the spelling, or search by their mobile number.
            </ListNote>
          )
        ) : !chats.conversationsLoaded ? (
          <ListSkeleton />
        ) : (
          <>
            <ChatRow
              to={ASSISTANT_PATH}
              active={assistantOpen}
              avatar={<AssistantAvatar />}
              title={ASSISTANT_NAME}
              time={lastNote ? listTime(lastNote.created_at) : undefined}
              preview={lastNote ? plainText(lastNote.text) : 'Notes, reminders, and questions about your notes'}
            />
            {chats.conversations.map((c) => (
              <ChatRow
                key={c.distributor.id}
                to={`/retailer/chat/${c.distributor.id}`}
                active={c.distributor.id === openId}
                avatar={<Avatar id={c.distributor.id} name={c.distributor.name} />}
                title={c.distributor.name}
                time={listTime(c.last_message.created_at)}
                preview={plainText(c.last_message.text)}
                previewIcon={
                  c.last_message.direction === 'in' ? <Icon name="checks" className="h-4 w-4 shrink-0 text-muted" /> : null
                }
              />
            ))}
            {chats.conversations.length === 0 && (
              <ListNote>No chats yet. Pick your distributor below, or search for them by name or number.</ListNote>
            )}
            {others.length > 0 && (
              <>
                <ListSection>Start a new chat</ListSection>
                {others.map((c) => (
                  <ChatRow
                    key={c.id}
                    to={`/retailer/chat/${c.id}`}
                    active={c.id === openId}
                    avatar={<Avatar id={c.id} name={c.name} />}
                    title={c.name}
                    preview={formatPhone(c.phone)}
                  />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

function OpenChat({
  id,
  contact,
  missing,
  chats,
  focusId,
  onForward,
}: {
  id: number;
  contact: Contact | null;
  missing: boolean;
  chats: Chats;
  focusId: number | null;
  onForward: (source: ForwardSource) => void;
}) {
  const { focus, focusOn } = useFocus(focusId);
  const messages = chats.threads[id] ?? [];
  const pending = chats.pending.filter((p) => p.distributorId === id);
  const last = messages[messages.length - 1];
  // The assistant is "typing" once it has the retailer's message (stored, so the newest in
  // the chat) and until its reply lands; not while the message is still on its way.
  const waiting = last?.direction === 'in' && Date.now() - new Date(last.created_at).getTime() < 60_000;
  const name = contact?.name ?? (missing ? 'Distributor not found' : 'Loading…');

  if (missing) {
    return (
      <>
        <ThreadHeader backTo="/retailer/chat" avatar={<Avatar id={id} name="?" size="sm" />} title={name} />
        <NoChatOpen
          title="This distributor isn't on OrderWise"
          body="The link may be old, or their account was closed. Search for your distributor again from the chat list."
        />
      </>
    );
  }

  return (
    <>
      <ThreadHeader
        backTo="/retailer/chat"
        avatar={<Avatar id={id} name={contact?.name ?? ''} size="sm" />}
        title={name}
        subtitle={contact ? formatPhone(contact.phone) : undefined}
      />
      <ChatPins place={{ kind: 'distributor', id }} marks={chats.marks} onOpen={focusOn} />

      <Thread
        loading={!chats.loaded[id]}
        messages={messages}
        isMine={(m) => m.direction === 'in'}
        rich={(m) => m.direction === 'out'}
        pending={pending}
        onRetry={chats.retry}
        typing={waiting}
        focus={focus}
        {...markProps<ChatMessage>('shop', chats.marks, onForward)}
        notice={
          <ThreadNotice>
            The OrderWise assistant answers for {contact?.name ?? 'this distributor'} straight away. Nothing is
            ordered until you reply <strong>haan</strong>.
          </ThreadNotice>
        }
        empty={
          <div className="mx-auto mt-8 max-w-xs rounded-xl bg-surface/90 px-5 py-6 text-center shadow-[0_1px_0.5px_rgba(12,38,38,0.13)]">
            <p className="text-[15px] font-medium text-ink">Say salaam, or type your order</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              For example: <span className="font-medium text-ink-soft">2 carton surf excel aur ek carton dalda</span>.
              You get the price first, then confirm.
            </p>
          </div>
        }
      />

      <Composer
        onSend={(text) => chats.send(id, text)}
        disabled={!contact}
        error={chats.error ?? chats.marks.error}
        quick={QUICK}
      />
    </>
  );
}
