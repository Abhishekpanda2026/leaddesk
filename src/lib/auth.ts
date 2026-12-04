import 'server-only';

import { cache } from 'react';
import { cookies } from 'next/headers';
import {
  IMPERSONATION_COOKIE_NAME,
  verifyImpersonationCookie,
} from '@/lib/impersonation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Profile, Tenant } from '@/types/database';

export interface ImpersonationSession {
  superAdminId: string;
  tenantId: string;
  tenantName: string;
}

export interface CurrentUserWithTenant {
  user: {
    id: string;
    email: string | null;
  };
  profile: Profile;
  realProfile: Profile;
  tenant: Tenant | null;
  impersonation: ImpersonationSession | null;
}

export const getCurrentUserWithTenant = cache(
  async (): Promise<CurrentUserWithTenant | null> => {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const { data: realProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle<Profile>();

    if (profileError || !realProfile) {
      return null;
    }

    if (realProfile.role === 'super_admin') {
      const cookieStore = await cookies();
      const rawImpersonate = cookieStore.get(IMPERSONATION_COOKIE_NAME)?.value;
      const claims = verifyImpersonationCookie(rawImpersonate, realProfile.id);

      if (claims) {
        const admin = createAdminClient();
        const [{ data: targetTenant }, { data: targetOwner }] = await Promise.all(
          [
            admin
              .from('tenants')
              .select('*')
              .eq('id', claims.tenantId)
              .maybeSingle<Tenant>(),
            admin
              .from('profiles')
              .select('*')
              .eq('id', claims.ownerId)
              .eq('tenant_id', claims.tenantId)
              .maybeSingle<Profile>(),
          ]
        );

        if (targetTenant && targetOwner) {
          return {
            user: {
              id: user.id,
              email: user.email ?? null,
            },
            profile: targetOwner,
            realProfile,
            tenant: targetTenant,
            impersonation: {
              superAdminId: realProfile.id,
              tenantId: targetTenant.id,
              tenantName: targetTenant.name,
            },
          };
        }
      }

      return {
        user: {
          id: user.id,
          email: user.email ?? null,
        },
        profile: realProfile,
        realProfile,
        tenant: null,
        impersonation: null,
      };
    }

    let tenant: Tenant | null = null;
    if (realProfile.tenant_id) {
      const { data: tenantRow } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', realProfile.tenant_id)
        .maybeSingle<Tenant>();

      tenant = tenantRow ?? null;
    }

    return {
      user: {
        id: user.id,
        email: user.email ?? null,
      },
      profile: realProfile,
      realProfile,
      tenant,
      impersonation: null,
    };
  }
);

export async function requireSuperAdmin() {
  const current = await getCurrentUserWithTenant();
  if (!current || current.realProfile.role !== 'super_admin') {
    return null;
  }
  return {
    user: current.user,
    profile: current.realProfile,
  };
}
