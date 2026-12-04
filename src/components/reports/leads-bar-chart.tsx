import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dict } from '@/lib/i18n';
import type { DayCount } from '@/lib/reports-calc';

export function LeadsBarChart({ days }: { days: DayCount[] }) {
  const maxCount = Math.max(1, ...days.map((d) => d.count));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {dict.reports.dailyChartTitle}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {days.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {dict.reports.noDataInPeriod}
          </p>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div
              className="flex h-48 items-end gap-2 pt-6"
              style={{ minWidth: days.length > 14 ? `${days.length * 36}px` : undefined }}
            >
              {days.map((day) => {
                const heightPct =
                  day.count > 0 ? Math.max(8, Math.round((day.count / maxCount) * 100)) : 2;
                return (
                  <div
                    key={day.date}
                    className="flex h-full min-w-[28px] flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${day.label}: ${day.count} leads`}
                  >
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className={`w-full max-w-[32px] rounded-t-md transition-all ${
                          day.count > 0 ? 'bg-primary' : 'bg-muted'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] whitespace-nowrap text-muted-foreground">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
