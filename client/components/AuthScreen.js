'use client';

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, XCircle, Sparkles } from 'lucide-react';

export default function AuthScreen() {
  const { loginSuccess, API_URL } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'bio'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null); // null | 'available' | 'taken' | 'short'
  const [password, setPassword] = useState('');
  const [dob, setDob] = useState('');

  // Bio onboarding state
  const [bio, setBio] = useState('');
  const [pendingAuth, setPendingAuth] = useState(null);

  const checkUsername = async (val) => {
    setUsername(val);
    const clean = val.trim().toLowerCase();
    if (clean.length < 5) {
      setUsernameStatus('short');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/auth/check-username?username=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setUsernameStatus(data.available ? 'available' : 'taken');
    } catch {
      setUsernameStatus(null);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      loginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (username.trim().length < 5) {
      setError('Username must be at least 5 characters');
      return;
    }
    if (usernameStatus === 'taken') {
      setError('That username is already taken');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone, password, username, dob }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      setPendingAuth({ token: data.token, user: data.user });
      setMode('bio');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBio = async (e) => {
    e.preventDefault();
    if (!pendingAuth) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pendingAuth.token}`,
        },
        body: JSON.stringify({ bio }),
      });
      const data = await res.json();
      if (res.ok) {
        loginSuccess(pendingAuth.token, data.user);
      } else {
        loginSuccess(pendingAuth.token, pendingAuth.user);
      }
    } catch {
      loginSuccess(pendingAuth.token, pendingAuth.user);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-stone-100 dark:bg-zinc-950">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-lime-400 flex items-center justify-center text-zinc-950 font-black text-2xl">
            W
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Web<span className="text-lime-500">Gram</span>
          </h1>
        </div>

        {mode !== 'bio' && (
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 dark:bg-zinc-800 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-lime-400 text-zinc-950 shadow-sm'
                  : 'text-stone-600 dark:text-zinc-300'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-lime-400 text-zinc-950 shadow-sm'
                  : 'text-stone-600 dark:text-zinc-300'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
                Username or Phone Number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. aryan_dev or 9876543210"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In to WebGram'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1">
                Username (min 5 chars)
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  minLength={5}
                  value={username}
                  onChange={(e) => checkUsername(e.target.value)}
                  placeholder="your_username"
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm pr-10"
                />
                {usernameStatus === 'available' && (
                  <CheckCircle2 className="w-5 h-5 text-lime-500 absolute right-3 top-2.5" />
                )}
                {(usernameStatus === 'taken' || usernameStatus === 'short') && (
                  <XCircle className="w-5 h-5 text-red-500 absolute right-3 top-2.5" />
                )}
              </div>
              {usernameStatus === 'taken' && (
                <p className="text-xs text-red-500 mt-1">Username is already occupied</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Continue'}
            </button>
          </form>
        )}

        {mode === 'bio' && (
          <form onSubmit={handleSaveBio} className="space-y-4">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-400/20 text-lime-600 dark:text-lime-400 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" /> Account Created!
              </div>
              <h2 className="text-xl font-bold">Add your Bio</h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Tell WebGram a little about yourself before jumping in.
              </p>
            </div>

            <textarea
              rows={3}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Photographer, coder, coffee lover ☕"
              className="w-full px-4 py-3 rounded-xl bg-stone-100 dark:bg-zinc-800 border border-transparent focus:border-lime-500 outline-none text-sm resize-none"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => loginSuccess(pendingAuth.token, pendingAuth.user)}
                className="flex-1 py-2.5 rounded-xl bg-stone-200 dark:bg-zinc-800 text-sm font-semibold"
              >
                Skip
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-zinc-950 font-bold text-sm transition"
              >
                {loading ? 'Saving...' : 'Enter WebGram'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
