import { Button } from '#/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu';
import { env } from '#/config/env';
import { type ColumnDef } from '@tanstack/react-table';
import { Eye, MoreHorizontal } from 'lucide-react';
import type { VlmAnalysis } from '../types';

// ====================================================================
// Column actions callback type
// ====================================================================
export type VlmAnalysisActions = {
  onView?: (analysis: VlmAnalysis) => void;
};

// ====================================================================
// Column definitions factory
// ====================================================================
export const createVlmAnalysisColumns = (
  actions?: VlmAnalysisActions,
): ColumnDef<VlmAnalysis>[] => [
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
    meta: {
      className: 'w-[80px]',
    },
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
      const date = new Date(createdAt);
      return (
        <div className="flex flex-col">
          <span className="text-sm">{date.toLocaleDateString()}</span>
          <span className="text-xs text-muted-foreground">{date.toLocaleTimeString()}</span>
        </div>
      );
    },
    meta: {
      className: 'w-[120px]',
    },
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">İşlemler</span>,
    cell: ({ row }) => {
      const analysis = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Menüyü aç</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {actions?.onView && (
              <DropdownMenuItem onClick={() => actions.onView?.(analysis)}>
                <Eye className="mr-2 h-4 w-4" />
                Görüntüle
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    meta: {
      className: 'w-[50px]',
    },
  },
];

// Default columns without actions
export const vlmAnalysisColumns = createVlmAnalysisColumns();
