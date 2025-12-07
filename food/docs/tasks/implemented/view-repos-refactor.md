# View Repositories Refactoring Candidates

## Summary

| File | Verdict | Issues |
|------|---------|--------|
| `cooking_plan/view_service.py` | ✅ **Clean** | Already refactored - just orchestrates data fetching and assembles views |
| `recipes/recipe_view_repository.py` | ✅ **Clean** | Pure data fetching and view assembly |
| `eating_plan/recipe_templates_view_repository.py` | ✅ **Clean** | Composes view with data enrichment (last eaten dates) |
| `eating_plan/recipe_usage_view_repository.py` | ✅ **Clean** | Just aggregate queries for statistics |
| `eating_plan/view_repository.py` | ⚠️ **Contains business logic** | Nutrient computation functions (`_sum_nutrients`, `_scale_nutrients`, `_add_nutrients`) are domain logic |
| `recipe_template_integration/view_repository.py` | ⚠️ **Contains business logic** | Has duplicated `_sum_nutrients` function duplicated with nutrients calculation logic |
| `shopping/view_repository.py` | ⚠️ **Mixed concerns** | Delegates to `ShoppingListCalculator`, but still contains ingredient aggregation and source calculation logic within the view repository |

## Primary Candidates for Refactoring

### 1. **`eating_plan/view_repository.py`** (311 lines)
- Contains nutrient calculation logic (`_sum_nutrients`, `_scale_nutrients`, `_add_nutrients`)
- These helper functions (lines 268-307) represent domain logic that should live in a domain service
- Same pattern as what was fixed in cooking sessions

### 2. **`recipe_template_integration/view_repository.py`** (295 lines)
- Has duplicated `_sum_nutrients` function (lines 260-287)
- Nutrient calculation is repeated here instead of reusing from a shared domain service

### 3. **`shopping/view_repository.py`** (266 lines)
- The `_calculate_sources_map` method (lines 161-225) does significant business logic - calculating per-recipe contributions
- Though it delegates some logic to `ShoppingListCalculator`, the source mapping calculation is still embedded in the view repository

## Recommendation

The **nutrients calculation** appearing in multiple places (`eating_plan/view_repository.py` and `recipe_template_integration/view_repository.py`) is a clear candidate for extraction into a shared domain service (e.g., `NutrientService` or `ProductDomainService`).
