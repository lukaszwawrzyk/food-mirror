import React from 'react';

import type { UserView, ParticipantPortion } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import { Input } from '../../../../shared/components/ui/input';
import { Button } from '../../../../shared/components/ui/button';
import { Card } from '../../../../shared/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../../../../shared/components/ui/avatar';
import { RotateCcw } from 'lucide-react';
import { VStack, HStack } from '../../../../shared/components/layout';

interface PortionAssignmentFormProps {
  participants: UserView[];
  defaultPortion: string;
  initialPortions?: ParticipantPortion[];
  onSubmit: (portions: ParticipantPortion[]) => void;
  onChange?: (portions: ParticipantPortion[], defaultPortion: string) => void;
  isSubmitting: boolean;
}

interface ParticipantPortionState {
  userId: string;
  portion: string;
  isModified: boolean; // true if different from default
}

const PORTION_EPSILON = 0.0001;

const normalizeDecimalSeparators = (value: string): string => value.replace(/,/g, '.');

const sanitizeNumericInput = (value: string): string => normalizeDecimalSeparators(value).trim();

const formatPortionInputValue = (
  value: string | number | null | undefined,
  fallback: string,
): string => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value.toString() : fallback;
  }

  const sanitized = sanitizeNumericInput(value ?? '');
  if (!sanitized) {
    return fallback;
  }

  const parsed = Number.parseFloat(sanitized);
  return Number.isFinite(parsed) ? parsed.toString() : fallback;
};

const parsePortionValue = (value: string): number | null => {
  const sanitized = sanitizeNumericInput(value);
  if (!sanitized) {
    return null;
  }
  const parsed = Number.parseFloat(sanitized);
  return Number.isFinite(parsed) ? parsed : null;
};

const getDefaultPortionValue = (value: string): number => {
  const parsed = Number.parseFloat(sanitizeNumericInput(value));
  return Number.isFinite(parsed) ? parsed : 1;
};

const isDifferentFromDefault = (value: string, defaultPortion: string): boolean => {
  const parsedValue = parsePortionValue(value);
  if (parsedValue === null) {
    return value.trim().length > 0;
  }
  const defaultValue = getDefaultPortionValue(defaultPortion);
  return Math.abs(parsedValue - defaultValue) > PORTION_EPSILON;
};

