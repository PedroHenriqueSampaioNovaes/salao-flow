import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import getBarbershopBookingInfosAction from '@/app/actions/get-barbershop-booking-infos';

import {
  BookingParams,
  fetchBookingInfos,
  fetchTimeSlots,
} from './_lib/booking-data';

import BarbershopHeader, {
  BarbershopHeaderSkeleton,
} from './_components/BarbershopHeader';
import BookingFormContainer from './_components/BookingFormContainer';
import BookingSteps, { BookingStepsSkeleton } from './_components/BookingSteps';
import BookingAside, { BookingAsideSkeleton } from './_components/BookingAside';

export async function generateMetadata({ params }: { params: BookingParams }) {
  const { slug } = await params;

  const { data: bookingInfos } = await getBarbershopBookingInfosAction(slug);

  if (!bookingInfos || !bookingInfos.status) {
    return notFound();
  }

  return {
    title: `${bookingInfos.name} - ${bookingInfos.address} | Faça Agendamentos Online`,
    description: `Confira a barbearia ${bookingInfos.name} em ${bookingInfos.address} - Escolha profissional, serviço e os horários disponíveis em qualquer momento!`,
  };
}

export default function BookingPage({ params }: { params: BookingParams }) {
  const bookingInfosPromise = fetchBookingInfos(params);
  const timeSlotsPromise = fetchTimeSlots(params);

  return (
    <main className="min-h-screen bg-appointment-background">
      <Suspense fallback={<BarbershopHeaderSkeleton />}>
        <BarbershopHeader bookingInfosPromise={bookingInfosPromise} />
      </Suspense>

      <BookingFormContainer
        steps={
          <Suspense fallback={<BookingStepsSkeleton />}>
            <BookingSteps
              bookingInfosPromise={bookingInfosPromise}
              timeSlotsPromise={timeSlotsPromise}
            />
          </Suspense>
        }
        aside={
          <Suspense fallback={<BookingAsideSkeleton />}>
            <BookingAside bookingInfosPromise={bookingInfosPromise} />
          </Suspense>
        }
      />
    </main>
  );
}
