import { Skeleton } from '@/src/components/ui/skeleton';

export default function SubscriptionSkeleton() {
  return (
    <div role="status" className="max-w-140 mx-auto">
      <span className="sr-only">Buscando assinatura...</span>

      <div aria-hidden="true">
        <Skeleton className="h-16 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-2xl mt-6" />
      </div>
    </div>
  );
}
