import { Suspense } from 'react';

import Clients from './_components/Clients';

import { ClientsProvider } from '@/src/common/contexts/clients-context';

import getClientsAction from '@/app/actions/get-clients';

import LoadingScreen from '@/src/components/ui/loading-screen';

export default function ClientsPage() {
  return (
    <Suspense fallback={<LoadingScreen message="Buscando clientes..." />}>
      <ClientsDataLoader>
        <Clients />
      </ClientsDataLoader>
    </Suspense>
  );
}

async function ClientsDataLoader({ children }: { children: React.ReactNode }) {
  const { data: clients, ok } = await getClientsAction();

  if (!ok) return <p>Não foi possível buscar os clientes.</p>;

  return (
    <ClientsProvider clientsData={clients || []}>{children}</ClientsProvider>
  );
}
