import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { RoomManager } from './RoomManager';
import { schoolRooms } from './roomCatalog';
import type { OpsData } from './useOps';
import { roomCatalogCopy } from '../../i18n/roomCatalog';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
vi.mock('./useOps', () => ({ rpc: vi.fn(), useOpsCopy: () => ({ rooms: 'Rooms', branch: 'Branch', capacity: 'Capacity', addRoom: 'Add room' }) }));

it('offers only the 18 fixed rooms, including off and missing rooms', () => {
  const html = renderToStaticMarkup(createElement(RoomManager, {
    data: { rooms: [{ id: 'sy', name: 'SY1', branch: 'Samyan', active: false }, { id: 'legacy', name: 'Old room', active: false }] } as unknown as OpsData,
    run: async () => true,
  }));
  expect(html.match(/<option /g)).toHaveLength(18);
  expect(html).toContain('SY1 · Samyan · Off');
  expect(html).toContain('Z8 · Online · Not set up yet');
  expect(html).not.toContain('Old room');
  expect(html).not.toContain('name="branch"');
  expect(html).not.toContain('name="name"');
  expect(html).toContain('name="active"');
});

it('keeps the catalog unique and both translations intact', () => {
  expect(new Set(schoolRooms.map(row => row.name)).size).toBe(18);
  expect(schoolRooms.filter(row => row.branch === 'Online')).toHaveLength(8);
  for (const copy of Object.values(roomCatalogCopy))
    for (const value of Object.values(copy)) expect(value).not.toMatch(/[?\uFFFD]/);
});
