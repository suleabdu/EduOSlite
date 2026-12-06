import { supabase } from './supabase';
import type { RoleMembership } from './types';

export async function loadMemberships(userId: string): Promise<RoleMembership[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('school_memberships')
    .select('id, school_id, user_id, role, status, schools(id,name,slug,status)')
    .eq('user_id', userId)
    .eq('status', 'active');
  if (error) throw error;

  // Depending on the relationship metadata returned by PostgREST, a joined
  // relation may be represented as an object or a one-element array. The app
  // deliberately exposes one normalized school object to its consumers.
  return (data ?? []).map((row: any): RoleMembership => {
    const joinedSchool = Array.isArray(row.schools)
      ? row.schools[0] ?? null
      : row.schools ?? null;

    return {
      id: String(row.id),
      school_id: String(row.school_id),
      user_id: String(row.user_id),
      role: row.role as RoleMembership['role'],
      status: row.status as RoleMembership['status'],
      schools: joinedSchool
        ? {
            id: String(joinedSchool.id),
            name: String(joinedSchool.name),
            slug: String(joinedSchool.slug),
            status: String(joinedSchool.status),
          }
        : null,
    };
  });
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
