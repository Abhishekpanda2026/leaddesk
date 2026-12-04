'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, FlaskConical, LayoutDashboard, Mail } from 'lucide-react';
import { cn } from 'cn';
import { LogoutButton } from '@/components/layout/logout-button';
import { Badge } from '@/components/ui/badge';
import { dict } from '@/lib/i18n';

interface AdminShellProps {
  userName: string;
  children: ReactNode;
}

const navItems = [
  { href: '/admin', label: dict.nav.overview, icon: LayoutDashboard },
  { href: '/admin/clients', label: dict.nav.clients, icon: Building2 },
  {
    href: '/admin/demo-requests',
    label: dict.nav.demoRequests,
    icon: FlaskConical,
  },
  { href: '/admin/email-test', label: 'Email test', icon: Mail },
];

export function AdminShell({ userName, children }: AdminShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/20 md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:bg-background">
        <div className="flex h-16 items-center justify-between border-b px-4">
          <span className="text-base font-bold tracking-tight">
            {dict.common.appName}
          </span>
          <Badge>{dict.nav.adminBadge}</Badge>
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
          <p className="truncate px-2 py-1 text-sm font-medium">{userName}</p>
          <LogoutButton />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold">{dict.common.appName}</span>
          <Badge>{dict.nav.adminBadge}</Badge>
        </div>
        <LogoutButton compact />
      </header>

      {/* Main content */}
      <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-4 border-t bg-background md:hidden"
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
