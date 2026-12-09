import { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import getEmployeesAction from '../actions/get-employees';
import getBarbershopAction from '../actions/get-barbershop';
import getServicesAction from '../actions/get-services';
import getExpedientsAction from '../actions/get-expedients';
import getBlockedTimesAction from '../actions/get-blocked-times';

import { PanelProvider } from '@/src/common/contexts/panel-context';
import { SidebarProvider } from '@/src/common/contexts/sidebar-context';

import Aside from './_components/Aside';
import PanelHeader from './_components/PanelHeader';
import LoadingScreen from '@/src/components/ui/loading-screen';

export const metadata: Metadata = {
  title: 'SalãoFlow',
  description:
    'Gerencie agendamentos, clientes e serviços de forma simples e eficiente.',
};

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex flex-col bg-background">
        <Aside />
        <PanelHeader />
        <div className="max-lg:px-4 pb-4 pt-[calc(var(--header)+2.25rem)] lg:pl-[calc(var(--sidebar)+1rem)] lg:pr-4">
          <main className="max-w-300 w-full mx-auto">
            <Suspense fallback={<LoadingScreen message="Carregando..." />}>
              <PanelData>{children}</PanelData>
            </Suspense>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

async function PanelData({ children }: { children: React.ReactNode }) {
  const [
    barbershopResponse,
    employeesResponse,
    servicesResponse,
    expedientsResponse,
    blockedTimesResponse,
  ] = await Promise.all([
    getBarbershopAction(),
    getEmployeesAction(),
    getServicesAction(),
    getExpedientsAction(),
    getBlockedTimesAction(),
  ]);

  const barbershop = barbershopResponse.data;

  if (!barbershop) redirect('/login');

  const employees = employeesResponse?.data ?? [];
  const services = servicesResponse?.data ?? [];
  const expedients = expedientsResponse?.data ?? [];
  const blockedTimes = blockedTimesResponse?.data ?? [];

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const apiUrl = process.env.API_URL || 'http://localhost:3333';

  if (!token) redirect('/login');

  return (
    <PanelProvider
      token={token}
      apiUrl={apiUrl}
      barbershopData={barbershop}
      employeesData={employees}
      servicesData={services}
      expedientsData={expedients}
      blockedTimesData={blockedTimes}
    >
      {children}
    </PanelProvider>
  );
}
