import { Button } from '#/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu';
import { env } from '#/config/env';
import i18n from '#/lib/i18n';
import { type ColumnDef } from '@tanstack/react-table';
import { Eye, MoreHorizontal, Trash2 } from 'lucide-react';
import type { VlmAnalysis } from '../types';

// ====================================================================
// Column actions callback type
// ====================================================================
export type VlmAnalysisActions = {
  onView?: (analysis: VlmAnalysis) => void;
  onDelete?: (analysis: VlmAnalysis) => void;
};

// ====================================================================
// Column definitions factory
// ====================================================================
export const createVlmAnalysisColumns = (
  actions?: VlmAnalysisActions,
): ColumnDef<VlmAnalysis>[] => [
  {
    id: 'image',
    header: () => i18n.t('vlmAnalyses.columns.image'),
    cell: ({ row }) => (
      <img
        src={`${env.apiUrl}/storage/${row.original.image.path}`}
        alt={i18n.t('vlmAnalyses.columns.image')}
        className="w-12 h-12 object-cover rounded-md bg-muted"
      />
    ),
    meta: {
      className: 'w-[80px]',
    },
  },
  {
    accessorKey: 'prompt',
    header: () => i18n.t('vlmAnalyses.columns.prompt'),
    cell: ({ row }) => (
      <div className="font-medium max-w-xs truncate">{row.getValue('prompt')}</div>
    ),
  },
  {
    accessorKey: 'result',
    header: () => i18n.t('vlmAnalyses.columns.result'),
    cell: ({ row }) => (
      <div className="text-muted-foreground max-w-md truncate">{row.getValue('result')}</div>
    ),
  },
  {
    accessorKey: 'createdAt',
    header: () => i18n.t('vlmAnalyses.columns.date'),
    cell: ({ row }) => {
      const createdAt = row.getValue('createdAt') as string;
      const date = new Date(createdAt);
      return (
        <div className="flex flex-col">
          <span className="text-sm">{date.toLocaleDateString(i18n.language)}</span>
          <span className="text-xs text-muted-foreground">
            {date.toLocaleTimeString(i18n.language)}
          </span>
        </div>
      );
    },
    meta: {
      className: 'w-[120px]',
    },
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">{i18n.t('vlmAnalyses.columns.actions')}</span>,
    cell: ({ row }) => {
      const analysis = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">{i18n.t('vlmAnalyses.columns.openMenu')}</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {actions?.onView && (
              <DropdownMenuItem onClick={() => actions.onView?.(analysis)}>
                <Eye className="mr-2 h-4 w-4" />
                {i18n.t('vlmAnalyses.columns.view')}
              </DropdownMenuItem>
            )}
            {actions?.onDelete && (
              <DropdownMenuItem
                onClick={() => actions.onDelete?.(analysis)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {i18n.t('vlmAnalyses.columns.delete')}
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
