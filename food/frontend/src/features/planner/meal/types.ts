import type {
  CellCoord,
  RecipeSourceFromTemplate,
  RecipeSourceAdHoc,
  ParticipantPortion,
} from "../../../api/gen/types.gen";
import type { RecipeFormValues } from "../../recipes/shared/utils/recipeForm.utils";

export type WizardStep = "recipe" | "portions" | "placement";

export interface WizardState {
  // Step 1: Recipe
  recipeSource: RecipeSourceFromTemplate | RecipeSourceAdHoc | null;
  recipeValid: boolean;
  recipeFormData: RecipeFormValues | null;

  // Step 2: Portions
  participants: ParticipantPortion[];
  defaultPortion: string;

  // Step 3: Placement
  selectedCells: CellCoord[];
  autoPlaceEnabled: boolean;
}

// URL Search params for route
export interface MealCreatorSearchParams {
  step?: WizardStep; // Current step
  templateId?: string; // If creating from template
  date?: string; // Pre-selected cell date
  slotId?: string; // Pre-selected cell slotId
  autoPlace?: boolean; // If auto-place should be pre-checked
}
