import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TermsOfServicePage() {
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
            <CardTitle className="text-2xl font-bold">
              Terms of Service
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Template notice: please review and customize with legal counsel
              before launching publicly.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                1. Service scope
              </h2>
              <p>
                LeadDesk provides a lead capture, WhatsApp alert, and follow-up
                tracking workspace for local businesses. Accounts are provisioned
                by the platform administrator or through self-serve 7-day demos.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                2. Messaging & consent responsibility
              </h2>
              <p>
                Business owners are responsible for obtaining valid consent from
                leads before sending automated WhatsApp messages or making
                follow-up calls, and for complying with Meta WhatsApp Business
                Policies and applicable Indian telecom regulations.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                3. Demo accounts & suspension
              </h2>
              <p>
                Self-serve demo workspaces are provided for evaluation for 7
                days with sample data that may reset periodically. LeadDesk may
                pause or suspend accounts that violate acceptable use, generate
                spam, or have expired plans.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                4. Limitation of liability
              </h2>
              <p>
                LeadDesk is provided on an &ldquo;as is&rdquo; basis. Message
                delivery depends on third-party providers (including Meta
                WhatsApp Cloud API and email gateways) and carrier availability.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
