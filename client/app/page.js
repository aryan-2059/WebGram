'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AuthScreen from '../components/AuthScreen';
import Navbar from '../components/Navbar';
import PostCard from '../components/PostCard';
import CreatePost from '../components/CreatePost';
import ExploreView from '../components/ExploreView';
import InboxView from '../components/InboxView';
import NotificationsView from '../components/NotificationsView';
import ProfileView from '../components/ProfileView';
import SettingsView from '../components/SettingsView';

export default function HomePage() {
  const { user, token, loading, API_URL } = useAuth();
  const [activeTab, setActiveTab] = useState('feed');
  const [feedPosts, setFeedPosts] = useState([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const loadFeed = async () => {
    if (!token) return;
    setFeedLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/posts/feed`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFeedPosts(data.posts || []);
      }
    } finally {
      setFeedLoading(false);
    }
  };

  useEffect(() => {
    if (token && activeTab === 'feed') {
      loadFeed();
    }
  }, [token, activeTab]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-lime-400 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 pb-20 md:pb-8">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="md:pl-64">
        <div className="max-w-2xl mx-auto px-4 py-6">
          {activeTab === 'feed' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-extrabold">Your Feed</h1>
                <button
                  onClick={() => setActiveTab('create')}
                  className="px-3.5 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-xs transition"
                >
                  + New Post
                </button>
              </div>

              {feedLoading ? (
                <p className="text-sm text-stone-500 dark:text-zinc-400">Loading posts...</p>
              ) : feedPosts.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3">
                  <p className="font-semibold">Your feed is quiet</p>
                  <p className="text-sm text-stone-500 dark:text-zinc-400">
                    Follow friends in Explore or create your first post!
                  </p>
                  <button
                    onClick={() => setActiveTab('explore')}
                    className="px-4 py-2 rounded-xl bg-lime-400 text-zinc-950 font-bold text-sm"
                  >
                    Explore People
                  </button>
                </div>
              ) : (
                feedPosts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    onUpdate={(updated) =>
                      setFeedPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
                    }
                    onDelete={(id) => setFeedPosts((prev) => prev.filter((p) => p._id !== id))}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'explore' && <ExploreView />}

          {activeTab === 'create' && (
            <CreatePost
              onPostCreated={(newPost) => {
                setFeedPosts((prev) => [newPost, ...prev]);
                setActiveTab('feed');
              }}
            />
          )}

          {activeTab === 'inbox' && <InboxView />}

          {activeTab === 'notifications' && <NotificationsView />}

          {activeTab === 'profile' && <ProfileView onOpenCreate={() => setActiveTab('create')} />}

          {activeTab === 'settings' && <SettingsView />}
        </div>
      </main>
    </div>
  );
}
