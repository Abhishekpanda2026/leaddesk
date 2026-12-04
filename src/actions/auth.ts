'use server';

import { redirect } from 'next/navigation';
import { recordDemoLogin } from '@/lib/demo/tracking';
import { dict } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validators/auth';
import type { UserRole } from '@/types/database';

export interface LoginActionState {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    const fieldErrors: LoginActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'email' && !fieldErrors.email) {
        fieldErrors.email = issue.message;
      }
      if (key === 'password' && !fieldErrors.password) {
        fieldErrors.password = issue.message;
      }
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: dict.auth.invalidCredentials };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, tenant_id')
    .eq('id', data.user.id)
    .maybeSingle<{ role: UserRole; tenant_id: string | null }>();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return { error: dict.auth.profileMissing };
  }

  if (profile.role === 'super_admin') {
    redirect('/admin');
  }

  if (profile.tenant_id) {
    const { data: tenant } = await supabase
      .from('tenants')
      .select('is_demo')
      .eq('id', profile.tenant_id)
      .maybeSingle<{ is_demo: boolean }>();

    if (tenant?.is_demo) {
      await recordDemoLogin(data.user.id);
    }
  }

  redirect('/app');
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
