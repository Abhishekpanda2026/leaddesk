'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { dict } from '@/lib/i18n';
import { DATE_PRESETS, LEAD_SOURCES, LEAD_STATUSES } from '@/lib/leads-meta';
import type { TeamMember } from '@/lib/leads-query';
import {
  buildLeadsQueryString,
  type LeadFilters as LeadFilterValues,
} from '@/lib/validators/lead';

interface LeadFiltersProps {
  filters: LeadFilterValues;
  teamMembers: TeamMember[];
}

export function LeadFilters({ filters, teamMembers }: LeadFiltersProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(filters.q);

  const activeFilterCount = [
    filters.status,
    filters.source,
    filters.date !== 'all' ? filters.date : '',
    filters.assigned,
    filters.q,
  ].filter(Boolean).length;

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(
    Boolean(
      filters.status ||
        filters.source ||
        filters.date !== 'all' ||
        filters.assigned
    )
  );

  function pushFilters(patch: Partial<LeadFilterValues>) {
    const qs = buildLeadsQueryString({ ...patch, page: 1 }, filters);
    router.push(qs ? `/app/leads?${qs}` : '/app/leads');
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushFilters({ q: searchValue.trim() });
  }

  function clearAll() {
    setSearchValue('');
    router.push('/app/leads');
  }

  const selectClass =
    'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/50';

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3.5 sm:p-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={dict.leads.searchPlaceholder}
              className="h-11 pl-9 text-base"
              aria-label="Search leads"
            />
          </div>
          <Button type="submit" variant="secondary" className="h-11 px-4">
            Search
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="h-11 flex-1 sm:hidden"
          >
            <SlidersHorizontal className="size-4" />
            <span>{dict.leads.filters}</span>
            {activeFilterCount > 0 ? (
              <Badge variant="secondary">{activeFilterCount}</Badge>
            ) : null}
          </Button>

          {activeFilterCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={clearAll}
              className="h-11 px-3 text-muted-foreground"
            >
              <X className="size-4" />
              <span>{dict.leads.clearFilters}</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className={`${
          mobileFiltersOpen ? 'grid' : 'hidden'
        } gap-2.5 sm:grid sm:grid-cols-2 lg:grid-cols-4`}
      >
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => pushFilters({ status: e.target.value })}
          className={selectClass}
        >
          <option value="">{dict.leads.allStatuses}</option>
          {LEAD_STATUSES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by source"
          value={filters.source}
          onChange={(e) => pushFilters({ source: e.target.value })}
          className={selectClass}
        >
          <option value="">{dict.leads.allSources}</option>
          {LEAD_SOURCES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by date range"
          value={filters.date}
          onChange={(e) => {
            const nextDate = e.target.value as LeadFilterValues['date'];
            pushFilters({
              date: nextDate,
              from: nextDate === 'custom' ? filters.from : '',
              to: nextDate === 'custom' ? filters.to : '',
            });
          }}
          className={selectClass}
        >
          {DATE_PRESETS.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by assigned staff"
          value={filters.assigned}
          onChange={(e) => pushFilters({ assigned: e.target.value })}
          className={selectClass}
        >
          <option value="">{dict.leads.allStaff}</option>
          <option value="unassigned">{dict.leads.unassigned}</option>
          {teamMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name}
            </option>
          ))}
        </select>
      </div>

      {filters.date === 'custom' ? (
        <div className="grid grid-cols-2 gap-2.5 pt-1 sm:max-w-md">
          <div>
            <label
              htmlFor="filter-from"
              className="mb-1 block text-xs text-muted-foreground"
            >
              From
            </label>
            <Input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(e) => pushFilters({ from: e.target.value })}
              className="h-11"
            />
          </div>
          <div>
            <label
              htmlFor="filter-to"
              className="mb-1 block text-xs text-muted-foreground"
            >
              To
            </label>
            <Input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(e) => pushFilters({ to: e.target.value })}
              className="h-11"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
