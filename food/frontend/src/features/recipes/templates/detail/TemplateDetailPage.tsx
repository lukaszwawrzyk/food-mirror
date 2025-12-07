import React from 'react';
import { useParams } from '@tanstack/react-router';

import { TemplateEditorPage } from './TemplateEditorPage';
import { TemplateDetailView } from './TemplateDetailView';

export const TemplateDetailPage: React.FC = () => {
  const params = useParams({ from: '/recipes/templates/$templateId' });

  const [isEditing, setIsEditing] = React.useState(false);

  React.useEffect(() => {
    setIsEditing(false);
  }, [params.templateId]);

  if (isEditing) {
    return (
      <TemplateEditorPage
        mode="edit"
        templateId={params.templateId}
        onEditCancel={() => {
          setIsEditing(false);
        }}
      />
    );
  }

  return (
    <TemplateDetailView
      templateId={params.templateId}
      onEdit={() => {
        setIsEditing(true);
      }}
    />
  );
};
