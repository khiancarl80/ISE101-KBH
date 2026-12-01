import { getSupabaseClient } from '@/lib/supabase';

export async function register(email: string, password: string) {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function login(email: string, password: string) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function logout() {
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) {
    throw error;
  }
}
