import { Skeleton } from '@/src/components/ui/skeleton';

import { BookingInfosPromise, resolveBookingInfos } from '../_lib/booking-data';

import SchedulingSummary from './SchedulingSummary';
import Contacts from './Contacts';

export default async function BookingAside({
  bookingInfosPromise,
}: {
  bookingInfosPromise: BookingInfosPromise;
}) {
  const bookingInfos = await resolveBookingInfos(bookingInfosPromise);

  return (
    <>
      <SchedulingSummary professionals={bookingInfos.employees} />
      <Contacts
        whatsAppUrl={bookingInfos.whatsAppUrl}
        facebookUrl={bookingInfos.facebookUrl}
        instagramUrl={bookingInfos.instagramUrl}
        tiktokUrl={bookingInfos.tiktokUrl}
      />
    </>
  );
}

export function BookingAsideSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Carregando resumo do agendamento...</span>

      <div
        aria-hidden="true"
        className="bg-appointment-foreground rounded-lg p-4 border border-appointment-border"
      >
        <h3 className="text-xl">Resumo do agendamento</h3>

        <hr className="border-divider-appointment" />

        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-28" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-9 rounded-lg" />
            <Skeleton className="h-4 w-32" />
          </div>

          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-4 w-40" />

          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-36" />
        </div>

        <hr className="border-divider-appointment" />

        <div className="flex items-center justify-between">
          <p className="text-lg">Total:</p>
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
}
