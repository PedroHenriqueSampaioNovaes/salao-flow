'use client';

import { useClientsContext } from '@/src/common/contexts/clients-context';

import ClientRow from './ClientRow';

import { useDeleteClient } from '../_hooks/useDeleteClient';

import { Table, TableBody } from '@/src/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/src/components/ui/alert-dialog';
import EmptyClientsRow from './EmptyClientsRow';
import ClientsTableHeader from './ClientsTableHeader';

export default function ClientsTable() {
  const { clients } = useClientsContext();
  const { clientToDelete, requestDelete, cancelDelete, confirmDelete } =
    useDeleteClient();

  return (
    <div className="bg-white rounded-2xl shadow shadow-neutral/20 overflow-x-auto">
      <Table>
        <ClientsTableHeader />
        <TableBody>
          {clients.map((client) => (
            <ClientRow
              key={client.id}
              client={client}
              onDelete={requestDelete}
            />
          ))}
          {clients.length === 0 && <EmptyClientsRow />}
        </TableBody>
      </Table>

      <AlertDialog
        open={!!clientToDelete}
        onOpenChange={(open) => !open && cancelDelete()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            Tem certeza que deseja excluir este cliente? Todos os agendamentos
            feitos por ele serão excluídos. Essa ação não pode ser desfeita.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Excluir cliente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
