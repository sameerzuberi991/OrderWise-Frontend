// The login's own assistant chat (the first chat in every list, for shops and
// distributors alike), and the pinned bar every chat shows under its header.
import { ASSISTANT_NAME, ASSISTANT_PLACE, markProps, useFocus } from '../chatExtras';
import type { AssistantChat, ForwardSource, Marks } from '../chatExtras';
import type { AssistantMessage, ChatPlace } from '../types';
import { AssistantAvatar, Composer, EmptyHint, PinnedBar, Thread, ThreadHeader, ThreadNotice } from './chatUi';

const QUICK = ['my reminders', 'remind me in 30 minutes to call back', 'kal 10 baje yaad dilana payment leni hai'];

/** A chat's pinned bar, from this login's pins in it. */
export function ChatPins({ place, marks, onOpen }: { place: ChatPlace; marks: Marks; onOpen: (id: number) => void }) {
  const pins = marks.pinsIn(place);
  return (
    <PinnedBar
      pins={pins.map((p) => ({ id: p.message_id, text: p.text }))}
      onOpen={onOpen}
      onUnpin={(id) => {
        const pin = pins.find((p) => p.message_id === id);
        if (pin) void marks.change(pin.kind, id, { pinned: false });
      }}
    />
  );
}

export function AssistantChatView({
  chat,
  marks,
  backTo,
  focusId,
  onForward,
}: {
  chat: AssistantChat;
  marks: Marks;
  backTo: string;
  /** A message to jump to (from a starred message's link). */
  focusId: number | null;
  onForward: (source: ForwardSource) => void;
}) {
  const { focus, focusOn } = useFocus(focusId);
  return (
    <>
      <ThreadHeader
        backTo={backTo}
        avatar={<AssistantAvatar size="sm" />}
        title={ASSISTANT_NAME}
        subtitle="Notes, reminders and answers · only you see this chat"
      />
      <ChatPins place={ASSISTANT_PLACE} marks={marks} onOpen={focusOn} />
      <Thread
        loading={!chat.loaded}
        messages={chat.messages}
        isMine={(m) => m.direction === 'in'}
        isRead={() => false}
        rich={(m) => m.direction === 'out'}
        pending={chat.pending}
        onRetry={chat.retry}
        typing={chat.thinking}
        focus={focus}
        {...markProps<AssistantMessage>('assistant', marks, onForward)}
        notice={
          <ThreadNotice>
            Only you can see this chat. Keep notes here, ask me to remind you of something, or ask me about your notes.
          </ThreadNotice>
        }
        empty={
          <EmptyHint
            title="Your notes and reminders"
            body="Write anything you want to keep. Try: remind me tomorrow at 10 to call Al-Noor. Later, ask: Al-Noor ka number kya tha?"
          />
        }
      />
      <Composer onSend={chat.send} error={chat.error ?? marks.error} quick={QUICK} />
    </>
  );
}
