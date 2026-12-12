import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type Tone = 'blue' | 'green' | 'orange' | 'neutral';

// 13/12/2026: bỏ ô icon màu to bên phải (kiểu mẫu dashboard sinh tự động). Màu chỉ còn ở vạch trái mảnh
// và icon nhỏ cạnh nhãn — số liệu là thứ nổi bật nhất, đọc được từ xa trên màn 1366×768.
const TONE: Record<Tone, string> = {
  blue: 'border-l-step-1 [&_[data-ic]]:text-step-1',
  green: 'border-l-step-2 [&_[data-ic]]:text-step-2',
  orange: 'border-l-step-3 [&_[data-ic]]:text-step-3',
  neutral: 'border-l-border [&_[data-ic]]:text-muted-foreground',
};

/** Thẻ số liệu: 1 con số chính + nhãn + dòng phụ. Số lớn, nhãn nhỏ — đọc lướt được. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'blue',
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  loading?: boolean;
}) {
  return (
    <Card className={cn('border-l-4 p-3.5 sm:p-4', TONE[tone])}>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground sm:text-sm">
          {Icon && <Icon data-ic className="size-3.5 shrink-0" aria-hidden />}
          <span className="truncate">{label}</span>
        </p>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-20" />
        ) : (
          <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</p>
        )}
        {hint && !loading && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );
}
