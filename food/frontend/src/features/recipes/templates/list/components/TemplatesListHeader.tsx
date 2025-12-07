import React from 'react';
import { BookOpen, PlusIcon } from 'lucide-react';
import { PageHeader } from '../../../../../shared/components/layout/PageHeader';

interface TemplatesListHeaderProps {
  title: string;
  description: string;
  createLabel: string;
  onCreate: () => void;
}

export const TemplatesListHeader: React.FC<TemplatesListHeaderProps> = ({
  title,
  description,
  createLabel,
  onCreate,
}) => {
  const actions = [
    {
      label: createLabel,
      onClick: onCreate,
      variant: 'default' as const,
      icon: <PlusIcon className="h-4 w-4" />,
    },
  ];

  return (
    <PageHeader
      title={title}
      description={description}
      actions={actions}
      icon={<BookOpen className="h-6 w-6" />}
    />
  );
};
