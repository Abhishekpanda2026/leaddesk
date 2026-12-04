import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

config({ path: '.env.local' });
config();

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  SUPER_ADMIN_EMAIL: z.string().email('SUPER_ADMIN_EMAIL must be a valid email'),
  SUPER_ADMIN_PASSWORD: z
    .string()
    .min(8, 'SUPER_ADMIN_PASSWORD must be at least 8 characters'),
  SUPER_ADMIN_NAME: z.string().trim().min(1).default('Super Admin'),
});

async function main() {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment variables:');
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  const {
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    SUPER_ADMIN_EMAIL,
    SUPER_ADMIN_PASSWORD,
    SUPER_ADMIN_NAME,
  } = parsed.data;

  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Check if auth user already exists by listing users and matching email
  let userId: string | null = null;
  let page = 1;
  const perPage = 200;

  while (!userId) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Failed to list users: ${error.message}`);
    }

    const match = data.users.find(
      (u) => u.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
    );
    if (match) {
      userId = match.id;
      break;
    }

    if (data.users.length < perPage) {
      break;
    }
    page += 1;
  }

  if (userId) {
    const { error: updateAuthError } = await supabase.auth.admin.updateUserById(userId, {
      password: SUPER_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: SUPER_ADMIN_NAME },
    });
    if (updateAuthError) {
      throw new Error(`Failed to update existing super_admin auth user: ${updateAuthError.message}`);
    }
    console.log(`Updated existing auth user for ${SUPER_ADMIN_EMAIL} (${userId}).`);
  } else {
    const { data: created, error: createAuthError } = await supabase.auth.admin.createUser({
      email: SUPER_ADMIN_EMAIL,
      password: SUPER_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: SUPER_ADMIN_NAME },
    });
    if (createAuthError || !created.user) {
      throw new Error(`Failed to create super_admin auth user: ${createAuthError?.message}`);
    }
    userId = created.user.id;
    console.log(`Created auth user for ${SUPER_ADMIN_EMAIL} (${userId}).`);
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      tenant_id: null,
      role: 'super_admin',
      full_name: SUPER_ADMIN_NAME,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    throw new Error(`Failed to upsert super_admin profile: ${profileError.message}`);
  }

  console.log(`Super admin profile ready for ${SUPER_ADMIN_EMAIL}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
