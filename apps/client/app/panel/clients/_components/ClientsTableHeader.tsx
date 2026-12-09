import {
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';

const columns = ['Cliente', 'Telefone', 'Visitas', 'Status'];

export default function ClientsTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        {columns.map((column, index) => (
          <TableHead key={column} wide={index === 0}>
            {column}
          </TableHead>
        ))}
        <TableHead className="text-right">Ações</TableHead>
      </TableRow>
    </TableHeader>
  );
}
