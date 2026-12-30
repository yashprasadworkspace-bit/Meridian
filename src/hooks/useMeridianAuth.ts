'use client';

import { useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface MeridianProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export function useMeridianAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<MeridianProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function ensureProfile(u: User) {
    const { data } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url')
      .eq('id', u.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
      return data;
    }

    const fallbackName =
      u.user_metadata?.display_name ||
      u.email?.split('@')[0] ||
      `user_${u.id.slice(0, 5)}`;

    const newProfile = {
      id: u.id,
      username: fallbackName.toLowerCase().replace(/[^a-z0-9_]/g, ''),
      display_name: fallbackName,
      avatar_url: u.user_metadata?.avatar_url ?? null,
    };

    const { data: created } = await supabase
      .from('profiles')
      .upsert(newProfile)
      .select('id, username, display_name, avatar_url')
      .single();

    if (created) setProfile(created);
    return created;
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        ensureProfile(currentUser).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) ensureProfile(currentUser);
      else setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signUpWithEmail(email: string, password: string, displayName: string) {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
  }

  async function signInWithEmail(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  }

  async function signOut() {
    return supabase.auth.signOut();
  }

  return { user, profile, loading, signUpWithEmail, signInWithEmail, signOut };
}
