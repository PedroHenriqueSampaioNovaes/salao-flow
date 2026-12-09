'use client';

import { ReactNode, useTransition } from 'react';
import { User, Scissors, CalendarClock, BookUser } from 'lucide-react';

import { cn } from '@/src/lib/utils';

import {
  BookingFormProvider,
  useBookingForm,
} from '../_contexts/BookingFormContext';

interface IBookingFormContainerProps {
  steps: ReactNode;
  aside: ReactNode;
}

export default function BookingFormContainer({
  steps,
  aside,
}: IBookingFormContainerProps) {
  return (
    <BookingFormProvider>
      <div className="px-4">
        <StepperHeader />

        <div className="max-w-300 mx-auto mb-21 md:mb-9 transition-all duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] items-start gap-x-16 gap-y-6">
            <div>{steps}</div>
            <div>{aside}</div>
          </div>
        </div>
      </div>
    </BookingFormProvider>
  );
}

function StepperHeader() {
  const { currentStep, setStep } = useBookingForm();
  const [isPending, startTransition] = useTransition();

  const activeVisualStep = currentStep;

  const steps = [
    { number: 1, label: 'Profissional', icon: User },
    { number: 2, label: 'Serviços', icon: Scissors },
    { number: 3, label: 'Data e Hora', icon: CalendarClock },
    { number: 4, label: 'Seus dados', icon: BookUser },
  ];

  const handleStepClick = (step: number) => {
    startTransition(async () => {
      await setStep(step);
    });
  };

  const progressPercentage =
    ((activeVisualStep - 1) / (steps.length - 1)) * 100;

  return (
    <div className="relative flex justify-between items-start gap-2 py-6 mb-8 max-w-140 mx-auto">
      {/* Horizontal connecting line */}
      <div className="absolute h-0.5 top-11 sm:top-12.25 left-13.75 right-12 bg-appointment-border -translate-y-1/2" />
      <div
        className="absolute h-0.5 top-11 sm:top-12.25 left-13.75 right-12 bg-cta-accent -translate-y-1/2 transition-all duration-500 origin-left"
        style={{
          transform: `scaleX(${progressPercentage / 100})`,
        }}
      />

      {steps.map((step) => {
        const isActive = activeVisualStep === step.number;
        const isCompleted = activeVisualStep > step.number;
        const Icon = step.icon;

        return (
          <button
            key={step.number}
            type="button"
            disabled={isPending}
            onClick={() => handleStepClick(step.number)}
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer"
          >
            <div
              className={cn(
                'size-10 sm:size-12.5 rounded-full flex items-center justify-center bg-appointment-foreground border-2 border-appointment-border text-appointment-text-muted transition-all duration-300',
                isActive && 'bg-cta-accent text-black border-cta-accent-border',
                isCompleted &&
                  'text-cta-accent border-cta-accent bg-cta-accent-border',
              )}
            >
              <Icon className="sm:size-7" />
            </div>

            <span
              className={cn(
                'text-sm sm:text-base transition-colors duration-300 text-center text-appointment-text-muted',
                isActive && 'text-cta-accent',
                isCompleted && 'text-white',
              )}
            >
              {step.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
