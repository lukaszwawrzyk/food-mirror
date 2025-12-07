import { createFileRoute } from '@tanstack/react-router';

import { MealSlotsPage } from '../features/meal_slots';
import { requireAuth } from '../core/auth/requireAuth';

export const Route = createFileRoute('/meal-slots')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: MealSlotsPage,
});
