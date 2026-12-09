import { Suspense } from 'react';

import ClientsTable from './_components/ClientsTable';
import ClientsTableSkeleton from './_components/ClientsTableSkeleton';

import { ClientsProvider } from '@/src/common/contexts/clients-context';

import getClientsAction from '@/app/actions/get-clients';

import PageHeader from '../_components/PageHeader';
import CreateClientDialog from './_components/CreateClientDialog';

export default function ClientsPage() {
  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Gerencie contatos, visitas e histórico dos seus clientes."
        action={<CreateClientDialog />}
      />
      <Suspense fallback={<ClientsTableSkeleton />}>
        <ClientsDataLoader>
          <ClientsTable />
        </ClientsDataLoader>
      </Suspense>
    </div>
  );
}

async function ClientsDataLoader({ children }: { children: React.ReactNode }) {
  const { data: clients, ok } = await getClientsAction();

  if (!ok) return <p>Não foi possível buscar os clientes.</p>;

  return (
    <ClientsProvider clientsData={clients || []}>{children}</ClientsProvider>
  );
}
