export const MAIN_ROUTE_CODE = "solfege-foundations";

// These sections still hold copies of the "basic" topics. They stay reachable
// by URL, but are not offered until they have content of their own.
const DUPLICATED_SECTION_CODES = new Set(["intermediate", "advanced"]);

/** Sections offered to students, with the main route first. */
export function visibleSections<T extends { code: string }>(sections: T[]) {
  return sections
    .filter((section) => !DUPLICATED_SECTION_CODES.has(section.code))
    .sort((left, right) => Number(right.code === MAIN_ROUTE_CODE) - Number(left.code === MAIN_ROUTE_CODE));
}
