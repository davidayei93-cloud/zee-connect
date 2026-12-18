import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Bell, Send } from 'lucide-react';
import { Button, Card, EmptyState, Input } from '../ui/Primitives';
import {
  getUserConversations,
  getConversationMessages,
  sendConversationMessage,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../firebase/services';

export function MessagesPanel({ currentUser, displayName }) {
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const list = await getUserConversations(currentUser.uid);
        if (!active) return;
        setConversations(list);
        if (list.length > 0 && !activeConv) {
          setActiveConv(list[0]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUser.uid]);

  useEffect(() => {
    if (!activeConv) return;
    let active = true;
    (async () => {
      const list = await getConversationMessages(activeConv.id, currentUser.uid);
      if (active) setMessages(list);
    })();
    return () => {
      active = false;
    };
  }, [activeConv, currentUser.uid]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;
    const msgText = text;
    setText('');
    await sendConversationMessage({
      conversation: activeConv,
      senderId: currentUser.uid,
      senderName: displayName || currentUser.email,
      body: msgText,
    });
    const updated = await getConversationMessages(activeConv.id, currentUser.uid);
    setMessages(updated);
  };

  if (loading) {
    return <Card><p className="text-sm text-[#687386]">Loading messages...</p></Card>;
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No conversations yet"
        description="Conversations with applicants, supervisors, or mentors will appear here once started from an application or mentorship record."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <Card className="md:col-span-4 divide-y divide-[#E5EAF1]" padding="p-0">
        <div className="px-4 py-3 border-b border-[#E5EAF1]">
          <h3 className="text-sm font-semibold text-[#172033]">Threads</h3>
        </div>
        {conversations.map((conv) => {
          const otherId = (conv.participantIds || []).find((id) => id !== currentUser.uid);
          const otherName = conv.participantNames?.[otherId] || conv.subject;
          const isSelected = activeConv?.id === conv.id;
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => setActiveConv(conv)}
              className={`w-full text-left px-4 py-3.5 transition-colors ${
                isSelected ? 'bg-[#F4F6FA]' : 'bg-white hover:bg-[#F4F6FA]/60'
              }`}
            >
              <p className="text-sm font-semibold text-[#172033] truncate">{otherName}</p>
              <p className="text-xs text-[#2563EB] truncate">{conv.subject}</p>
              {conv.lastMessage && (
                <p className="text-xs text-[#687386] mt-1 truncate">{conv.lastMessage}</p>
              )}
            </button>
          );
        })}
      </Card>

      <Card className="md:col-span-8 flex flex-col h-[460px]" padding="p-0">
        <div className="px-5 py-3.5 border-b border-[#E5EAF1]">
          <h3 className="text-sm font-semibold text-[#172033]">{activeConv?.subject || 'Messages'}</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F4F6FA]/50">
          {messages.length === 0 ? (
            <p className="text-xs text-[#687386] text-center pt-8">Send the first message in this thread.</p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === currentUser.uid;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <span className="text-[11px] text-[#687386] mb-1">{m.senderName}</span>
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-lg text-sm ${
                      mine
                        ? 'bg-[#172B45] text-white'
                        : 'bg-white border border-[#E5EAF1] text-[#172033]'
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <form onSubmit={handleSend} className="p-3.5 border-t border-[#E5EAF1] flex gap-2 bg-white">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="flex-1"
          />
          <Button type="submit" size="md">
            <Send className="w-4 h-4" />
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function NotificationsPanel({ notifications, onRefresh }) {
  return (
    <Card>
      <div className="flex items-center justify-between pb-4 border-b border-[#E5EAF1]">
        <h2 className="text-base font-semibold text-[#172033]">Notification History</h2>
        {notifications.some((n) => !n.read) && (
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await markAllNotificationsRead(notifications);
              await onRefresh();
            }}
          >
            Mark all as read
          </Button>
        )}
      </div>
      {notifications.length === 0 ? (
        <div className="py-10 text-center">
          <Bell className="w-6 h-6 text-[#687386] mx-auto mb-2" />
          <p className="text-sm text-[#687386]">You have no notifications yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5EAF1]">
          {notifications.map((n) => (
            <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#172033]">{n.title}</p>
                <p className="text-sm text-[#687386] mt-0.5">{n.body}</p>
                {n.link && (
                  <Link to={n.link} className="inline-block mt-1.5 text-xs font-medium text-[#2563EB] hover:underline">
                    Open related view
                  </Link>
                )}
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={async () => {
                    await markNotificationRead(n.id);
                    await onRefresh();
                  }}
                  className="text-xs font-medium text-[#2563EB] hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
