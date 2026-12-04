'use server';

import { redirect } from 'next/navigation';
import { resolveAppUrl } from '@/lib/app-url';
import { recordDemoLogin } from '@/lib/demo/tracking';
import { sendEmail } from '@/lib/email';
import { selfPasswordResetLinkTemplate } from '@/lib/email/templates';
import { dict } from '@/lib/i18n';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordWithTokenSchema,
} from '@/lib/validators/auth';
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

export interface ChangePasswordActionState {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: {
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  };
}

export async function changePasswordAction(
  _prevState: ChangePasswordActionState,
  formData: FormData
): Promise<ChangePasswordActionState> {
  const parsed = changePasswordSchema.safeParse({
    current_password: formData.get('current_password') ?? '',
    new_password: formData.get('new_password') ?? '',
    confirm_password: formData.get('confirm_password') ?? '',
  });

  if (!parsed.success) {
    const fieldErrors: ChangePasswordActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<
        ChangePasswordActionState['fieldErrors']
      >;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { error: 'Please sign in again to change your password.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .maybeSingle<{ tenant_id: string | null }>();

  if (profile?.tenant_id) {
    const { data: tenant } = await supabase
      .from('tenants')
      .select('is_demo')
      .eq('id', profile.tenant_id)
      .maybeSingle<{ is_demo: boolean }>();

    if (tenant?.is_demo) {
      return {
        error:
          'Password changes are available once your account is converted to a real or Pro plan.',
      };
    }
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.current_password,
  });

  if (verifyError) {
    return {
      fieldErrors: { current_password: 'Current password is incorrect.' },
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (updateError) {
    return {
      error: updateError.message || 'Could not update your password.',
    };
  }

  return {
    success: true,
    message: 'Password updated successfully.',
  };
}

export interface ForgotPasswordActionState {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function requestPasswordResetAction(
  _prevState: ForgotPasswordActionState,
  formData: FormData
): Promise<ForgotPasswordActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get('email') ?? '',
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
    };
  }

  const admin = createAdminClient();
  const { data } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: parsed.data.email,
  });

  const hashedToken = data?.properties?.hashed_token;
  if (hashedToken) {
    const appUrl = await resolveAppUrl();
    const resetUrl = `${appUrl}/reset-password?token_hash=${encodeURIComponent(
      hashedToken
    )}&type=recovery`;
    const tpl = selfPasswordResetLinkTemplate({
      email: parsed.data.email,
      resetUrl,
    });
    await sendEmail({
      to: parsed.data.email,
      ...tpl,
      tenantId: null,
    });
  }

  return {
    success: true,
    message:
      'If an account exists for that email, we sent a password reset link. Please check your inbox.',
  };
}

export interface ResetPasswordActionState {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: {
    new_password?: string;
    confirm_password?: string;
  };
}

export async function completePasswordResetAction(
  _prevState: ResetPasswordActionState,
  formData: FormData
): Promise<ResetPasswordActionState> {
  const parsed = resetPasswordWithTokenSchema.safeParse({
    token_hash: formData.get('token_hash') ?? '',
    new_password: formData.get('new_password') ?? '',
    confirm_password: formData.get('confirm_password') ?? '',
  });

  if (!parsed.success) {
    const fieldErrors: ResetPasswordActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'new_password' && !fieldErrors.new_password) {
        fieldErrors.new_password = issue.message;
      }
      if (key === 'confirm_password' && !fieldErrors.confirm_password) {
        fieldErrors.confirm_password = issue.message;
      }
      if (key === 'token_hash') {
        return { error: issue.message };
      }
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    token_hash: parsed.data.token_hash,
    type: 'recovery',
  });

  if (verifyError) {
    return {
      error:
        'This password reset link is invalid or has expired. Please request a new one.',
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (updateError) {
    return {
      error: updateError.message || 'Could not reset your password.',
    };
  }

  await supabase.auth.signOut();

  return {
    success: true,
    message: 'Your password has been reset. You can now sign in.',
  };
}
