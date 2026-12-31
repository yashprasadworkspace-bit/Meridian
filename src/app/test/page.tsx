'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function TestPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('rooms')
      .select('id, name, slug, accent_color')
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRooms(data ?? []);
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-white p-8 font-mono">
      <h1 className="text-xl mb-4">Meridian Supabase Check</h1>
      {error && <p className="text-red-400">Error: {error}</p>}
      {!error && rooms.length === 0 && (
        <p className="text-zinc-400">
          Connected (0 rooms returned — normal since RLS requires sign-in).
        </p>
      )}
      <pre className="mt-4 text-cyan-400">{JSON.stringify(rooms, null, 2)}</pre>
    </div>
  );
}
