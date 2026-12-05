'use client';

import { useEffect, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '🔥', '👍', '🎉', '😎', '🍋', '✨', '🙏'];

export default function InboxView() {
  const { user, token, API_URL } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/api/messages/conversations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setConversations(d.conversations || []))
      .catch(() => {});

    fetch(`${API_URL}/api/users/search`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setAllUsers(d.users || []))
      .catch(() => {});
  }, [token, API_URL]);

  const openChat = async (targetUser) => {
    setSelectedUser(targetUser);
    try {
      const res = await fetch(`${API_URL}/api/messages/${targetUser._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setMessages(data.messages || []);
    } catch {}
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selectedUser || sending) return;
    setSending(true);
    try {
      const res = await fetch(`${API_URL}/api/messages/${selectedUser._id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, data.message]);
        setText('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[520px]">
      {/* Left: Conversations / People */}
      <div className="border-b md:border-b-0 md:border-r border-stone-200 dark:border-zinc-800 p-4 space-y-4">
        <h2 className="font-bold text-lg">Inbox</h2>

        {conversations.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase text-stone-400">Recent Chats</p>
            {conversations.map((c) => (
              <button
                key={c.user._id}
                onClick={() => openChat(c.user)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition ${
                  selectedUser?._id === c.user._id
                    ? 'bg-lime-400/20 text-lime-600 dark:text-lime-400'
                    : 'hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase shrink-0">
                  {c.user.username[0]}
                </div>
                <div className="truncate">
                  <p className="text-sm font-semibold truncate">@{c.user.username}</p>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">{c.lastMessage}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase text-stone-400">Start New Chat</p>
          <div className="max-h-56 overflow-y-auto space-y-1">
            {allUsers.map((u) => (
              <button
                key={u._id}
                onClick={() => openChat(u)}
                className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition ${
                  selectedUser?._id === u._id
                    ? 'bg-lime-400/20'
                    : 'hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-stone-200 dark:bg-zinc-700 font-bold flex items-center justify-center text-xs uppercase shrink-0">
                  {u.username[0]}
                </div>
                <span className="text-sm font-medium truncate">@{u.username}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Chat Window */}
      <div className="md:col-span-2 flex flex-col justify-between">
        {!selectedUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-stone-400 p-8 text-center">
            <MessageCircle className="w-12 h-12 mb-3 text-lime-500/60" />
            <p className="font-semibold">Select a conversation</p>
            <p className="text-xs mt-1">Send plain text and emojis to your WebGram friends.</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-xs uppercase">
                {selectedUser.username[0]}
              </div>
              <span className="font-bold text-sm">@{selectedUser.username}</span>
            </div>

            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[360px]">
              {messages.length === 0 ? (
                <p className="text-xs text-center text-stone-400 py-8">Say hello! 👋</p>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender === user?._id;
                  return (
                    <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] px-3.5 py-2 rounded-2xl text-sm ${
                          isMine
                            ? 'bg-lime-400 text-zinc-950 font-medium rounded-br-sm'
                            : 'bg-stone-100 dark:bg-zinc-800 rounded-bl-sm'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setText((prev) => prev + emoji)}
                    className="px-2 py-1 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-base transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <form onSubmit={sendMessage} className="flex items-center gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a message or emoji..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="p-2.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
