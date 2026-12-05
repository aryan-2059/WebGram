'use client';

import { useState } from 'react';
import { Lock, Globe, Sun, Moon, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsView() {
  const { user, setUser, token, theme, toggleTheme, API_URL } = useAuth();
  const [bio, setBio] = useState(user?.bio || '');
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await fetch(`${API_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bio, isPrivate }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setSavedMsg('Settings updated!');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6 space-y-6">
      <h2 className="text-xl font-bold">Profile & Account Settings</h2>

      {/* Theme Toggle */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-stone-100 dark:bg-zinc-800/70">
        <div className="flex items-center gap-3">
          {theme === 'dark' ? <Moon className="w-5 h-5 text-lime-400" /> : <Sun className="w-5 h-5 text-lime-600" />}
          <div>
            <p className="font-semibold text-sm">Appearance</p>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-semibold text-xs transition"
        >
          Switch to {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Private / Public Account */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-stone-100 dark:bg-zinc-800/70">
          <div className="flex items-center gap-3">
            {isPrivate ? (
              <Lock className="w-5 h-5 text-lime-500" />
            ) : (
              <Globe className="w-5 h-5 text-lime-500" />
            )}
            <div>
              <p className="font-semibold text-sm">Account Privacy</p>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                {isPrivate
                  ? 'Private: Only approved followers can see your posts'
                  : 'Public: Anyone on WebGram can see your posts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsPrivate(!isPrivate)}
            className={`px-4 py-2 rounded-xl font-semibold text-xs transition ${
              isPrivate
                ? 'bg-zinc-950 text-lime-400 border border-lime-400'
                : 'bg-stone-200 dark:bg-zinc-700 text-stone-800 dark:text-zinc-100'
            }`}
          >
            {isPrivate ? 'Private' : 'Public'}
          </button>
        </div>

        {/* Bio */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
            Bio
          </label>
          <textarea
            rows={3}
            maxLength={200}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm resize-none"
          />
        </div>

        {savedMsg && <p className="text-sm text-lime-500 font-medium">{savedMsg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
