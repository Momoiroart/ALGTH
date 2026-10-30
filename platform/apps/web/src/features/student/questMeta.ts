/** The course and unit for the home quest line. Seeded unit titles carry their course, or a word of it, in front
 *  ("HKICO Scratch · การเคลื่อนที่และเวที", "POSN · Loops" in "POSN code tracing"; seed 20_learning.sql), so a leading
 *  part of the unit the course title already says is dropped and the course is said once (Relief 30 Oct 12:59). */
export function questMeta(course: string, unit: string): string {
  const said = ` ${course.trim()} `;
  const parts = unit.split(' · ').map(part => part.trim()).filter(Boolean);
  while (parts.length > 1 && said.includes(` ${parts[0]} `)) parts.shift();
  if (parts.length === 1 && said.includes(` ${parts[0]} `)) parts.shift();
  return [course.trim(), ...parts].filter(Boolean).join(' · ');
}