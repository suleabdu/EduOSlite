import { supabase } from './supabase';

export async function loadMemberships(userId: string) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('school_memberships')
    .select('id, school_id, user_id, role, status, schools(id,name,slug,status)')
    .eq('user_id', userId)
    .eq('status', 'active');
  if (error) throw error;
  return data ?? [];
}

export async function isPlatformAdmin(userId: string) {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function getProfile(userId: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export function friendlyError(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error && 'message' in error) return String((error as { message: unknown }).message);
  return 'Something went wrong. Please try again.';
}
