import { notFound } from 'next/navigation';

import getBarbershopBookingInfosAction from '@/app/actions/get-barbershop-booking-infos';
import getAvailableTimeSlotsForBookingAction from '@/app/actions/get-available-time-slots-for-booking';

export type BookingParams = Promise<{ slug: string }>;

export function fetchBookingInfos(params: BookingParams) {
  return params.then(({ slug }) => getBarbershopBookingInfosAction(slug));
}

export function fetchTimeSlots(params: BookingParams) {
  return params.then(({ slug }) =>
    getAvailableTimeSlotsForBookingAction({ slug }),
  );
}

export type BookingInfosPromise = ReturnType<typeof fetchBookingInfos>;
export type TimeSlotsPromise = ReturnType<typeof fetchTimeSlots>;

export async function resolveBookingInfos(promise: BookingInfosPromise) {
  const { data: bookingInfos } = await promise;

  if (!bookingInfos || !bookingInfos.status) return notFound();

  return bookingInfos;
}

export async function resolveTimeSlots(promise: TimeSlotsPromise) {
  const { data: timeSlots, ok } = await promise;

  if (!ok || !timeSlots) return notFound();

  return timeSlots;
}
