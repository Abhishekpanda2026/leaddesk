import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';

export async function writeAuditLog(input: {
  actorId: string;
  tenantId?: string | null;
  action: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('audit_logs').insert({
      actor_id: input.actorId,
      tenant_id: input.tenantId ?? null,
      action: input.action,
      meta: input.meta ?? {},
    });

    if (error) {
      console.error('[audit_logs] insert failed:', error);
    }
  } catch (err) {
    console.error('[audit_logs] unexpected error:', err);
  }
}
