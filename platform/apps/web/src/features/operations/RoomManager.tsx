import { roomColour } from './roomColours';
import { RoomColour } from './RoomColour';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { rpc, useOpsCopy, type OpsData } from './useOps';
import { schoolRooms } from './roomCatalog';
import { roomCatalogCopy } from '../../i18n/roomCatalog';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;

/** Room approvals go through the audited admin RPC, never a direct table write. */
export function RoomManager({ data, run }: { data: OpsData; run: Run }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const roomCopy = auth.locale === 'en' ? denseCalendarEn : denseCalendarTh;
  const [roomName, setRoomName] = useState<string>(schoolRooms[0].name);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const catalogCopy = roomCatalogCopy[auth.locale === 'en' ? 'en' : 'th'];
  const selected = schoolRooms.find(row => row.name === roomName)!;
  const room = data.rooms.find(row => row.name === roomName);
  return <details id="rooms" className="ops-panel room-manager">
    <summary>{copy.rooms}</summary>
    <label className="ops-field">{roomCopy.manageRoom}<select value={roomName} disabled={saving} onChange={event => { setRoomName(event.target.value); setError(''); }}>
      {schoolRooms.map(row => {
        const saved = data.rooms.find(item => item.name === row.name);
        return <option key={row.name} value={row.name}>{row.name} · {roomCopy.branchNames[`branch:${row.branch.toLowerCase()}`] ?? row.branch}{!saved ? ` · ${catalogCopy.missing}` : saved.active === false ? ` · ${catalogCopy.inactive}` : ''}</option>;
      })}
    </select></label>
    <form key={roomName} className="ops-form-grid" onSubmit={async event => {
      event.preventDefault();
      if (saving) return;
      const form = new FormData(event.currentTarget);
      setError(''); setSaving(true);
      try { await run(async () => {
        const result = await rpc('save_room_with_colour', { p_id: room?.id ?? null, p_name: selected.name, p_branch: selected.branch, p_capacity: Number(form.get('capacity')), p_allow_shared: form.get('shared') === 'on', p_active: form.get('active') === 'on', p_colour: String(form.get('colour')) });
        if (result.error) setError(result.error.code === '23P01' ? roomCopy.sharingConflict : copy.saveError);
        return result;
      }, catalogCopy.saved); } finally { setSaving(false); }
    }}>
      <p>{copy.branch}: {roomCopy.branchNames[`branch:${selected.branch.toLowerCase()}`] ?? selected.branch}</p>
      <label className="ops-field room-colour-control">{auth.locale === 'en' ? 'Room colour' : 'สีประจำห้องเรียน'}<input type="color" name="colour" defaultValue={roomColour(room ?? selected)} required /></label>
      <p>{auth.locale === 'en' ? 'Current calendar label:' : 'ป้ายห้องในปฏิทินปัจจุบัน:'} <RoomColour room={room ?? selected}/></p>
      <label className="ops-field">{copy.capacity}<input type="number" name="capacity" min={1} max={200} required defaultValue={room?.capacity ?? 8} /></label>
      <label className="ops-check"><input type="checkbox" name="active" defaultChecked={room?.active !== false} />{catalogCopy.active}</label>
      <p className="ops-muted">{catalogCopy.help}</p>
      <label className="ops-check"><input type="checkbox" name="shared" defaultChecked={room?.allow_shared === true} />{roomCopy.allowSharing}</label>
      <p className="ops-muted">{roomCopy.sharingHelp}</p>
      {error && <p role="alert" className="ops-flag">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? catalogCopy.saving : room ? roomCopy.saveRoom : copy.addRoom}</button>
    </form>
  </details>;
}
