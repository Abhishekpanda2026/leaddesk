import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

config({ path: '.env.local' });
config();

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

async function main() {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Missing Supabase env vars for RLS test.');
    process.exit(1);
  }

  const {
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY,
  } = parsed.data;

  const admin = createClient(
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const tag = randomBytes(4).toString('hex');
  const password = `RlsTest#${tag}9!`;
  const emailA = `rls-a-${tag}@example.com`;
  const emailB = `rls-b-${tag}@example.com`;

  let tenantAId: string | null = null;
  let tenantBId: string | null = null;
  let userAId: string | null = null;
  let userBId: string | null = null;

  try {
    // 1. Provision Tenant A and Tenant B
    const { data: tenantA, error: errTA } = await admin
      .from('tenants')
      .insert({
        name: `RLS Tenant A ${tag}`,
        slug: `rls-a-${tag}`,
        owner_whatsapp: '+919000000001',
      })
      .select('id')
      .single<{ id: string }>();
    if (errTA || !tenantA) throw new Error(`Create Tenant A failed: ${errTA?.message}`);
    tenantAId = tenantA.id;

    const { data: tenantB, error: errTB } = await admin
      .from('tenants')
      .insert({
        name: `RLS Tenant B ${tag}`,
        slug: `rls-b-${tag}`,
        owner_whatsapp: '+919000000002',
      })
      .select('id')
      .single<{ id: string }>();
    if (errTB || !tenantB) throw new Error(`Create Tenant B failed: ${errTB?.message}`);
    tenantBId = tenantB.id;

    // 2. Provision Owner A and Owner B
    const { data: authA, error: errUA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    if (errUA || !authA.user) throw new Error(`Create Owner A failed: ${errUA?.message}`);
    userAId = authA.user.id;

    const { data: authB, error: errUB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });
    if (errUB || !authB.user) throw new Error(`Create Owner B failed: ${errUB?.message}`);
    userBId = authB.user.id;

    const { error: profErr } = await admin.from('profiles').insert([
      { id: userAId, tenant_id: tenantAId, role: 'owner', full_name: 'Owner A' },
      { id: userBId, tenant_id: tenantBId, role: 'owner', full_name: 'Owner B' },
    ]);
    if (profErr) throw new Error(`Insert profiles failed: ${profErr.message}`);

    // 3. Seed one lead in Tenant A and one lead in Tenant B
    const { data: leadA, error: errLA } = await admin
      .from('leads')
      .insert({
        tenant_id: tenantAId,
        name: 'Lead A',
        phone: '+919111111111',
      })
      .select('id')
      .single<{ id: string }>();
    if (errLA || !leadA) throw new Error(`Insert Lead A failed: ${errLA?.message}`);

    const { data: leadB, error: errLB } = await admin
      .from('leads')
      .insert({
        tenant_id: tenantBId,
        name: 'Lead B',
        phone: '+919222222222',
      })
      .select('id, notes')
      .single<{ id: string; notes: string | null }>();
    if (errLB || !leadB) throw new Error(`Insert Lead B failed: ${errLB?.message}`);

    // 4. Verify anonymous client cannot read any leads or tenants
    const anonClient = createClient(
      NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const anonLeads = await anonClient.from('leads').select('id');
    assert.equal(
      (anonLeads.data ?? []).length,
      0,
      'Unauthenticated anon client must not read leads'
    );

    // 5. Sign in as Owner A using the public anon key
    const clientA = createClient(
      NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { error: signInErr } = await clientA.auth.signInWithPassword({
      email: emailA,
      password,
    });
    if (signInErr) throw new Error(`Owner A sign-in failed: ${signInErr.message}`);

    // Owner A CAN read Tenant A and Lead A
    const { data: ownLeads } = await clientA.from('leads').select('id, tenant_id');
    assert.equal((ownLeads ?? []).length, 1, 'Owner A should see exactly 1 lead');
    assert.equal(ownLeads?.[0]?.id, leadA.id, 'Owner A should see Lead A');

    // Owner A CANNOT read Tenant B
    const { data: crossTenant } = await clientA
      .from('tenants')
      .select('id')
      .eq('id', tenantBId);
    assert.equal(
      (crossTenant ?? []).length,
      0,
      'Owner A must not read Tenant B'
    );

    // Owner A CANNOT read Lead B by ID
    const { data: crossLead } = await clientA
      .from('leads')
      .select('id')
      .eq('id', leadB.id);
    assert.equal(
      (crossLead ?? []).length,
      0,
      'Owner A must not read Tenant B lead by ID'
    );

    // Owner A CANNOT insert a lead into Tenant B
    const { error: crossInsertErr } = await clientA.from('leads').insert({
      tenant_id: tenantBId,
      name: 'Cross Tenant Attack',
      phone: '+919333333333',
    });
    assert.ok(
      crossInsertErr,
      'Owner A inserting a lead with tenantBId must be blocked by RLS'
    );

    // Owner A CANNOT update Lead B
    await clientA
      .from('leads')
      .update({ notes: 'tampered-by-A' })
      .eq('id', leadB.id);
    const { data: verifyLeadB } = await admin
      .from('leads')
      .select('notes')
      .eq('id', leadB.id)
      .single<{ notes: string | null }>();
    assert.equal(
      verifyLeadB?.notes ?? null,
      null,
      'Owner A must not modify Lead B'
    );

    // Owner A CANNOT read demo_requests
    const { data: demoReqs } = await clientA.from('demo_requests').select('id');
    assert.equal(
      (demoReqs ?? []).length,
      0,
      'Owner A must not read demo_requests'
    );

    console.log(
      'PASS: Tenant isolation verified (Owner A read Lead A, blocked from Tenant B leads/tenants/writes/demo_requests).'
    );
  } finally {
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
    if (tenantAId) await admin.from('tenants').delete().eq('id', tenantAId);
    if (tenantBId) await admin.from('tenants').delete().eq('id', tenantBId);
  }
}

main().catch((err) => {
  console.error('FAIL:', err instanceof Error ? err.message : err);
  process.exit(1);
});
