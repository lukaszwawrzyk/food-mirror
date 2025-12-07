import React, { useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import {
  CalendarDays,
  ShoppingCart,
  ChefHat,
  TrendingUp,
  Clock,
  Users,
  CheckCircle2,
  Circle,
  Utensils,
  Sun,
  Moon as MoonIcon,
  Coffee,
} from 'lucide-react';

import { useTranslation } from '../../../../core/i18n';
import { Page, PageHeader, VStack, HStack, Grid } from '../../../../shared/components/layout';
import { DataCard, DataCardHeader, DataCardContent, ListItemCard } from '../../../../shared/components/cards';
import { Button } from '../../../../shared/components/ui/button';
import { Badge } from '../../../../shared/components/ui/badge';

interface DashboardMockupProps {
  userName: string;
}

/** Simple progress bar component for the dashboard mockup */
const ProgressBar: React.FC<{ value: number; className?: string }> = ({ value, className }) => (
  <div className={`w-full overflow-hidden rounded-full bg-muted ${className ?? ''}`}>
    <div
      className="h-full rounded-full bg-primary transition-all"
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

/**
 * A non-interactive mockup dashboard showing what the authenticated home page
 * will look like when fully implemented. Uses static/mock data to demonstrate
 * the planned features: meal planning, shopping lists, recipes, and analytics.
 */
export const DashboardMockup: React.FC<DashboardMockupProps> = ({ userName }) => {
  const { t } = useTranslation();

  // Mock data for the dashboard
  const todayMeals = useMemo(
    () => [
      {
        id: '1',
        slot: t('home.dashboard.meals.slots.breakfast'),
        icon: <Coffee className="h-4 w-4" />,
        name: t('home.dashboard.meals.mockMeals.breakfast'),
        time: '08:00',
        kcal: 420,
        done: true,
      },
      {
        id: '2',
        slot: t('home.dashboard.meals.slots.lunch'),
        icon: <Sun className="h-4 w-4" />,
        name: t('home.dashboard.meals.mockMeals.lunch'),
        time: '13:00',
        kcal: 650,
        done: false,
      },
      {
        id: '3',
        slot: t('home.dashboard.meals.slots.dinner'),
        icon: <MoonIcon className="h-4 w-4" />,
        name: t('home.dashboard.meals.mockMeals.dinner'),
        time: '19:00',
        kcal: 580,
        done: false,
      },
    ],
    [t],
  );

  const shoppingItems = useMemo(
    () => [
      { id: '1', name: t('home.dashboard.shopping.mockItems.chicken'), bought: true },
      { id: '2', name: t('home.dashboard.shopping.mockItems.tomatoes'), bought: true },
      { id: '3', name: t('home.dashboard.shopping.mockItems.pasta'), bought: false },
      { id: '4', name: t('home.dashboard.shopping.mockItems.cheese'), bought: false },
      { id: '5', name: t('home.dashboard.shopping.mockItems.herbs'), bought: false },
    ],
    [t],
  );

  const recentRecipes = useMemo(
    () => [
      {
        id: '1',
        name: t('home.dashboard.recipes.mockRecipes.carbonara'),
        lastUsed: t('home.dashboard.recipes.timeAgo.days', { count: 2 }),
        kcal: 620,
      },
      {
        id: '2',
        name: t('home.dashboard.recipes.mockRecipes.salad'),
        lastUsed: t('home.dashboard.recipes.timeAgo.days', { count: 5 }),
        kcal: 380,
      },
      {
        id: '3',
        name: t('home.dashboard.recipes.mockRecipes.stirFry'),
        lastUsed: t('home.dashboard.recipes.timeAgo.week'),
        kcal: 450,
      },
    ],
    [t],
  );

  const weeklyStats = useMemo(
    () => ({
      mealsPlanned: 18,
      mealsTotal: 21,
      avgKcal: 1850,
      targetKcal: 2000,
    }),
    [],
  );

  const boughtCount = shoppingItems.filter((item) => item.bought).length;
  const shoppingProgress = Math.round((boughtCount / shoppingItems.length) * 100);
  const mealProgress = Math.round((weeklyStats.mealsPlanned / weeklyStats.mealsTotal) * 100);

  return (
    <Page>
      <PageHeader
        title={t('home.dashboard.header.title', { name: userName })}
        description={t('home.dashboard.header.description')}
        testId="home-greeting"
        icon={<Utensils className="h-6 w-6" />}
      />

      {/* Quick Actions */}
      <HStack className="flex-wrap">
        <Link to="/planner" search={{ from_date: null, to_date: null }}>
          <Button variant="default" size="sm" data-test-id="home-plan-meals">
            <CalendarDays className="mr-2 h-4 w-4" />
            {t('home.dashboard.actions.planMeals')}
          </Button>
        </Link>
        <Link to="/shopping">
          <Button variant="outline" size="sm" data-test-id="home-shopping-list">
            <ShoppingCart className="mr-2 h-4 w-4" />
            {t('home.dashboard.actions.viewShopping')}
          </Button>
        </Link>
        <Link to="/recipes/templates" search={{ name: null, allowed_slot_id: null, ingredient_ids: [] }}>
          <Button variant="outline" size="sm">
            <ChefHat className="mr-2 h-4 w-4" />
            {t('home.dashboard.actions.browseRecipes')}
          </Button>
        </Link>
      </HStack>

      {/* Main Dashboard Grid */}
      <Grid className="lg:grid-cols-2">
        {/* Today's Meals */}
        <DataCard>
          <DataCardHeader
            title={t('home.dashboard.meals.title')}
            caption={t('home.dashboard.meals.caption')}
            action={
              <Badge variant="secondary" className="text-xs">
                {t('home.dashboard.mockBadge')}
              </Badge>
            }
          />
          <DataCardContent>
            <VStack gap={0}>
              {todayMeals.map((meal, index) => (
                <div
                  key={meal.id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    index !== todayMeals.length - 1 ? 'border-b border-border/50' : ''
                  } ${meal.done ? 'opacity-60' : ''}`}
                >
                  <HStack>
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      {meal.icon}
                    </div>
                    <VStack gap={0} className="items-start">
                      <span className={`text-sm font-medium ${meal.done ? 'line-through' : ''}`}>
                        {meal.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {meal.slot} · {meal.time}
                      </span>
                    </VStack>
                  </HStack>
                  <HStack>
                    <span className="text-xs text-muted-foreground">{meal.kcal} kcal</span>
                    {meal.done ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground/40" />
                    )}
                  </HStack>
                </div>
              ))}
            </VStack>
          </DataCardContent>
        </DataCard>

        {/* Shopping List Status */}
        <DataCard>
          <DataCardHeader
            title={t('home.dashboard.shopping.title')}
            caption={`${boughtCount}/${shoppingItems.length}`}
            action={
              <Badge variant="secondary" className="text-xs">
                {t('home.dashboard.mockBadge')}
              </Badge>
            }
          />
          <DataCardContent>
            <VStack className="px-4 py-3" gap={4}>
              <VStack gap={2}>
                <HStack justify="between" className="text-sm">
                  <span className="text-muted-foreground">{t('home.dashboard.shopping.progress')}</span>
                  <span className="font-medium">{shoppingProgress}%</span>
                </HStack>
                <ProgressBar value={shoppingProgress} className="h-2" />
              </VStack>
              <VStack gap={2}>
                {shoppingItems.map((item) => (
                  <HStack key={item.id} className="text-sm">
                    {item.bought ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground/40" />
                    )}
                    <span className={item.bought ? 'text-muted-foreground line-through' : ''}>
                      {item.name}
                    </span>
                  </HStack>
                ))}
              </VStack>
            </VStack>
          </DataCardContent>
        </DataCard>

        {/* Weekly Stats */}
        <DataCard>
          <DataCardHeader
            title={t('home.dashboard.stats.title')}
            action={
              <Badge variant="secondary" className="text-xs">
                {t('home.dashboard.mockBadge')}
              </Badge>
            }
          />
          <DataCardContent>
            <Grid className="grid-cols-2 gap-4 p-4">
              <ListItemCard className="text-center">
                <VStack gap={0}>
                  <CalendarDays className="mx-auto h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold">{weeklyStats.mealsPlanned}</span>
                  <span className="text-xs text-muted-foreground">
                    {t('home.dashboard.stats.mealsPlanned')}
                  </span>
                  <ProgressBar value={mealProgress} className="mt-2 h-1" />
                </VStack>
              </ListItemCard>
              <ListItemCard className="text-center">
                <VStack gap={0}>
                  <TrendingUp className="mx-auto h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold">{weeklyStats.avgKcal}</span>
                  <span className="text-xs text-muted-foreground">
                    {t('home.dashboard.stats.avgKcal')}
                  </span>
                  <span className="text-xs text-muted-foreground/70">
                    {t('home.dashboard.stats.targetKcal', { target: weeklyStats.targetKcal })}
                  </span>
                </VStack>
              </ListItemCard>
              <ListItemCard className="text-center">
                <VStack gap={0}>
                  <Users className="mx-auto h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold">2</span>
                  <span className="text-xs text-muted-foreground">
                    {t('home.dashboard.stats.participants')}
                  </span>
                </VStack>
              </ListItemCard>
              <ListItemCard className="text-center">
                <VStack gap={0}>
                  <Clock className="mx-auto h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold">45</span>
                  <span className="text-xs text-muted-foreground">
                    {t('home.dashboard.stats.avgCookTime')}
                  </span>
                </VStack>
              </ListItemCard>
            </Grid>
          </DataCardContent>
        </DataCard>

        {/* Recent Recipes */}
        <DataCard>
          <DataCardHeader
            title={t('home.dashboard.recipes.title')}
            action={
              <Badge variant="secondary" className="text-xs">
                {t('home.dashboard.mockBadge')}
              </Badge>
            }
          />
          <DataCardContent>
            <VStack gap={0}>
              {recentRecipes.map((recipe, index) => (
                <div
                  key={recipe.id}
                  className={`flex items-center justify-between px-4 py-3 ${
                    index !== recentRecipes.length - 1 ? 'border-b border-border/50' : ''
                  }`}
                >
                  <VStack gap={0} className="items-start">
                    <span className="text-sm font-medium">{recipe.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {t('home.dashboard.recipes.lastUsed')}: {recipe.lastUsed}
                    </span>
                  </VStack>
                  <Badge variant="outline" className="text-xs">
                    {recipe.kcal} kcal
                  </Badge>
                </div>
              ))}
            </VStack>
          </DataCardContent>
        </DataCard>
      </Grid>

      {/* Info Banner */}
      <ListItemCard className="bg-muted/30">
        <HStack className="flex-wrap justify-center text-center">
          <span className="text-sm text-muted-foreground">
            {t('home.dashboard.infoBanner')}
          </span>
        </HStack>
      </ListItemCard>
    </Page>
  );
};
