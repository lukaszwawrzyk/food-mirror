import React from 'react';
import { Drumstick } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '../../../../shared/components/ui/table';
import { HStack } from '../../../../shared/components/layout';
import type { ItemDetailSourceVM } from '../shared';

interface SourcesTabLabels {
  recipe: string;
  date: string;
  grams: string;
  empty: string;
}

interface SourcesTabProps {
  sources: ItemDetailSourceVM[];
  labels: SourcesTabLabels;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return dateFormatter.format(parsed);
};

export const SourcesTable: React.FC<SourcesTabProps> = ({ sources, labels }) => {
  if (sources.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.empty}</p>;
  }

  const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
    image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

  return (
    <Table className="border-none">
      <TableBody className="border-none">
        {sources.map((source) => {
          const imageSrc = buildImageSrc(source.imageThumbnail ?? null);
          return (
            <TableRow key={`${source.recipeName}-${source.plannedDate}-${source.gramsLabel}`} className="border-b border-border/50 hover:bg-transparent">
              <TableCell className="px-0 py-1 w-1/2">
                <HStack gap={2} align="center">
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={source.recipeName}
                      className="h-8 w-8 rounded-md object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                      <Drumstick className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <span className="font-medium">{source.recipeName}</span>
                </HStack>
              </TableCell>
              <TableCell className="px-0 py-1">{formatDate(source.plannedDate)}</TableCell>
              <TableCell className="text-right px-0 py-1">{source.gramsLabel}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
