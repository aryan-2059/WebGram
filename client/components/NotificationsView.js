'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotificationsView() {
  const { token, API_URL } = useAuth();
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {}
  };

  useEffect(() => {
    loadNotifications();
  }, [token]);

  const markAllRead = async () => {
    const res = await fetch(`${API_URL}/api/notifications/read-all`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const toggleRead = async (id) => {
    const res = await fetch(`${API_URL}/api/notifications/${id}/toggle`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: data.notification.read } : n)));
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-lime-500" />
          <h2 className="text-lg font-bold">Notifications</h2>
        </div>
        {notifications.length > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-400/20 text-lime-600 dark:text-lime-400 text-xs font-semibold"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-zinc-400 py-8 text-center">
          No notifications yet.
        </p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => toggleRead(n._id)}
              className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition ${
                n.read
                  ? 'bg-stone-50 dark:bg-zinc-800/40 opacity-75'
                  : 'bg-lime-400/10 border border-lime-500/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-xs uppercase">
                  {n.actor?.username?.[0] || 'U'}
                </div>
                <p className="text-sm">
                  <span className="font-semibold">@{n.actor?.username}</span> {n.message}
                </p>
              </div>
              <span className="text-[11px] text-stone-400">
                {n.read ? 'Read' : 'New'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
