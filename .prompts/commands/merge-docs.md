You will be provided with a query and multiple response variants that attempt to answer that query. Your task is to create a comprehensive integrated document that combines the best elements from all variants while ensuring no important information is lost.

<query>
{{QUERY}}
</query>

<response_variants>
{{RESPONSE_VARIANTS}}
</response_variants>

Your goal is to produce an integrated document that:

- Contains the best parts and most complete information from all response variants
- Includes information that may be present in some variants but missing in others
- Resolves contradictions by selecting the most accurate or well-supported option
- Ensures that someone reading only your integrated document would not miss any important details from the original variants

Before writing your final integrated document, use the scratchpad below to analyze the variants:

<scratchpad>
In this space, you should:
1. Identify the key information points covered across all variants
2. Note where variants complement each other (one has info the other lacks)
3. Identify any contradictions or inconsistencies between variants
4. Determine which information appears most reliable or well-supported for contradictory points
5. Plan how to structure the integrated document to include all important information
</scratchpad>

After your analysis, provide your response in two parts:

First, write the integrated document that combines all the best information from the variants. This should be a complete, coherent response to the original query that incorporates the most valuable elements from each variant.

Second, provide an assessment section that explains:

- What contradictions or inconsistencies existed between the variants
- What choices you made when resolving these contradictions
- Your reasoning for why you selected certain information over alternatives
- Confirmation that all important details from the original variants have been preserved

Format your final response as follows:

<integrated_document>
[Your comprehensive integrated response here]
</integrated_document>

<assessment>
[Your analysis of contradictions, choices made, and reasoning here]
</assessment>

Your final output should consist only of the integrated document and assessment sections. The integrated document should be complete enough that a reader would not need to consult the original variants to understand any aspect of the response to the query.
