/** The course and unit for the home quest line. Seeded unit titles carry their course, or a word of it, in front
 *  ("HKICO Scratch · การเคลื่อนที่และเวที", "POSN · Loops" in "POSN code tracing"; seed 20_learning.sql), so a leading
 *  part of the unit the course title already says is dropped and the course is said once (Relief 30 Oct 12:59). */
export function questMeta(course: string, unit: string, lesson = ''): string {
  const said = ` ${course.trim()} `;
  // Part 2 fix pass 5: a unit part the lesson's own title already says ("Module 1 · Light the camp" under "Lesson 1 · Light
  // the camp") is dropped too, so the lesson's name is said once on the card.
  const named = new Set(lesson.split(' · ').map(part => part.trim()).filter(Boolean).slice(1));
  const parts = unit.split(' · ').map(part => part.trim()).filter(part => part && !named.has(part));
  while (parts.length > 1 && said.includes(` ${parts[0]} `)) parts.shift();
  if (parts.length === 1 && said.includes(` ${parts[0]} `)) parts.shift();
  return [course.trim(), ...parts].filter(Boolean).join(' · ');
}