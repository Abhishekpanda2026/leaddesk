import { Card, CardContent } from '@/components/ui/card';
import { dict } from '@/lib/i18n';
import type { LeadsSummary } from '@/lib/leads-query';

export function SummaryCards({ summary }: { summary: LeadsSummary }) {
  const cards = [
    {
      label: dict.leads.newToday,
      value: summary.newToday,
      tone: 'text-foreground',
      box: '',
    },
    {
      label: dict.leads.notCalledYet,
      value: summary.notCalled,
      tone:
        summary.notCalled > 0
          ? 'text-red-600 dark:text-red-400'
          : 'text-foreground',
      box:
        summary.notCalled > 0
          ? 'border-red-500/30 bg-red-500/5'
          : '',
    },
    {
      label: dict.leads.demoBooked,
      value: summary.demoBooked,
      tone: 'text-purple-700 dark:text-purple-300',
      box: '',
    },
    {
      label: dict.leads.admittedThisMonth,
      value: summary.admittedThisMonth,
      tone: 'text-emerald-700 dark:text-emerald-300',
      box: '',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className={card.box}>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-bold tracking-tight ${card.tone}`}>
              {card.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
