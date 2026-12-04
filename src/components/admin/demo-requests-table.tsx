'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  CalendarPlus,
  CheckCircle2,
  Flame,
  MessageCircle,
} from 'lucide-react';
import {
  convertDemoToClientAction,
  extendDemoAction,
} from '@/actions/admin';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AdminDemoRequestRow } from '@/lib/admin-query';
import { formatIstDateTime } from '@/lib/date';

function buildDemoFollowupWhatsApp(phone: string, name: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi ${name}, saw you tried the LeadDesk demo! How was your experience? Happy to help set up your institute.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function getDemoStatusBadgeClass(status: string): string {
  switch (status) {
    case 'converted':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'active':
      return 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20';
    case 'expired':
      return 'bg-muted text-muted-foreground border-border';
    case 'created':
    default:
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
  }
}

function getStoryBadgeClass(status: 'none' | 'partial' | 'complete'): string {
  switch (status) {
    case 'complete':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'partial':
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
    case 'none':
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function DemoRequestsTable({ rows }: { rows: AdminDemoRequestRow[] }) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    tenantId?: string;
  } | null>(null);

  function handleExtend(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await extendDemoAction(id);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: res.message || 'Demo extended by 7 days.',
        });
      }
    });
  }

  function handleConvert(id: string, name: string) {
    if (
      !window.confirm(
        `Convert ${name}'s demo into a real client? This clears sample demo data and keeps the owner login.`
      )
    ) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await convertDemoToClientAction(id);
      if (res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: 'Demo converted to real client.',
          tenantId: res.tenantId,
        });
      }
    });
  }

  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No demo requests yet. Share <code>/demo</code> to let prospects try
          LeadDesk.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
            feedback.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.tenantId ? (
            <Link
              href={`/admin/clients/${feedback.tenantId}`}
              className="font-semibold underline underline-offset-4"
            >
              Open client page
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {rows.map(
          ({
            request: r,
            demoExpiresAt,
            pageVisits,
            tenantIsDemo,
            storyWatchStatus,
            lastSceneReached,
            usedCalculator,
          }) => {
            const isHot =
              (r.login_count >= 2 ||
                storyWatchStatus === 'complete' ||
                usedCalculator) &&
              r.status !== 'converted' &&
              r.status !== 'expired';

          return (
            <Card
              key={r.id}
              className={
                isHot ? 'border-orange-500/40 bg-orange-500/5' : undefined
              }
            >
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">{r.name}</p>
                      {isHot ? (
                        <Badge className="bg-orange-600 text-white border-orange-600">
                          <Flame className="size-3" />
                          <span>Hot</span>
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.email} · {r.whatsapp}
                    </p>
                  </div>
                  <Badge className={getDemoStatusBadgeClass(r.status)}>
                    {r.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>Created: {formatIstDateTime(r.created_at)}</div>
                  <div>
                    Logins: <strong className="text-foreground">{r.login_count}</strong> · Visits:{' '}
                    <strong className="text-foreground">{pageVisits}</strong>
                  </div>
                  <div>
                    Last login:{' '}
                    {r.last_login_at ? formatIstDateTime(r.last_login_at) : 'Never'}
                  </div>
                  <div>
                    Expires:{' '}
                    {demoExpiresAt ? formatIstDateTime(demoExpiresAt) : '—'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Story:</span>
                    <Badge className={getStoryBadgeClass(storyWatchStatus)}>
                      {storyWatchStatus}
                    </Badge>
                  </div>
                  <div>
                    Last scene: {lastSceneReached ?? '—'}
                    {usedCalculator ? ' · Calc' : ''}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={buildDemoFollowupWhatsApp(r.whatsapp, r.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                      className:
                        'h-10 flex-1 border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300',
                    })}
                  >
                    <MessageCircle className="size-4" />
                    <span>WhatsApp</span>
                  </a>

                  {tenantIsDemo && r.status !== 'converted' ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleExtend(r.id)}
                        className="h-10"
                      >
                        <CalendarPlus className="size-4" />
                        <span>+7 days</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleConvert(r.id, r.name)}
                        className="h-10 w-full"
                      >
                        <CheckCircle2 className="size-4" />
                        <span>Convert to real client</span>
                      </Button>
                    </>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border bg-background md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Prospect</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Engagement</th>
              <th className="px-4 py-3">Watched story</th>
              <th className="px-4 py-3">Last scene reached</th>
              <th className="px-4 py-3">Last login</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(
              ({
                request: r,
                demoExpiresAt,
                pageVisits,
                tenantIsDemo,
                storyWatchStatus,
                lastSceneReached,
                usedCalculator,
              }) => {
                const isHot =
                  (r.login_count >= 2 ||
                    storyWatchStatus === 'complete' ||
                    usedCalculator) &&
                  r.status !== 'converted' &&
                  r.status !== 'expired';

                return (
                  <tr
                    key={r.id}
                    className={
                      isHot
                        ? 'bg-orange-500/5 hover:bg-orange-500/10'
                        : 'hover:bg-muted/20'
                    }
                  >
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{r.name}</span>
                        {isHot ? (
                          <Badge className="bg-orange-600 text-white border-orange-600">
                            <Flame className="size-3" />
                            <span>Hot</span>
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {r.email} · {r.whatsapp}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                      {formatIstDateTime(r.created_at)}
                      {demoExpiresAt ? (
                        <p>Exp {formatIstDateTime(demoExpiresAt)}</p>
                      ) : null}
                    </td>

                    <td className="px-4 py-3 align-middle text-xs">
                      <span className="font-semibold">{r.login_count}</span>{' '}
                      logins ·{' '}
                      <span className="font-medium">{pageVisits}</span> visits
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-1.5">
                        <Badge className={getStoryBadgeClass(storyWatchStatus)}>
                          {storyWatchStatus}
                        </Badge>
                        {usedCalculator ? (
                          <Badge variant="outline" className="text-[10px]">
                            Calc
                          </Badge>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                      {lastSceneReached ?? '—'}
                    </td>

                    <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                      {r.last_login_at
                        ? formatIstDateTime(r.last_login_at)
                        : 'Never'}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <Badge className={getDemoStatusBadgeClass(r.status)}>
                        {r.status}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={buildDemoFollowupWhatsApp(r.whatsapp, r.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({
                            variant: 'outline',
                            size: 'sm',
                            className:
                              'h-9 border-emerald-600/40 bg-emerald-600/10 px-3 text-emerald-700 hover:bg-emerald-600/20 dark:text-emerald-300',
                          })}
                        >
                          <MessageCircle className="size-3.5" />
                          <span>WhatsApp them</span>
                        </a>

                        {tenantIsDemo && r.status !== 'converted' ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleExtend(r.id)}
                              className="h-9 px-3"
                            >
                              Extend demo 7 days
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleConvert(r.id, r.name)}
                              className="h-9 px-3"
                            >
                              Convert to real client
                            </Button>
                          </>
                        ) : r.tenant_id ? (
                          <Link
                            href={`/admin/clients/${r.tenant_id}`}
                            className={buttonVariants({
                              variant: 'ghost',
                              size: 'sm',
                              className: 'h-9 px-3',
                            })}
                          >
                            View client
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              }
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
