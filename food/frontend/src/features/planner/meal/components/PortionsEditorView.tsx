import React from 'react';
import type { ParticipantPortion, UserView } from '../../../../api/gen/types.gen';
import { PortionAssignmentForm } from '../../recipe/components/PortionAssignmentForm';

interface PortionsEditorViewProps {
  users: UserView[];
  initialParticipants: ParticipantPortion[];
  defaultPortion: string;
  onChange: (participants: ParticipantPortion[], defaultPortion: string) => void;
}

export const PortionsEditorView: React.FC<PortionsEditorViewProps> = ({
  users,
  initialParticipants,
  defaultPortion,
  onChange,
}) => {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handlePortionsSubmit = (participants: ParticipantPortion[]) => {
    setIsSubmitting(true);
    // Only send portions that are different from default
    const modifiedParticipants = participants.filter(p => p.portion !== null);
    onChange(modifiedParticipants, defaultPortion);
    setIsSubmitting(false);
  };

  return (
    <PortionAssignmentForm
      participants={users}
      defaultPortion={defaultPortion}
      initialPortions={initialParticipants}
      onSubmit={handlePortionsSubmit}
      onChange={onChange}
      isSubmitting={isSubmitting}
    />
  );
};
