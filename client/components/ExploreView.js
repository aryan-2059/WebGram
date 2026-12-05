'use client';

import { useEffect, useState } from 'react';
import { Search, Lock, UserPlus, UserCheck, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PostCard from './PostCard';

export default function ExploreView() {
  const { token, API_URL } = useAuth();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);

  const searchUsers = async (q = '') => {
    try {
      const res = await fetch(`${API_URL}/api/users/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users || []);
      }
    } catch {}
  };

  useEffect(() => {
    if (!token) return;
    searchUsers('');
    fetch(`${API_URL}/api/posts/explore`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []))
      .catch(() => {});
  }, [token, API_URL]);

  const handleFollowToggle = async (targetUser) => {
    const endpoint = targetUser.isFollowing || targetUser.hasRequested ? 'unfollow' : 'follow';
    const res = await fetch(`${API_URL}/api/users/${targetUser._id}/${endpoint}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setUsers((prev) =>
        prev.map((u) => {
          if (u._id !== targetUser._id) return u;
          if (data.status === 'following') return { ...u, isFollowing: true, hasRequested: false };
          if (data.status === 'requested') return { ...u, isFollowing: false, hasRequested: true };
          return { ...u, isFollowing: false, hasRequested: false };
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              searchUsers(e.target.value);
            }}
            placeholder="Search people by username..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
          />
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {users.map((u) => (
            <div key={u._id} className="flex items-center justify-between p-2 rounded-xl hover:bg-stone-50 dark:hover:bg-zinc-800/50">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase shrink-0">
                  {u.username[0]}
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-sm truncate">@{u.username}</span>
                    {u.isPrivate && <Lock className="w-3 h-3 text-stone-400" />}
                  </div>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">{u.bio || 'WebGram user'}</p>
                </div>
              </div>

              <button
                onClick={() => handleFollowToggle(u)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                  u.isFollowing
                    ? 'bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200'
                    : u.hasRequested
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-lime-400 hover:bg-lime-500 text-zinc-950'
                }`}
              >
                {u.isFollowing ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" /> Following
                  </>
                ) : u.hasRequested ? (
                  <>
                    <Clock className="w-3.5 h-3.5" /> Requested
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" /> Follow
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Public Posts */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg px-1">Discover Public Posts</h3>
        {posts.map((p) => (
          <PostCard
            key={p._id}
            post={p}
            onUpdate={(updated) => setPosts((prev) => prev.map((x) => (x._id === updated._id ? updated : x)))}
            onDelete={(id) => setPosts((prev) => prev.filter((x) => x._id !== id))}
          />
        ))}
      </div>
    </div>
  );
}
