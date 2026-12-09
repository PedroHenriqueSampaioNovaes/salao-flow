import Image from 'next/image';
import { MapPin, Phone } from 'lucide-react';

import { Skeleton } from '@/src/components/ui/skeleton';

import { BookingInfosPromise, resolveBookingInfos } from '../_lib/booking-data';

function HeaderFrame({ children }: { children: React.ReactNode }) {
  return (
    <header className="w-full bg-appointment-foreground border-b border-appointment-border p-4">
      <div className="max-w-6xl mx-auto flex items-center gap-5">
        {children}
      </div>
    </header>
  );
}

export default async function BarbershopHeader({
  bookingInfosPromise,
}: {
  bookingInfosPromise: BookingInfosPromise;
}) {
  const bookingInfos = await resolveBookingInfos(bookingInfosPromise);

  return (
    <HeaderFrame>
      <div className="size-20 rounded-2xl border border-appointment-border overflow-hidden shrink-0">
        <Image
          src={bookingInfos.image}
          alt={bookingInfos.businessName}
          width={96}
          height={96}
          unoptimized
          loading="eager"
          className="object-cover rounded-lg"
        />
      </div>

      <div className="flex flex-col justify-center">
        <h1 className="text-lg sm:text-2xl font-bold text-appointment-text mb-2">
          {bookingInfos.businessName}
        </h1>

        <div className="flex max-sm:flex-col sm:items-center gap-y-1 gap-x-6">
          <div className="flex items-center gap-2 text-appointment-text-muted text-sm sm:text-base">
            <MapPin className="size-3.5 text-cta-accent shrink-0" />
            <span>{bookingInfos.address}</span>
          </div>

          <div className="flex items-center gap-2 text-appointment-text-muted text-sm sm:text-base">
            <Phone className="size-3.5 text-cta-accent shrink-0" />
            <span>{bookingInfos.phone}</span>
          </div>
        </div>
      </div>
    </HeaderFrame>
  );
}

export function BarbershopHeaderSkeleton() {
  return (
    <HeaderFrame>
      <span role="status" className="sr-only">
        Carregando dados da barbearia...
      </span>

      <Skeleton
        aria-hidden="true"
        className="size-20 rounded-2xl shrink-0"
      />

      <div aria-hidden="true" className="flex flex-col justify-center">
        <Skeleton className="h-6 sm:h-8 w-48 sm:w-72 mb-2" />

        <div className="flex max-sm:flex-col sm:items-center gap-y-2 gap-x-6">
          <Skeleton className="h-4 sm:h-5 w-44 sm:w-56" />
          <Skeleton className="h-4 sm:h-5 w-32 sm:w-36" />
        </div>
      </div>
    </HeaderFrame>
  );
}
