'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, MessageSquare, PlayCircle, Settings, ShieldAlert, Users } from 'lucide-react';
import { cn } from 'cn';
import { exitImpersonationAction } from '@/actions/admin';
import { DemoBanner } from '@/components/demo/demo-banner';
import { DemoPageTracker } from '@/components/demo/demo-page-tracker';
import { DemoTour } from '@/components/demo/demo-tour';
import { DemoStoryModal } from '@/components/story/DemoStoryModal';
import { LogoutButton } from '@/components/layout/logout-button';
import { Badge } from '@/components/ui/badge';
import { dict } from '@/lib/i18n';
import type { UserRole } from '@/types/database';

interface AppShellProps {
  tenantId: string;
  tenantName: string;
  userName: string;
  role: UserRole;
  isDemo: boolean;
  demoEndsLabel?: string | null;
  demoStorySeen?: boolean;
  impersonatingTenantName?: string | null;
  children: ReactNode;
}

const ownerNavItems = [
  { href: '/app/leads', label: dict.nav.leads, icon: Users },
  { href: '/app/messages', label: dict.nav.messages, icon: MessageSquare },
  { href: '/app/reports', label: dict.nav.reports, icon: BarChart3 },
  { href: '/app/settings', label: dict.nav.settings, icon: Settings },
];

const staffNavItems = [
  { href: '/app/leads', label: dict.nav.leads, icon: Users },
  { href: '/app/settings', label: dict.nav.settings, icon: Settings },
];

export function AppShell({
  tenantId,
  tenantName,
  userName,
  role,
  isDemo,
  demoEndsLabel,
  demoStorySeen = true,
  impersonatingTenantName,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [tourOpen, setTourOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(isDemo && !demoStorySeen);
  const navItems = role === 'owner' ? ownerNavItems : staffNavItems;

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/20 md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:bg-background">
        <div className="flex h-16 items-center justify-between border-b px-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{tenantName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {dict.common.appName}
            </p>
          </div>
          {isDemo ? <Badge variant="secondary">Demo</Badge> : null}
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-3 space-y-2">
          <button
            type="button"
            onClick={() => setStoryOpen(true)}
            className="flex h-10 w-full items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <PlayCircle className="size-4 shrink-0" />
            <span>Watch workflow (70s)</span>
          </button>
          <div className="px-2 py-1">
            <p className="truncate text-sm font-medium">{userName}</p>
            <p className="text-xs capitalize text-muted-foreground">{role}</p>
          </div>
          <LogoutButton />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-base font-semibold">{tenantName}</span>
          {isDemo ? <Badge variant="secondary">Demo</Badge> : null}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStoryOpen(true)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
          >
            <PlayCircle className="size-3.5" />
            <span>Story</span>
          </button>
          <LogoutButton compact />
        </div>
      </header>

      {/* Main column */}
      <div className="flex flex-1 flex-col min-w-0">
        {impersonatingTenantName ? (
          <div className="bg-red-600 px-4 py-2 text-white">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
                <ShieldAlert className="size-4 shrink-0" />
                <span>
                  {dict.admin.impersonationBanner} {impersonatingTenantName}.
                </span>
              </div>
              <form action={exitImpersonationAction}>
                <button
                  type="submit"
                  className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  {dict.admin.exitImpersonation}
                </button>
              </form>
            </div>
          </div>
        ) : null}

        {isDemo && demoEndsLabel ? (
          <>
            <DemoBanner
              demoEndsLabel={demoEndsLabel}
              onStartTour={() => setTourOpen(true)}
              onReplayStory={() => setStoryOpen(true)}
            />
            <DemoTour
              tenantId={tenantId}
              forceOpen={tourOpen}
              onClose={() => setTourOpen(false)}
            />
            <DemoPageTracker />
          </>
        ) : null}

        <DemoStoryModal
          open={storyOpen}
          onClose={() => setStoryOpen(false)}
          isDemoTenant={isDemo}
          markSeenOnOpen={isDemo && !demoStorySeen}
        />

        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary"
        className={cn(
          'fixed inset-x-0 bottom-0 z-20 grid h-16 border-t bg-background md:hidden',
          role === 'owner' ? 'grid-cols-4' : 'grid-cols-2'
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="size-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
