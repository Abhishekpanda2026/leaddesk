import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { formatIstDateTime, getIstTodayString } from '@/lib/date';
import { getSourceLabel, getStatusLabel } from '@/lib/leads-meta';
import {
  getTenantTeamMembers,
  queryLeadsForExport,
} from '@/lib/leads-query';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { parseLeadFilterParams } from '@/lib/validators/lead';

function escapeCsvCell(value: string | null | undefined): string {
  const raw = value ?? '';
  // Guard against spreadsheet formula injection (=, @, tab, CR) without altering +91 phones
  const safe = /^[=@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: NextRequest) {
  const current = await getCurrentUserWithTenant();
  if (!current) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (
    current.profile.role === 'super_admin' ||
    !current.tenant ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const filters = parseLeadFilterParams({
    status: sp.get('status') ?? undefined,
    source: sp.get('source') ?? undefined,
    date: sp.get('date') ?? undefined,
    from: sp.get('from') ?? undefined,
    to: sp.get('to') ?? undefined,
    assigned: sp.get('assigned') ?? undefined,
    q: sp.get('q') ?? undefined,
  });

  const nowMs = Date.now();
  const [leads, members] = await Promise.all([
    queryLeadsForExport(current.tenant.id, filters, nowMs),
    getTenantTeamMembers(current.tenant.id),
  ]);

  const memberMap = new Map(members.map((m) => [m.id, m.full_name]));

  const headers = [
    'Name',
    'Phone',
    'Email',
    'Course',
    'Source',
    'Campaign',
    'Status',
    'Assigned To',
    'Notes',
    'First Called At',
    'Created At',
  ];

  const rows = leads.map((lead) => [
    lead.name,
    lead.phone,
    lead.email ?? '',
    lead.course_interest ?? '',
    getSourceLabel(lead.source),
    lead.campaign ?? '',
    getStatusLabel(lead.status),
    lead.assigned_to ? (memberMap.get(lead.assigned_to) ?? '') : '',
    lead.notes ?? '',
    lead.first_called_at ? formatIstDateTime(lead.first_called_at) : '',
    formatIstDateTime(lead.created_at),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const filename = `leaddesk-leads-${getIstTodayString(nowMs)}.csv`;

  return new NextResponse(csvLines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
