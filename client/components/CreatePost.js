'use client';

import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function CreatePost({ onPostCreated }) {
  const { token, API_URL } = useAuth();
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setError('');
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !caption.trim()) {
      setError('Please select media or write a caption');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('caption', caption.trim());
      if (file) formData.append('media', file);

      const res = await fetch(`${API_URL}/api/posts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create post');

      setCaption('');
      clearFile();
      onPostCreated(data.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
      <h2 className="text-lg font-bold">Create New Post</h2>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 dark:border-zinc-700 hover:border-lime-500 rounded-2xl p-6 cursor-pointer transition">
          <ImagePlus className="w-8 h-8 text-lime-500 mb-2" />
          <span className="text-sm font-medium">Upload photo or video from device</span>
          <span className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
            Supports PNG, JPG, JPEG, HEIC, WEBP, GIF, MOV, MP4
          </span>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.heic,.heif,.webp,.gif,.mov,.mp4,.m4v,.webm,image/*,video/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {preview && (
          <div className="relative rounded-xl overflow-hidden bg-black/10 dark:bg-black/40 max-h-72 flex items-center justify-center">
            <button
              type="button"
              onClick={clearFile}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-zinc-950/70 text-white hover:bg-red-500 transition z-10"
            >
              <X className="w-4 h-4" />
            </button>
            {file?.type?.startsWith('video/') || file?.name?.match(/\.(mov|mp4|m4v|webm)$/i) ? (
              <video src={preview} controls className="max-h-72 w-full" />
            ) : (
              <img src={preview} alt="Preview" className="max-h-72 object-contain" />
            )}
          </div>
        )}

        <textarea
          rows={3}
          maxLength={1000}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write a caption..."
          className="w-full px-4 py-3 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm resize-none"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition disabled:opacity-50"
        >
          {loading ? 'Posting...' : 'Share Post'}
        </button>
      </form>
    </div>
  );
}
