import { Suspense } from 'react';
import Link from 'next/link';
import { LoginForm } from '@/components/auth/login-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';

async function LoginCard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === 'no_profile'
      ? dict.auth.profileMissing
      : params.error === 'demo_link_invalid'
        ? dict.demo.linkInvalidError
        : params.error === 'demo_expired'
          ? dict.demo.expiredError
          : undefined;

  return (
    <Card className="w-full max-w-sm shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl font-bold tracking-tight">
          {dict.auth.loginTitle}
        </CardTitle>
        <CardDescription>{dict.auth.loginSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <LoginForm initialError={initialError} />
        <p className="text-center text-xs text-muted-foreground">
          Want to try LeadDesk first?{' '}
          <Link href="/demo" className="font-medium text-primary hover:underline">
            Start a free 7-day demo
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 p-4">
      <Suspense
        fallback={
          <Card className="w-full max-w-sm shadow-sm">
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl font-bold tracking-tight">
                {dict.auth.loginTitle}
              </CardTitle>
              <CardDescription>{dict.auth.loginSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-44 animate-pulse rounded-lg bg-muted" />
            </CardContent>
          </Card>
        }
      >
        <LoginCard searchParams={searchParams} />
      </Suspense>
      <footer className="flex items-center gap-3 text-xs text-muted-foreground">
        <Link href="/privacy" className="hover:underline">
          Privacy Policy
        </Link>
        <span>·</span>
        <Link href="/terms" className="hover:underline">
          Terms of Service
        </Link>
      </footer>
    </main>
  );
}
