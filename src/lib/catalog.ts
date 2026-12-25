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

export type RouteStage = {
  title: string;
  description: string;
  /** Practice outside the catalog that supports the stage. */
  extra?: { href: string; label: string };
};

const MAIN_ROUTE_STAGES: Array<RouteStage & { topicCodes: string[] }> = [
  {
    title: "Escuchar y contar",
    description: "Siente el pulso, distingue si el sonido sube o baja y nombra las notas.",
    topicCodes: ["pulse-and-silence", "height-and-direction", "natural-notes"],
    extra: { href: "/rhythm", label: "Toca el pulso con el dedo" },
  },
  {
    title: "Leer",
    description: "Lleva esas notas y duraciones al pentagrama.",
    topicCodes: ["first-treble-reading", "first-rhythm-reading", "eighths-and-meter", "short-reading-with-rhythm", "first-solfege-review"],
  },
  {
    title: "Intervalos y escalas",
    description: "Reconoce distancias entre sonidos y descubre cómo se forma una escala.",
    topicCodes: ["first-listening-intervals", "read-and-listen-intervals", "tones-and-semitones", "first-major-scale", "thirds-and-fourths", "g-and-f-major", "second-solfege-review"],
  },
  {
    title: "Acordes",
    description: "Junta tres notas, reconoce cómo suenan y sigue una progresión sencilla.",
    topicCodes: ["first-major-chord", "major-or-minor-by-ear", "three-chords-of-a-key", "final-piece"],
  },
];

/**
 * Groups the main route in stages. Other sections stay as one untitled group,
 * and topics without a stage go last so new content is never hidden.
 */
export function groupTopicsByStage<T extends { code: string }>(sectionCode: string, topics: T[]) {
  if (sectionCode !== MAIN_ROUTE_CODE) return [{ stage: null, topics }];

  const staged = new Set(MAIN_ROUTE_STAGES.flatMap((stage) => stage.topicCodes));
  const groups: Array<{ stage: RouteStage | null; topics: T[] }> = MAIN_ROUTE_STAGES.map((stage, index) => ({
    stage: { title: `Etapa ${index + 1}: ${stage.title}`, description: stage.description, extra: stage.extra },
    topics: topics.filter((topic) => stage.topicCodes.includes(topic.code)),
  }));
  groups.push({
    stage: { title: "Más temas", description: "Otros temas de esta ruta." },
    topics: topics.filter((topic) => !staged.has(topic.code)),
  });
  return groups.filter((group) => group.topics.length > 0);
}