const buildInitialPortionState = (
  participants: UserView[],
  defaultPortion: string,
  defaultPortionDisplay: string,
  initialPortions?: ParticipantPortion[],
): ParticipantPortionState[] =>
  participants.map((participant) => {
    const existing = initialPortions?.find((portion) => portion.userId === participant.id);
    const existingValueRaw = existing?.portion;
    let normalizedExisting: number | null = null;

    if (typeof existingValueRaw === 'number' && Number.isFinite(existingValueRaw)) {
      normalizedExisting = existingValueRaw;
    } else if (typeof existingValueRaw === 'string') {
      const parsed = Number.parseFloat(existingValueRaw);
      normalizedExisting = Number.isFinite(parsed) ? parsed : null;
    }

    const portion =
      normalizedExisting != null
        ? formatPortionInputValue(normalizedExisting, defaultPortionDisplay)
        : defaultPortionDisplay;
    const isModified =
      normalizedExisting != null
        ? Math.abs(normalizedExisting - getDefaultPortionValue(defaultPortion)) > PORTION_EPSILON
        : false;

    return {
      userId: participant.id,
      portion,
      isModified,
    };
  });

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getFallbackColor = (name: string): string => {
  const normalized = name.trim().toLowerCase();
  if (!normalized) {
    return 'hsl(218 15% 60%)';
  }

  let hash = 0;
  for (let index = 0; index < normalized.length; index += 1) {
    hash = normalized.charCodeAt(index) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  const saturation = 62;
  const lightness = 45;
  return `hsl(${hue} ${saturation}% ${lightness}%)`;
};

export const PortionAssignmentForm: React.FC<PortionAssignmentFormProps> = ({
  participants,
  defaultPortion,
  initialPortions,
  onSubmit: _onSubmit,
  onChange,
  isSubmitting,
}) => {
  const { t } = useTranslation();

  const defaultPortionDisplay = React.useMemo(() => {
    const fallback = getDefaultPortionValue(defaultPortion).toString();
    return formatPortionInputValue(defaultPortion, fallback);
  }, [defaultPortion]);

  // Initialize state with all participants using default portions
  const [portionStates, setPortionStates] = React.useState<ParticipantPortionState[]>(() =>
    buildInitialPortionState(participants, defaultPortion, defaultPortionDisplay, initialPortions)
  );

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const shouldEmitChangeRef = React.useRef(false);
  const skipNextHydrationRef = React.useRef(false);

  const emitChanges = React.useCallback(
    (states: ParticipantPortionState[]) => {
      if (!onChange) {
        return;
      }

      const updatedParticipants = states.map((state) => ({
        userId: state.userId,
        portion: parsePortionValue(state.portion),
      }));

      onChange(updatedParticipants, defaultPortion);
    },
    [defaultPortion, onChange]
  );

  React.useEffect(() => {
    shouldEmitChangeRef.current = false;
    if (skipNextHydrationRef.current) {
      skipNextHydrationRef.current = false;
      return;
    }
    setPortionStates(
      buildInitialPortionState(participants, defaultPortion, defaultPortionDisplay, initialPortions)
    );
    setErrors({});
  }, [participants, defaultPortion, defaultPortionDisplay, initialPortions]);

  React.useEffect(() => {
    if (!shouldEmitChangeRef.current) {
      return;
    }

    shouldEmitChangeRef.current = false;
    emitChanges(portionStates);
  }, [portionStates, emitChanges]);

  // Handle portion input change
  const handlePortionChange = React.useCallback(
    (userId: string, value: string) => {
      if (onChange) {
        shouldEmitChangeRef.current = true;
        skipNextHydrationRef.current = true;
      }

      setPortionStates((prev) => {
        const next = prev.map((state) =>
          state.userId === userId
            ? {
                ...state,
                portion: value,
                isModified: isDifferentFromDefault(value, defaultPortion),
              }
            : state
        );
        return next;
      });

      // Clear error when user starts typing
      if (value.trim()) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
      }
    },
    [defaultPortion, onChange]
  );

  // Handle reset to default portion
  const handleResetToDefault = React.useCallback(
    (userId: string) => {
      if (onChange) {
        shouldEmitChangeRef.current = true;
        skipNextHydrationRef.current = true;
      }

      setPortionStates((prev) => {
        const next = prev.map((state) =>
          state.userId === userId
            ? {
                ...state,
                portion: defaultPortionDisplay,
                isModified: false,
              }
            : state
        );
        return next;
      });

      // Clear error
      setErrors((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    },
    [defaultPortionDisplay, onChange]
  );

  const handlePortionBlur = React.useCallback(
    (userId: string) => {
      setPortionStates((prev) =>
        prev.map((state) => {
          if (state.userId !== userId) {
            return state;
          }
          const normalized = formatPortionInputValue(state.portion, '');
          if (normalized === state.portion) {
            return state;
          }
          return {
            ...state,
            portion: normalized,
            isModified: isDifferentFromDefault(normalized, defaultPortion),
          };
        })
      );
    },
    [defaultPortion]
  );

  // Handle form submission
  return (
    <VStack>
      {participants.map((participant) => {
            const state = portionStates.find((s) => s.userId === participant.id);
            if (!state) return null;

            const error = errors[participant.id];
            const fallbackColor = getFallbackColor(participant.name);

            return (
              <HStack asChild key={participant.id}>
                <Card padding="compact">
                {/* Participant info with avatar */}
                <Avatar className="h-10 w-10">
                  {participant.avatar?.dataBase64 ? (
                    <AvatarImage
                      src={`data:${participant.avatar.mimeType};base64,${participant.avatar.dataBase64}`}
                      alt={participant.name}
                    />
                  ) : null}
                  <AvatarFallback
                    className="text-sm font-semibold text-white"
                    style={{ backgroundColor: fallbackColor }}
                  >
                    {getInitials(participant.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <p className="font-medium">{participant.name}</p>
                </div>

                {/* Portion input with reset button */}
                <HStack>
                  <div className="relative">
                    <Input
                      id={`portion-${participant.id}`}
                      value={state.portion}
                      onChange={(e) =>
                        handlePortionChange(participant.id, e.target.value)
                      }
                      onBlur={() => handlePortionBlur(participant.id)}
                      inputMode="decimal"
                      placeholder={t('recipes.planner.editor.portions.placeholder')}
                      autoComplete="off"
                      disabled={isSubmitting}
                      aria-invalid={!!error}
                      aria-describedby={
                        error ? `portion-error-${participant.id}` : undefined
                      }
                      className="w-24 pr-8"
                    />
                    {state.isModified && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0 hover:bg-muted"
                        onClick={() => handleResetToDefault(participant.id)}
                        disabled={isSubmitting}
                        title={t('recipes.planner.editor.portions.resetToDefault')}
                      >
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  {error && (
                    <p
                      id={`portion-error-${participant.id}`}
                      className="text-sm text-destructive"
                    >
                      {error}
                    </p>
                  )}
                </HStack>
                </Card>
              </HStack>
            );
      })}
    </VStack>
  );
};
