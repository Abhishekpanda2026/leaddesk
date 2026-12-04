'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ALL_PLANS,
  TENANT_STATUSES,
  type AdminClientFilters,
} from '@/lib/validators/admin';

export function ClientsFilters({ filters }: { filters: AdminClientFilters }) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(filters.q);

  function pushNext(patch: Partial<AdminClientFilters>) {
    const merged: AdminClientFilters = { ...filters, ...patch };
    const params = new URLSearchParams();
    if (merged.q) params.set('q', merged.q);
    if (merged.status) params.set('status', merged.status);
    if (merged.plan) params.set('plan', merged.plan);
    if (merged.includeDemos) params.set('demos', '1');
    const qs = params.toString();
    router.push(qs ? `/admin/clients?${qs}` : '/admin/clients');
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    pushNext({ q: searchValue.trim() });
  }

  const hasFilters = Boolean(
    filters.q || filters.status || filters.plan || filters.includeDemos
  );

  const selectClass =
    'h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/50';

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3.5 sm:p-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search business, owner email, or phone..."
              className="h-11 pl-9 text-base"
            />
          </div>
          <Button type="submit" variant="secondary" className="h-11 px-4">
            Search
          </Button>
        </form>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSearchValue('');
              router.push('/admin/clients');
            }}
            className="h-11 px-3 text-muted-foreground"
          >
            <X className="size-4" />
            <span>Clear</span>
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => pushNext({ status: e.target.value })}
          className={selectClass}
        >
          <option value="">All statuses</option>
          {TENANT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by plan"
          value={filters.plan}
          onChange={(e) => pushNext({ plan: e.target.value })}
          className={selectClass}
        >
          <option value="">All plans</option>
          {ALL_PLANS.map((p) => (
            <option key={p} value={p}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm select-none">
          <input
            type="checkbox"
            checked={filters.includeDemos}
            onChange={(e) => pushNext({ includeDemos: e.target.checked })}
            className="size-4 rounded border-input"
          />
          <span>Include demo accounts</span>
        </label>
      </div>
    </div>
  );
}
