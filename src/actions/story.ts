'use server';

import { getCurrentUserWithTenant } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function markDemoStorySeenAction(): Promise<{ ok: boolean }> {
  const current = await getCurrentUserWithTenant();
  if (!current || !current.tenant?.is_demo) {
    return { ok: false };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ demo_story_seen: true })
    .eq('id', current.user.id);

  return { ok: !error };
}
