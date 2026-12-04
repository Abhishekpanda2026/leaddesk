import Link from 'next/link';
import { cn } from 'cn';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold tracking-tight">
              {dict.common.appName}
            </CardTitle>
            <Badge variant="secondary">v1</Badge>
          </div>
          <CardDescription>
            Simple lead management for local businesses.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Sign in with your account to view leads, track follow-ups, and
            manage settings.
          </p>
          <Link
            href="/login"
            className={cn(buttonVariants({ size: 'lg' }), 'h-11 w-full text-base')}
          >
            {dict.auth.signInButton}
          </Link>
        </CardContent>
      </Card>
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
