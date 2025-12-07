You are tasked with generating UI implementation prompts from a template by filling it with relevant project documentation. This is a systematic process that will create structured prompts for frontend development work.

Here are the feature variables you'll be working with:

<feature>
{{feature}}
</feature>

Your task is to:

1. Take the prompt template located at `.prompts/spec-driven/ui/ui-4-detailed-plan.md`
2. Fill this template with relevant documentation for the specified feature
3. Generate individual prompt files for each view/component described in the UI documentation

## Documentation Structure

The primary document you'll work with is:

- **Main UI Document**: `docs/tasks/{{feature}}/{{feature}}-ui.md`

Supporting documents in the `docs/tasks/{{feature}}/` directory include:

- **View descriptions**: Various view specification files
- **Product Requirements Document (PRD)**: Contains user stories and requirements
- **API Endpoints**: `docs/tasks/{{feature}}/{{feature}}-api.md`
- **Implementation files**: Located in `backend/src/features/{{feature}}/`
- **Type definitions**: `frontend/src/api/gen/types.gen.ts`
- **Technology stack**: `tech-stack.md`

## Instructions

Before creating the prompts, work through the following systematic analysis in <documentation_analysis> tags inside your thinking block. It's OK for this section to be quite long.

1. **Template Structure Analysis**: Quote the key sections from the prompt template at `.prompts/spec-driven/ui/ui-4-detailed-plan.md` and identify each placeholder that needs to be filled with information (e.g., {{feature_name}}, {{api_endpoints}}, etc.)

2. **View/Component Identification**: Read through the main UI document `docs/tasks/{{feature}}/{{feature}}-ui.md` and create a numbered list of every view, component, or UI section mentioned that would need its own implementation prompt

3. **Supporting Documentation Inventory**: List out what supporting documentation is actually available for this feature by examining the content, including:
   - Quote relevant user stories from the PRD
   - List the API endpoints from the API document
   - Note key type definitions that will be needed
   - Identify any special technical constraints

4. **Implementation Planning**: For each view/component identified in step 2, determine:
   - The implementation order (which should be built first, second, etc.)
   - The specific filename following the naming convention
   - What specific information from the supporting docs applies to that view

After your analysis, create the directory structure and individual prompt files following this naming convention:

```
docs/tasks/{{feature}}/view-prompts/{implementation_order_number}-{{feature}}-{view-name}-prompt.md
```

Where:

- `implementation_order_number` is a sequential number indicating the order of implementation
- `{view-name}` is the specific name of the view/component from the UI document

## Requirements

1. **Comprehensive Coverage**: Create a prompt for each relevant view/part identified in the UI document
2. **Template Fidelity**: Ensure all template placeholders are filled with appropriate information from the documentation
3. **Consistency**: Use consistent formatting and structure across all generated prompts
4. **Completeness**: Include all relevant context from the supporting documents (API specs, types, user stories, etc.)
5. **Organization**: Follow the specified directory structure and naming convention exactly

## Output Format

For each prompt file you create, structure it as a complete, self-contained prompt that a developer could use to implement that specific view/component. The prompt should include:

- Clear implementation requirements
- Relevant API endpoints and data types
- User stories and acceptance criteria
- Technical constraints and guidelines
- Any view-specific considerations

Begin your systematic analysis now. Your final output should consist only of the directory structure and the complete prompt files, and should not duplicate or rehash any of the analysis work you did in the thinking block.
