import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { PublicLeadForm } from '@/components/forms/public-lead-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { intakeKeySchema } from '@/lib/validators/intake';
import type { Tenant } from '@/types/database';

type PublicTenantSummary = Pick<
  Tenant,
  'name' | 'status' | 'is_demo' | 'demo_expires_at'
>;

function firstParam(
  params: Record<string, string | string[] | undefined>,
  keys: string[]
): string {
  for (const key of keys) {
    const val = params[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

async function HostedFormContent({
  params,
  searchParams,
}: {
  params: Promise<{ intakeKey: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [{ intakeKey: rawKey }, sp] = await Promise.all([params, searchParams]);

  const parsedKey = intakeKeySchema.safeParse(rawKey);
  if (!parsedKey.success) {
    notFound();
  }

  const intakeKey = parsedKey.data;
  const admin = createAdminClient();
  const { data: tenant } = await admin
    .from('tenants')
    .select('name, status, is_demo, demo_expires_at')
    .eq('intake_key', intakeKey)
    .maybeSingle<PublicTenantSummary>();

  if (!tenant) {
    notFound();
  }

  if (getTenantBlockReason(tenant) !== null) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-bold">{tenant.name}</CardTitle>
          <CardDescription>{dict.publicForm.unavailableTitle}</CardDescription>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          {dict.publicForm.unavailableBody}
        </CardContent>
      </Card>
    );
  }

  const defaultSource =
    firstParam(sp, ['source', 'utm_source']) || 'landing_page';
  const defaultCampaign = firstParam(sp, ['campaign', 'utm_campaign']);
  const defaultCourse = firstParam(sp, ['course', 'course_interest']);

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold tracking-tight">
          {tenant.name}
        </CardTitle>
        <CardDescription>{dict.publicForm.subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <PublicLeadForm
          intakeKey={intakeKey}
          tenantName={tenant.name}
          defaultSource={defaultSource}
          defaultCampaign={defaultCampaign}
          defaultCourse={defaultCourse}
        />
      </CardContent>
    </Card>
  );
}

export default function HostedLeadFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ intakeKey: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-xl bg-muted" />
        }
      >
        <HostedFormContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
