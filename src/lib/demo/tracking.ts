import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { DemoRequest } from '@/types/database';

export async function recordDemoLogin(userId: string): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: req } = await admin
      .from('demo_requests')
      .select('id, status, login_count')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<Pick<DemoRequest, 'id' | 'status' | 'login_count'>>();

    if (!req) {
      return;
    }

    const nextStatus = req.status === 'created' ? 'active' : req.status;

    await admin
      .from('demo_requests')
      .update({
        login_count: (req.login_count ?? 0) + 1,
        last_login_at: new Date().toISOString(),
        status: nextStatus,
      })
      .eq('id', req.id);
  } catch (err) {
    console.error('[demo-tracking] recordDemoLogin failed:', err);
  }
}

export async function logDemoPageVisit(
  tenantId: string,
  userId: string,
  path: string
): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: req } = await admin
      .from('demo_requests')
      .select('id')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string }>();

    await admin.from('demo_page_events').insert({
      demo_request_id: req?.id ?? null,
      tenant_id: tenantId,
      user_id: userId,
      path: path.slice(0, 120),
    });
  } catch (err) {
    console.error('[demo-tracking] logDemoPageVisit failed:', err);
  }
}
