import { BookOpen, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function EmptyState({ title, description, actionLabel, onAction, search = false }: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  search?: boolean;
}) {
  const Icon = search ? Search : BookOpen;
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold/30 bg-gold/5">
        <Icon className="h-6 w-6 text-gold" strokeWidth={1.5} />
      </div>
      <h3 className="font-display text-2xl text-cream">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{description}</p>
      {actionLabel && onAction && <Button variant="outline" className="mt-6" onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}
