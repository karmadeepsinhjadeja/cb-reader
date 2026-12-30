import { cn } from '@/lib/utils';

export function Progress({ value, className }: { value: number; className?: string }) {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-white/10', className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={safeValue}>
      <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${safeValue}%` }} />
    </div>
  );
}
