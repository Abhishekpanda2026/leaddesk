import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/login"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            Back to LeadDesk
          </Link>
          <Badge variant="outline">Template — review with a lawyer</Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Privacy Policy</CardTitle>
            <p className="text-xs text-muted-foreground">
              Template notice: please review and customize with legal counsel
              before launching publicly.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                1. Information we collect
              </h2>
              <p>
                LeadDesk collects account details provided by business owners
                and staff (name, email address, phone/WhatsApp number) as well
                as enquiry details submitted through hosted forms or connected
                ad webhooks (lead name, phone number, email, course or service
                interest, and call/follow-up notes).
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                2. How we use data
              </h2>
              <p>
                Information is used solely to deliver lead alerts, student
                auto-replies, follow-up reminders, and conversion reports for the
                corresponding business workspace. Each business workspace is
                isolated using database Row Level Security.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                3. Sub-processors & third-party services
              </h2>
              <p>
                LeadDesk uses Supabase (database and authentication), Vercel
                (application hosting), Gmail SMTP / configured email provider
                (transactional email), and Meta WhatsApp Cloud API (optional
                WhatsApp notifications when enabled).
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                4. Data retention & deletion
              </h2>
              <p>
                Demo workspaces expire after 7 days and sample demo data is
                automatically refreshed or deactivated. Active client records are
                retained while the account remains active or until deletion is
                requested by the business owner.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                5. Contact
              </h2>
              <p>
                For privacy or deletion requests, replace this line with your
                registered business name, support email, and address before
                production launch.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
