'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { updateBusinessSettingsSchema } from '@/lib/validators/settings';

export interface BusinessSettingsActionState {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: {
    name?: string;
    owner_whatsapp?: string;
  };
}

export async function updateBusinessSettingsAction(
  _prevState: BusinessSettingsActionState,
  formData: FormData
): Promise<BusinessSettingsActionState> {
  const current = await getCurrentUserWithTenant();

  if (
    !current ||
    !current.tenant ||
    current.profile.role !== 'owner' ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return { error: dict.settings.ownerOnlyNotice };
  }

  const parsed = updateBusinessSettingsSchema.safeParse({
    name: formData.get('name'),
    owner_whatsapp: formData.get('owner_whatsapp'),
  });

  if (!parsed.success) {
    const fieldErrors: BusinessSettingsActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'name' && !fieldErrors.name) {
        fieldErrors.name = issue.message;
      }
      if (key === 'owner_whatsapp' && !fieldErrors.owner_whatsapp) {
        fieldErrors.owner_whatsapp = issue.message;
      }
    }
    return { fieldErrors };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('tenants')
    .update({
      name: parsed.data.name,
      owner_whatsapp: parsed.data.owner_whatsapp,
    })
    .eq('id', current.tenant.id);

  if (error) {
    return { error: 'Could not save business settings. Please try again.' };
  }

  revalidatePath('/app', 'layout');
  revalidatePath('/app/settings');

  return {
    success: true,
    message: dict.settings.settingsSaved,
  };
}
