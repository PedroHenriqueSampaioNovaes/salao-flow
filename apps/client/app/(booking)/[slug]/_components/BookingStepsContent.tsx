'use client';

import {
  IBarbershopBookingInfos,
  IGetAvailableTimeSlotsForBooking,
} from '@/src/common/interfaces/barbershop-booking';

import { useBookingForm } from '../_contexts/BookingFormContext';

import Professionals from './Professionals';
import Services from './Services';
import Booking from './Booking';
import ClientData from './ClientData';
import StepperFooter from './StepperFooter';

interface IBookingStepsContentProps {
  barbershopBookingInfos: IBarbershopBookingInfos;
  timeSlotsByProfessionalAndDate: IGetAvailableTimeSlotsForBooking;
}

export default function BookingStepsContent({
  barbershopBookingInfos,
  timeSlotsByProfessionalAndDate,
}: IBookingStepsContentProps) {
  const { currentStep } = useBookingForm();

  return (
    <>
      {currentStep === 1 && (
        <Professionals
          professionals={barbershopBookingInfos.employees}
          barbershopBookingInfos={barbershopBookingInfos}
          employeesShiftData={timeSlotsByProfessionalAndDate.employees}
        />
      )}
      {currentStep === 2 && (
        <Services professionals={barbershopBookingInfos.employees} />
      )}
      {currentStep === 3 && (
        <Booking
          barbershopBookingInfos={barbershopBookingInfos}
          timeSlotsByProfessionalAndDate={timeSlotsByProfessionalAndDate}
        />
      )}
      {currentStep === 4 && <ClientData />}
      <StepperFooter />
    </>
  );
}
