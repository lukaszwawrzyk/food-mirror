import { describe, expect, it } from "vitest";

import { mergePlannerSearch, parsePlannerSearch } from "./searchParams";

describe("planner search params", () => {
  it("parses valid planner search state", () => {
    expect(
      parsePlannerSearch({
        from_date: "2024-04-08",
        to_date: "2024-04-14",
        ignored: "value",
      })
    ).toEqual({
      from_date: "2024-04-08",
      to_date: "2024-04-14",
    });
  });

  it("sanitises invalid values", () => {
    expect(parsePlannerSearch({ from_date: "not-a-date" })).toEqual({
      from_date: null,
      to_date: null,
    });
    expect(parsePlannerSearch({})).toEqual({
      from_date: null,
      to_date: null,
    });
  });

  it("merges updates with existing state", () => {
    const current = {
      from_date: "2024-04-08",
      to_date: "2024-04-14",
    } as const;
    expect(mergePlannerSearch(current, { to_date: "2024-04-21" })).toEqual({
      from_date: "2024-04-08",
      to_date: "2024-04-21",
    });
    expect(mergePlannerSearch(current, {})).toEqual(current);
    expect(mergePlannerSearch(current, { from_date: null })).toEqual({
      from_date: "2024-04-08",
      to_date: "2024-04-14",
    });
  });
});
