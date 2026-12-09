import { Skeleton } from '@/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@/src/components/ui/table';

import ClientsTableHeader from './ClientsTableHeader';

const SKELETON_ROWS = 5;

export default function ClientsTableSkeleton() {
  return (
    <div
      role="status"
      className="bg-white rounded-2xl shadow shadow-neutral/20 overflow-x-auto"
    >
      <span className="sr-only">Buscando clientes...</span>

      <Table aria-hidden="true">
        <ClientsTableHeader />
        <TableBody>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <TableRow key={index}>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-8" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-6 w-14 rounded-full" />
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-2">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
