import { env } from '#/config/env';
import { type ColumnDef } from '@tanstack/react-table';
import type { VlmAnalysis } from '../types';

export const vlmAnalysesColumns: ColumnDef<VlmAnalysis>[] = [
  {
    id: 'image',
    header: 'Görsel',
    cell: ({ row }) => (
      <img
        src={`${env.apiUrl}/storage/${row.original.image.path}`}
        alt="Görsel"
        className="w-12 h-12 object-cover rounded-md bg-muted"
      />
    ),
  },
  {
    accessorKey: 'prompt',
    header: 'Soru',
    cell: ({ row }) => (
      <div className="font-medium max-w-xs truncate">{row.getValue('prompt')}</div>
    ),
  },
  {
    accessorKey: 'result',
    header: 'Sonuç',
    cell: ({ row }) => (
      <div className="text-muted-foreground max-w-md truncate">{row.getValue('result')}</div>
    ),
  },
  {
    accessorKey: 'createdAt',
    header: 'Tarih',
    cell: ({ row }) => {
      const createdAt = row.getValue('createdAt') as string;
      return new Date(createdAt).toLocaleString();
    },
  },
];
