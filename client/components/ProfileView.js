'use client';

import { useEffect, useState } from 'react';
import { Lock, Globe, UserCheck, UserMinus, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PostCard from './PostCard';

export default function ProfileView({ onOpenCreate }) {
  const { user, setUser, token, API_URL } = useAuth();
  const [posts, setPosts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState({ followers: [], following: [] });
  const [tab, setTab] = useState('posts'); // 'posts' | 'followers' | 'following' | 'requests'

  const loadProfileData = async () => {
    if (!user || !token) return;
    try {
      const [postsRes, reqRes, connRes] = await Promise.all([
        fetch(`${API_URL}/api/posts/user/${user._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/users/requests`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/users/connections`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (postsRes.ok) {
        const d = await postsRes.json();
        setPosts(d.posts || []);
      }
      if (reqRes.ok) {
        const d = await reqRes.json();
        setRequests(d.requests || []);
      }
      if (connRes.ok) {
        const d = await connRes.json();
        setConnections({ followers: d.followers || [], following: d.following || [] });
      }
    } catch {}
  };

  useEffect(() => {
    loadProfileData();
  }, [user?._id, token]);

  const handleAccept = async (requesterId) => {
    const res = await fetch(`${API_URL}/api/users/requests/${requesterId}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      loadProfileData();
      setUser((prev) => ({
        ...prev,
        followersCount: (prev.followersCount || 0) + 1,
        followRequestsCount: Math.max(0, (prev.followRequestsCount || 1) - 1),
      }));
    }
  };

  const handleReject = async (requesterId) => {
    const res = await fetch(`${API_URL}/api/users/requests/${requesterId}/reject`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setRequests((prev) => prev.filter((r) => r._id !== requesterId));
    }
  };

  const handleRemoveFollower = async (followerId) => {
    const res = await fetch(`${API_URL}/api/users/followers/${followerId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConnections((prev) => ({
        ...prev,
        followers: prev.followers.filter((f) => f._id !== followerId),
      }));
      setUser((prev) => ({ ...prev, followersCount: Math.max(0, (prev.followersCount || 1) - 1) }));
    }
  };

  const handleUnfollow = async (targetId) => {
    const res = await fetch(`${API_URL}/api/users/${targetId}/unfollow`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConnections((prev) => ({
        ...prev,
        following: prev.following.filter((f) => f._id !== targetId),
      }));
      setUser((prev) => ({ ...prev, followingCount: Math.max(0, (prev.followingCount || 1) - 1) }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-lime-400 text-zinc-950 font-black text-2xl flex items-center justify-center uppercase shrink-0">
              {user?.username?.[0] || 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold">@{user?.username}</h2>
                {user?.isPrivate ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-800 text-lime-400 text-xs font-medium">
                    <Lock className="w-3 h-3" /> Private
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-lime-400/20 text-lime-600 dark:text-lime-400 text-xs font-medium">
                    <Globe className="w-3 h-3" /> Public
                  </span>
                )}
              </div>
              <p className="text-sm text-stone-600 dark:text-zinc-300 mt-1">
                {user?.bio || 'No bio yet.'}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition shrink-0"
          >
            + Create Post
          </button>
        </div>

        {/* Counts */}
        <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-stone-200 dark:border-zinc-800 text-center">
          <button onClick={() => setTab('posts')} className="p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-800">
            <p className="text-lg font-extrabold">{posts.length}</p>
            <p className="text-xs text-stone-500 dark:text-zinc-400">Posts</p>
          </button>
          <button onClick={() => setTab('followers')} className="p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-800">
            <p className="text-lg font-extrabold">{connections.followers.length}</p>
            <p className="text-xs text-stone-500 dark:text-zinc-400">Followers</p>
          </button>
          <button onClick={() => setTab('following')} className="p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-800">
            <p className="text-lg font-extrabold">{connections.following.length}</p>
            <p className="text-xs text-stone-500 dark:text-zinc-400">Following</p>
          </button>
        </div>

        {requests.length > 0 && (
          <button
            onClick={() => setTab('requests')}
            className="mt-4 w-full py-2 rounded-xl bg-lime-400/15 text-lime-600 dark:text-lime-400 text-sm font-semibold"
          >
            {requests.length} Pending Follow Request{requests.length > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'posts' && (
        <div className="space-y-4">
          {posts.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl">
              <p className="text-stone-500 dark:text-zinc-400 text-sm">You haven&apos;t posted anything yet.</p>
            </div>
          ) : (
            posts.map((p) => (
              <PostCard
                key={p._id}
                post={p}
                onUpdate={(updated) => setPosts((prev) => prev.map((x) => (x._id === updated._id ? updated : x)))}
                onDelete={(id) => setPosts((prev) => prev.filter((x) => x._id !== id))}
              />
            ))
          )}
        </div>
      )}

      {tab === 'followers' && (
        <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold">Followers</h3>
          {connections.followers.length === 0 ? (
            <p className="text-sm text-stone-500">No followers yet.</p>
          ) : (
            connections.followers.map((f) => (
              <div key={f._id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase">
                    {f.username[0]}
                  </div>
                  <span className="font-semibold text-sm">@{f.username}</span>
                </div>
                <button
                  onClick={() => handleRemoveFollower(f._id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-500 text-xs font-semibold hover:bg-red-500/20"
                >
                  <UserMinus className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'following' && (
        <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold">Following</h3>
          {connections.following.length === 0 ? (
            <p className="text-sm text-stone-500">Not following anyone yet.</p>
          ) : (
            connections.following.map((f) => (
              <div key={f._id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase">
                    {f.username[0]}
                  </div>
                  <span className="font-semibold text-sm">@{f.username}</span>
                </div>
                <button
                  onClick={() => handleUnfollow(f._id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-200 dark:bg-zinc-800 text-xs font-semibold hover:bg-red-500/10 hover:text-red-500"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Unfollow
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold">Follow Requests</h3>
          {requests.length === 0 ? (
            <p className="text-sm text-stone-500">No pending requests.</p>
          ) : (
            requests.map((r) => (
              <div key={r._id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase">
                    {r.username[0]}
                  </div>
                  <span className="font-semibold text-sm">@{r.username}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAccept(r._id)}
                    className="p-2 rounded-lg bg-lime-400 text-zinc-950 hover:bg-lime-500"
                    title="Accept"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleReject(r._id)}
                    className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20"
                    title="Decline"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
