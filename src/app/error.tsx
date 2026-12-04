'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[LeadDesk Error Boundary]', error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" />
          </div>
          <CardTitle className="text-xl font-bold">
            Something went wrong
          </CardTitle>
          <CardDescription>
            An unexpected error occurred while loading this page.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5 sm:flex-row">
          <Button onClick={reset} className="h-11 flex-1">
            Try again
          </Button>
          <Link
            href="/login"
            className={buttonVariants({
              variant: 'outline',
              className: 'h-11 flex-1',
            })}
          >
            Back to login
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
