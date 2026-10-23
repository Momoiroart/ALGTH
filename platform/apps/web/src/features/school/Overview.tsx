import { Navigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { OperationsHome } from '../operations/OperationsHome';
import { useSharedAdminWorkspace } from '../operations/admin-v2/useAdminWorkspace';

/** Teacher/admin entry point; the shared shell still owns role routing. */
export function SchoolOverview({ admin = false }: { admin?: boolean }) {
  const workspace = useSharedAdminWorkspace(), { roles } = useAuth();
  // The new admin workspace lands on Today; the current workspace keeps this overview.
  if (admin && workspace.enabled && roles.includes('admin')) return <Navigate to="/admin/today" replace />;
  return <OperationsHome admin={admin} />;
}