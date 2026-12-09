'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, CalendarCheck, Check } from 'lucide-react';

import { cn } from '@/src/lib/utils';

import createAppointmentAction from '@/app/actions/create-appointment';
import { showErrorToast } from '@/src/common/lib/toast';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';

import { useBookingForm } from '../_contexts/BookingFormContext';

export default function StepperFooter() {
  const {
    currentStep,
    totalSteps,
    form,
    setStep,
    goToNextStep,
    goToPrevStep,
    validateStep,
  } = useBookingForm();
  const params = useParams() as { slug: string };

  const slug = decodeURIComponent(params.slug);

  const employeeId = form.watch('employeeId');
  const serviceIds = form.watch('serviceIds') || [];
  const date = form.watch('date');
  const selectedTime = form.watch('time');
  const name = form.watch('name');
  const phone = form.watch('phone');
  const email = form.watch('email');

  const [openDialog, setOpenDialog] = useState(false);

  const handleSubmit = async () => {
    const isValid = await validateStep(currentStep);
    if (!isValid) return;

    const { error, ok } = await createAppointmentAction({
      name,
      phone,
      email,
      barbershopSlug: slug,
      employeeId,
      serviceIds,
      date,
      time: selectedTime,
    });

    if (!ok) {
      showErrorToast(error, { theme: 'dark', position: 'top-center' });
      return;
    }

    form.reset();

    setOpenDialog(true);
  };

  return (
    <div className="max-md:fixed left-0 bottom-0 z-50 w-full max-md:px-4 max-md:py-2 py-6 max-md:bg-appointment-foreground flex justify-between md:justify-end gap-4 md:gap-6">
      <Dialog open={openDialog} onOpenChange={(open) => setOpenDialog(open)}>
        <DialogContent
          showCloseButton={false}
          className="dialog-warning-content bg-appointment-card-background border border-appointment-border"
        >
          <DialogHeader className="dialog-warning-header">
            <div className="dialog-check-success-wrapper">
              <Check className="dialog-check-success" />
            </div>

            <DialogTitle className="dialog-warning-title">
              Agendamento confirmado
            </DialogTitle>

            <DialogDescription className="dialog-warning-description text-appointment-text-muted">
              Enviamos para o seu e-mail os dados do seu agendamento.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setOpenDialog(false);
                setStep(1);
              }}
              className="w-full mt-6 h-12 md:h-10 px-6 rounded-lg bg-cta-accent hover:bg-[#BFA000] text-black text-sm font-bold transition-all duration-200 cursor-pointer"
            >
              Concluir
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {currentStep > 1 && (
        <button
          type="button"
          onClick={goToPrevStep}
          className="flex items-center gap-1.5 px-3 md:px-4 h-12 md:h-9 rounded-lg border border-appointment-border hover:bg-[#262626] text-sm font-bold transition-all duration-200 cursor-pointer"
          aria-label="Voltar"
        >
          <ChevronLeft className="size-5" />
          <span className="max-md:hidden">Voltar</span>
        </button>
      )}

      {currentStep < totalSteps ? (
        <button
          type="button"
          onClick={goToNextStep}
          className="max-md:flex-1 flex items-center max-md:justify-center gap-1.5 h-12 md:h-9 px-6 rounded-lg bg-cta-accent hover:bg-[#BFA000] text-black text-sm font-bold transition-all duration-200 cursor-pointer"
        >
          Avançar
          <ChevronRight className="size-5" />
        </button>
      ) : (
        <button
          type="button"
          className={cn(
            'max-md:flex-1 flex items-center max-md:justify-center gap-1.5 h-12 md:h-9 px-6 rounded-lg bg-cta-accent hover:bg-[#BFA000] text-black text-sm font-bold transition-all duration-200 cursor-pointer',
          )}
          onClick={handleSubmit}
        >
          <CalendarCheck className="size-5" />
          Submeter Agendamento
        </button>
      )}
    </div>
  );
}
