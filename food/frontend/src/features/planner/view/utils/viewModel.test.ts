import { describe, expect, it } from 'vitest';

import type { EatingPlanView, MealSlot, UserView } from '../../../../api/gen/types.gen';
import { buildPlannerViewModel } from './viewModel';

const createPlan = (): EatingPlanView => ({
  days: [
    {
      date: '2024-04-09',
      slots: [
        {
          slotId: 'dinner',
          slotName: 'Dinner',
          timeOfDay: '18:00',
          meals: [],
        },
      ],
    },
    {
      date: '2024-04-08',
      slots: [
        {
          slotId: 'breakfast',
          slotName: 'Breakfast',
          timeOfDay: '08:00',
          meals: [
            {
              recipe: {
                id: 'recipe-1',
                name: 'Omelette',
                notes: null,
                ingredients: [],
                eatFreshOnly: false,
                overnightCook: false,
              imageThumbnail: null,
              imageFull: null,
              },
              participants: [
                {
                  entryId: 'entry-1',
                  userId: 'user-1',
                  portion: '1.5',
                },
                {
                  entryId: 'entry-2',
                  userId: 'user-unknown',
                  portion: '0.5',
                },
              ],
              cookidooName: null,
            },
          ],
        },
      ],
    },
  ],
});

const createSlots = (): MealSlot[] => [
  {
    id: 'breakfast',
    name: 'Breakfast',
    timeOfDay: '08:00',
  },
  {
    id: 'dinner',
    name: 'Dinner',
    timeOfDay: '18:00',
  },
];

const createUsers = (): UserView[] => [
  {
    id: 'user-1',
    name: 'Alice',
    avatar: null,
  },
  {
    id: 'user-2',
    name: 'Bob',
    avatar: null,
  },
];

describe('buildPlannerViewModel', () => {
  it('maps plan data into sorted days and slots with known users', () => {
    const plan = createPlan();
    const mealSlots = createSlots();
    const users = createUsers();

    const model = buildPlannerViewModel({
      plan,
      mealSlots,
      users,
      unknownLabel: 'Unknown user',
      language: 'en-US',
    });

    expect(model.slots.map((slot) => slot.slotId)).toEqual(['breakfast', 'dinner']);
    expect(model.days.map((day) => day.dateIso)).toEqual(['2024-04-08', '2024-04-09']);

    const mondayBreakfast = model.days[0]?.slots.find((slot) => slot.slotId === 'breakfast');
    expect(mondayBreakfast?.meals).toHaveLength(1);

    const meal = mondayBreakfast?.meals[0];
    expect(meal?.id).toBe('2024-04-08-breakfast-recipe-1-0');

    const participants = meal?.participants ?? [];
    expect(participants).toHaveLength(2);
    expect(participants[0]).toMatchObject({
      entryId: 'entry-1',
      userId: 'user-1',
      displayName: 'Alice',
    });
    expect(participants[0]?.portionLabel.replace(',', '.')).toBe('1.5');
    expect(participants[1]).toMatchObject({
      entryId: 'entry-2',
      userId: 'user-unknown',
      displayName: 'Unknown user',
    });
    expect(participants[1]?.portionLabel.replace(',', '.')).toBe('0.5');

    const tuesdayBreakfast = model.days[1]?.slots.find((slot) => slot.slotId === 'breakfast');
    expect(tuesdayBreakfast?.meals).toEqual([]);
  });

  it('falls back to slots from plan when reference data is missing', () => {
    const plan = createPlan();
    const model = buildPlannerViewModel({
      plan,
      mealSlots: [],
      users: [],
      unknownLabel: 'Unknown user',
      language: 'en-US',
    });

    expect(model.slots.map((slot) => slot.slotId)).toEqual(['breakfast', 'dinner']);
    expect(model.days[0]?.slots.map((slot) => slot.slotId)).toEqual(['breakfast', 'dinner']);
  });
});
