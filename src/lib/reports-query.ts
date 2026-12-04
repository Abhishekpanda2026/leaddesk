import 'server-only';

import {
  computeLeadReportMetrics,
  type LeadReportMetrics,
} from '@/lib/reports-calc';
import { createClient } from '@/lib/supabase/server';
import type { Lead, ReportSnapshot } from '@/types/database';

export async function getTenantReportForRange(
  tenantId: string,
  startIso: string,
  endIso: string
): Promise<LeadReportMetrics> {
  const supabase = await createClient();

  const { data: leads } = await supabase
    .from('leads')
    .select('source, status, first_called_at, created_at')
    .eq('tenant_id', tenantId)
    .gte('created_at', startIso)
    .lte('created_at', endIso)
    .returns<
      Pick<Lead, 'source' | 'status' | 'first_called_at' | 'created_at'>[]
    >();

  return computeLeadReportMetrics(leads ?? [], startIso, endIso);
}

export async function getTenantSavedReports(
  tenantId: string
): Promise<ReportSnapshot[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('reports')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('period_start', { ascending: false })
    .limit(8)
    .returns<ReportSnapshot[]>();

  return data ?? [];
}
