import { createFileRoute } from '@tanstack/react-router';
import { CookingPlanPage } from '../../features/cooking/CookingPlanPage';

export const Route = createFileRoute('/cooking/')({
    component: CookingPlanPage,
});
