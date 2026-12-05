'use client';

import { useState } from 'react';
import { Heart, MessageCircle, Trash2, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PostCard({ post, onUpdate, onDelete }) {
  const { user, token, API_URL } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLike = async () => {
    try {
      const res = await fetch(`${API_URL}/api/posts/${post._id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        onUpdate({
          ...post,
          likesCount: data.likesCount,
          isLiked: data.isLiked,
        });
      }
    } catch {}
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/posts/${post._id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: commentText.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdate({
          ...post,
          commentsCount: data.commentsCount,
          comments: [...(post.comments || []), data.comment],
        });
        setCommentText('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    try {
      const res = await fetch(`${API_URL}/api/posts/${post._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        onDelete(post._id);
      }
    } catch {}
  };

  const isOwner = post.author?._id === user?._id || user?.role === 'admin';
  const mediaSrc = post.mediaUrl ? `${API_URL}${post.mediaUrl}` : null;

  return (
    <article className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-lime-400 text-zinc-950 font-bold flex items-center justify-center text-sm uppercase">
            {post.author?.username?.[0] || 'U'}
          </div>
          <div>
            <p className="font-semibold text-sm">@{post.author?.username}</p>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              {new Date(post.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        {isOwner && (
          <button
            onClick={handleDelete}
            className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-500/10 transition"
            title="Delete post"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Media */}
      {mediaSrc && post.mediaType === 'image' && (
        <div className="bg-black/5 dark:bg-black/40 max-h-[480px] overflow-hidden flex items-center justify-center">
          <img
            src={mediaSrc}
            alt={post.caption || 'Post media'}
            className="w-full max-h-[480px] object-contain"
          />
        </div>
      )}
      {mediaSrc && post.mediaType === 'video' && (
        <div className="bg-black max-h-[480px] flex items-center justify-center">
          <video src={mediaSrc} controls className="w-full max-h-[480px]" />
        </div>
      )}

      {/* Actions & Caption */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center gap-5">
          <button
            onClick={handleLike}
            className="flex items-center gap-1.5 group transition"
          >
            <Heart
              className={`w-6 h-6 transition-transform group-active:scale-125 ${
                post.isLiked
                  ? 'fill-red-500 text-red-500'
                  : 'text-stone-600 dark:text-zinc-300 hover:text-red-500'
              }`}
            />
            <span className={`text-sm font-semibold ${post.isLiked ? 'text-red-500' : ''}`}>
              {post.likesCount}
            </span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 text-stone-600 dark:text-zinc-300 hover:text-lime-500 transition"
          >
            <MessageCircle className="w-6 h-6" />
            <span className="text-sm font-semibold">{post.commentsCount}</span>
          </button>
        </div>

        {post.caption && (
          <p className="text-sm leading-relaxed">
            <span className="font-semibold mr-2">@{post.author?.username}</span>
            {post.caption}
          </p>
        )}

        {/* Comments Section */}
        {showComments && (
          <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 space-y-3">
            <div className="max-h-44 overflow-y-auto space-y-2">
              {post.comments?.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-zinc-400">No comments yet. Be the first!</p>
              ) : (
                post.comments.map((c) => (
                  <div key={c._id} className="text-sm flex items-start gap-2">
                    <span className="font-semibold text-lime-600 dark:text-lime-400">
                      @{c.user?.username || 'user'}
                    </span>
                    <span className="text-stone-700 dark:text-zinc-200">{c.text}</span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleComment} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 text-sm rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none"
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                className="p-2 rounded-xl bg-lime-400 text-zinc-950 font-semibold disabled:opacity-50 hover:bg-lime-500 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
