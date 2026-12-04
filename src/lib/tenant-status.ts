import type { Tenant } from '@/types/database';

export type TenantBlockReason = 'suspended' | 'expired' | 'demo_expired';

export function getTenantBlockReason(
  tenant: Pick<Tenant, 'status' | 'is_demo' | 'demo_expires_at'> | null
): TenantBlockReason | null {
  if (!tenant) {
    return 'suspended';
  }
  if (tenant.status === 'suspended') {
    return 'suspended';
  }
  if (tenant.status === 'expired') {
    return 'expired';
  }
  if (
    tenant.is_demo &&
    tenant.demo_expires_at &&
    new Date(tenant.demo_expires_at).getTime() <= Date.now()
  ) {
    return 'demo_expired';
  }
  return null;
}
