import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { BusinessSettingsForm } from '@/components/settings/business-settings-form';
import { ChangePasswordForm } from '@/components/settings/change-password-form';
import { ConnectLeadSources } from '@/components/settings/connect-lead-sources';
import {
  StaffManager,
  type StaffMemberItem,
} from '@/components/settings/staff-manager';
import { TestAlertButton } from '@/components/settings/test-alert-button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { resolveAppUrl } from '@/lib/app-url';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { getActiveWhatsAppProviderMode } from '@/lib/whatsapp';
import type { Profile } from '@/types/database';

async function SettingsContent() {
  const current = await getCurrentUserWithTenant();
  if (!current || !current.tenant) {
    redirect('/login');
  }

  const { profile, tenant } = current;

  if (profile.role !== 'owner') {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{dict.settings.businessSectionTitle}</CardTitle>
              <Badge variant="secondary">{dict.settings.roleStaff}</Badge>
            </div>
            <CardDescription>{dict.settings.ownerOnlyNotice}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">
                {dict.settings.businessNameLabel}
              </p>
              <p className="font-medium">{tenant.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {dict.settings.ownerWhatsappLabel}
              </p>
              <p className="font-medium">
                {tenant.owner_whatsapp || 'Not set'}
              </p>
            </div>
          </CardContent>
        </Card>
        <ChangePasswordForm isDemo={tenant.is_demo} />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: staffProfiles } = await supabase
    .from('profiles')
    .select('id, full_name, phone, created_at')
    .eq('tenant_id', tenant.id)
    .eq('role', 'staff')
    .order('created_at', { ascending: true })
    .returns<
      Pick<Profile, 'id' | 'full_name' | 'phone' | 'created_at'>[]
    >();

  const admin = createAdminClient();
  const staffWithEmail: StaffMemberItem[] = await Promise.all(
    (staffProfiles ?? []).map(async (member) => {
      const { data } = await admin.auth.admin.getUserById(member.id);
      return {
        id: member.id,
        full_name: member.full_name || 'Staff member',
        email: data.user?.email ?? null,
        phone: member.phone,
        created_at: member.created_at,
      };
    })
  );

  const appUrl = await resolveAppUrl();
  const providerMode = getActiveWhatsAppProviderMode();

  return (
    <div className="space-y-6">
      <BusinessSettingsForm
        initialName={tenant.name}
        initialOwnerWhatsapp={tenant.owner_whatsapp ?? ''}
      />
      <TestAlertButton
        ownerWhatsapp={tenant.owner_whatsapp}
        providerMode={providerMode}
      />
      {tenant.is_demo ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{dict.demo.demoSettingsDisabledTitle}</CardTitle>
              <Badge variant="secondary">Demo</Badge>
            </div>
            <CardDescription>{dict.demo.demoSettingsDisabledBody}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Staff management and custom website/webhook lead source links are
            hidden in demo workspaces.
          </CardContent>
        </Card>
      ) : (
        <>
          <ConnectLeadSources
            intakeKey={tenant.intake_key}
            tenantName={tenant.name}
            appUrl={appUrl}
          />
          <StaffManager staff={staffWithEmail} />
        </>
      )}

      <ChangePasswordForm isDemo={tenant.is_demo} />
    </div>
  );
}

export default function AppSettingsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.settings.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dict.settings.subtitle}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </div>
  );
}
