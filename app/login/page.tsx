'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMeridianAuth } from '@/hooks/useMeridianAuth';

export default function LoginPage() {
  const router = useRouter();
  const { user, profile, signInWithEmail, signUpWithEmail, signOut } = useMeridianAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { error } = await signUpWithEmail(email, password, displayName);
        setStatus(error ? `Error: ${error.message}` : 'Account created! Switch to Sign In or check your email.');
      } else {
        const { error } = await signInWithEmail(email, password);
        if (error) setStatus(`Error: ${error.message}`);
        else router.push('/test');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0A0B0E', color: '#fff', fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 380, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: 24 }}>
        <h1 style={{ fontSize: 22, margin: '0 0 6px' }}>Meridian Auth</h1>
        <p style={{ fontSize: 13, color: '#a1a1aa', margin: '0 0 20px' }}>
          {user ? `Signed in as ${profile?.display_name ?? user.email}` : 'Sign up or sign in to unlock rooms'}
        </p>
        {user ? (
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => router.push('/test')} style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: 'none', background: '#22d3ee', color: '#000', fontWeight: 600, cursor: 'pointer' }}>Go to /test</button>
            <button onClick={signOut} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Sign Out</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'signup' && (
              <input type="text" placeholder="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: '#111318', color: '#fff' }} />
            )}
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: '#111318', color: '#fff' }} />
            <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: '#111318', color: '#fff' }} />
            <button type="submit" disabled={busy} style={{ padding: '10px 14px', borderRadius: 10, border: 'none', background: '#22d3ee', color: '#000', fontWeight: 600, cursor: 'pointer' }}>
              {busy ? 'Working...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
            </button>
            <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setStatus(null); }} style={{ background: 'transparent', border: 'none', color: '#a1a1aa', fontSize: 13, cursor: 'pointer' }}>
              {mode === 'signup' ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
            </button>
          </form>
        )}
        {status && <p style={{ fontSize: 13, color: status.startsWith('Error') ? '#f87171' : '#34d399', marginTop: 14 }}>{status}</p>}
      </div>
    </div>
  );
}
