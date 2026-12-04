import { Suspense } from 'react';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string }>;
}) {
  const params = await searchParams;
  const tokenHash = params.token_hash?.trim() || '';

  if (!tokenHash) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-destructive">
          This password reset link is invalid or incomplete.
        </p>
        <Link
          href="/forgot-password"
          className="inline-block font-medium text-primary hover:underline"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm tokenHash={tokenHash} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string }>;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 p-4">
      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl font-bold tracking-tight">
            Choose a new password
          </CardTitle>
          <CardDescription>
            Enter your new LeadDesk password below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={<div className="h-44 animate-pulse rounded-lg bg-muted" />}
          >
            <ResetPasswordContent searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
