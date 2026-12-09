import { User } from 'lucide-react';

import { Skeleton } from '@/src/components/ui/skeleton';

import {
  BookingInfosPromise,
  TimeSlotsPromise,
  resolveBookingInfos,
  resolveTimeSlots,
} from '../_lib/booking-data';

import BookingStepsContent from './BookingStepsContent';

export default async function BookingSteps({
  bookingInfosPromise,
  timeSlotsPromise,
}: {
  bookingInfosPromise: BookingInfosPromise;
  timeSlotsPromise: TimeSlotsPromise;
}) {
  const [bookingInfos, timeSlots] = await Promise.all([
    resolveBookingInfos(bookingInfosPromise),
    resolveTimeSlots(timeSlotsPromise),
  ]);

  return (
    <BookingStepsContent
      barbershopBookingInfos={bookingInfos}
      timeSlotsByProfessionalAndDate={timeSlots}
    />
  );
}

export function BookingStepsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Carregando profissionais...</span>

      <div aria-hidden="true">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <User className="size-5 text-white shrink-0" />
          Escolha seu Profissional
        </h2>

        <div className="flex flex-col gap-6">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="p-4 rounded-lg border border-appointment-border bg-appointment-card-background"
            >
              <div className="w-full flex max-sm:flex-col sm:justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="size-20 rounded-lg shrink-0" />
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>

                <Skeleton className="h-8 w-28 rounded-2xl" />
              </div>

              <Skeleton className="h-4 w-52 mt-4 mb-3" />

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {[0, 1, 2].map((service) => (
                  <Skeleton key={service} className="h-16 rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="max-md:fixed left-0 bottom-0 z-50 w-full max-md:px-4 max-md:py-2 py-6 max-md:bg-appointment-foreground flex md:justify-end">
          <Skeleton className="h-12 md:h-9 w-full md:w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
