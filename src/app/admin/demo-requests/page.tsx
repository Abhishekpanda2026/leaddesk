import { Suspense } from 'react';
import { connection } from 'next/server';
import { DemoRequestsTable } from '@/components/admin/demo-requests-table';
import { getAdminDemoRequests } from '@/lib/admin-query';
import { dict } from '@/lib/i18n';

async function AdminDemoRequestsContent() {
  await connection();
  const rows = await getAdminDemoRequests();
  return <DemoRequestsTable rows={rows} />;
}

export default function AdminDemoRequestsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.admin.demoRequestsTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dict.admin.demoRequestsSubtitle}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-64 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <AdminDemoRequestsContent />
      </Suspense>
    </div>
  );
}
