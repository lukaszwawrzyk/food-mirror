import React from 'react';

import { Spinner } from '../ui/spinner';
import { HStack } from '../layout';

interface RefetchSpinnerProps {
    isVisible: boolean;
    label: string;
    className?: string;
}

export const RefetchSpinner: React.FC<RefetchSpinnerProps> = ({ isVisible, label, className }) => {
    if (!isVisible) {
        return null;
    }

    return (
        <HStack className={className} gap={2} aria-live="polite">
            <Spinner className="h-4 w-4" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">{label}</span>
        </HStack>
    );
};
