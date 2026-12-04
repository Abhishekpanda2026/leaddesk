import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { formatIstDateTime } from '@/lib/date';
import { dict } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/server';
import { getActiveWhatsAppProviderMode } from '@/lib/whatsapp';
import { getTemplateLabel } from '@/lib/whatsapp/templates';
import type { MessageLog } from '@/types/database';

function getMessageStatusClass(status: string): string {
  switch (status) {
    case 'sent':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'failed':
      return 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20';
    case 'mocked':
    default:
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
  }
}

async function MessagesContent() {
  const current = await getCurrentUserWithTenant();
  if (!current || !current.tenant) {
    redirect('/login');
  }

  if (current.profile.role !== 'owner') {
    redirect('/app/leads');
  }

  const supabase = await createClient();
  const { data: logs } = await supabase
    .from('message_logs')
    .select('*')
    .eq('tenant_id', current.tenant.id)
    .order('created_at', { ascending: false })
    .limit(50)
    .returns<MessageLog[]>();

  const providerMode = getActiveWhatsAppProviderMode();
  const rows = logs ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge
          variant="secondary"
          className={
            providerMode === 'cloud'
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
          }
        >
          {providerMode === 'cloud'
            ? dict.messages.cloudModeBadge
            : dict.messages.mockModeBadge}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Showing latest {rows.length} messages
        </span>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center space-y-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageSquare className="size-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">
                {dict.messages.emptyTitle}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {dict.messages.emptyDesc}
              </p>
            </div>
            <Link
              href="/app/settings"
              className={buttonVariants({ className: 'h-11 px-5' })}
            >
              {dict.messages.goToSettings}
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 md:hidden">
            {rows.map((log) => (
              <Card key={log.id}>
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {getTemplateLabel(log.template)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        To: {log.to_number}
                      </p>
                    </div>
                    <Badge className={getMessageStatusClass(log.status)}>
                      {log.status}
                    </Badge>
                  </div>

                  <p className="rounded-lg bg-muted/40 p-2.5 text-sm leading-relaxed">
                    {log.body}
                  </p>

                  {log.error ? (
                    <p className="text-xs text-destructive">{log.error}</p>
                  ) : null}

                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {log.provider} · {formatIstDateTime(log.created_at)}
                    </span>
                    {log.lead_id ? (
                      <Link
                        href={`/app/leads/${log.lead_id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {dict.messages.viewLead}
                      </Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-background md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Template</th>
                  <th className="px-4 py-3">To</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Sent at</th>
                  <th className="px-4 py-3 text-right">Lead</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 align-top font-medium whitespace-nowrap">
                      {getTemplateLabel(log.template)}
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap text-muted-foreground">
                      {log.to_number}
                    </td>
                    <td className="max-w-md px-4 py-3 align-top">
                      <p className="text-sm leading-snug">{log.body}</p>
                      {log.error ? (
                        <p className="mt-1 text-xs text-destructive">
                          {log.error}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge className={getMessageStatusClass(log.status)}>
                          {log.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {log.provider}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap text-xs text-muted-foreground">
                      {formatIstDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {log.lead_id ? (
                        <Link
                          href={`/app/leads/${log.lead_id}`}
                          className={buttonVariants({
                            variant: 'ghost',
                            size: 'sm',
                            className: 'h-8 px-2.5',
                          })}
                        >
                          {dict.messages.viewLead}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function AppMessagesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.messages.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dict.messages.subtitle}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-3">
            <div className="h-8 w-44 animate-pulse rounded-lg bg-muted" />
            <div className="h-64 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <MessagesContent />
      </Suspense>
    </div>
  );
}
