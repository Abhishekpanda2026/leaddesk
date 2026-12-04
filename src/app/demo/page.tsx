import Link from 'next/link';
import { DemoSignupForm } from '@/components/forms/demo-signup-form';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';

export default function DemoSignupPage() {
  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || undefined;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-muted-foreground">
              {dict.common.appName}
            </span>
            <Badge variant="secondary">7-day free demo</Badge>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {dict.demo.pageTitle}
          </CardTitle>
          <CardDescription>{dict.demo.pageSubtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <DemoSignupForm turnstileSiteKey={turnstileSiteKey} />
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
