import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../../core/auth/requireAuth';
import { MealCreatorWizardPage, type MealCreatorSearchParams } from '../../../features/planner/meal';

const parseMealCreatorSearch = (search: Record<string, unknown>): MealCreatorSearchParams => {
  const stepRaw = typeof search.step === 'string' ? search.step : undefined;
  const step = stepRaw === 'recipe' || stepRaw === 'portions' || stepRaw === 'placement' ? stepRaw : undefined;
  const templateId = typeof search.templateId === 'string' ? search.templateId : undefined;
  const date = typeof search.date === 'string' ? search.date : undefined;
  const slotId = typeof search.slotId === 'string' ? search.slotId : undefined;
  const autoPlace = search.autoPlace === true || search.autoPlace === 'true';

  return {
    step,
    templateId,
    date,
    slotId,
    autoPlace: autoPlace || undefined,
  };
};

export const Route = createFileRoute('/planner/meal/create')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): MealCreatorSearchParams =>
    parseMealCreatorSearch(search),
  component: MealCreatorWizardPage,
});
