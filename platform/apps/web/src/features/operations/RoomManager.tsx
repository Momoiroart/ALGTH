import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { rpc, useOpsCopy, type OpsData } from './useOps';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;

/** Room approvals go through the audited admin RPC, never a direct table write. */
export function RoomManager({ data, run }: { data: OpsData; run: Run }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const roomCopy = auth.locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const room = data.rooms.find(row => row.id === roomId);
  const branches = [...new Set(['Samyan', 'Pinklao', 'Eakamai', ...data.rooms.map(row => row.branch).filter(Boolean)])] as string[];
  return <details className="ops-panel room-manager">
    <summary>{copy.rooms}</summary>
    <label className="ops-field">{roomCopy.manageRoom}<select value={roomId} onChange={event => { setRoomId(event.target.value); setError(''); }}>
      <option value="">{copy.addRoom}</option>
      {data.rooms.map(row => <option key={row.id} value={row.id}>{row.name}{row.branch ? ` · ${row.branch}` : ''}{row.allow_shared ? ` · ${roomCopy.sharedRoom}` : ''}</option>)}
    </select></label>
    <form key={roomId} className="ops-form-grid" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setError('');
      void run(async () => {
        const result = await rpc('save_room', { p_id: roomId || null, p_name: String(form.get('name') ?? '').trim(), p_branch: String(form.get('branch') ?? '').trim(), p_capacity: Number(form.get('capacity')), p_allow_shared: form.get('shared') === 'on' });
        if (result.error) setError(result.error.code === '23P01' ? roomCopy.sharingConflict : copy.saveError);
        return result;
      });
    }}>
      <label className="ops-field">{copy.roomName}<input name="name" required maxLength={60} defaultValue={room?.name ?? ''} /></label>
      <label className="ops-field">{copy.branch}<select name="branch" defaultValue={room?.branch ?? ''}><option value="">{roomCopy.unassigned}</option>{branches.map(branch => <option key={branch} value={branch}>{roomCopy.branchNames[`branch:${branch.toLowerCase()}`] ?? branch}</option>)}</select></label>
      <label className="ops-field">{copy.capacity}<input type="number" name="capacity" min={1} max={200} required defaultValue={room?.capacity ?? 8} /></label>
      <label className="ops-check"><input type="checkbox" name="shared" defaultChecked={room?.allow_shared === true} />{roomCopy.allowSharing}</label>
      <p className="ops-muted">{roomCopy.sharingHelp}</p>
      {error && <p role="alert" className="ops-flag">{error}</p>}
      <button type="submit">{room ? roomCopy.saveRoom : copy.addRoom}</button>
    </form>
  </details>;
}
