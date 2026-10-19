export function chosenDateBookingUrl(classId: string): string {
  return `/admin/calendar?class=${encodeURIComponent(classId)}&booking=chosen-dates`;
}
