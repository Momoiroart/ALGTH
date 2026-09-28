import { OperationsHome } from '../operations/OperationsHome';

/** Teacher/admin entry point; the shared shell still owns role routing. */
export function SchoolOverview({ admin = false }: { admin?: boolean }) {
  return <OperationsHome admin={admin} />;
}