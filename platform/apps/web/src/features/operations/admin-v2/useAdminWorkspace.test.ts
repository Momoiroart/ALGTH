import { dom, resetDom, removeDom } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it } from 'vitest';
import { AdminWorkspaceContext, useAdminWorkspace, useSharedAdminWorkspace } from './useAdminWorkspace';

let root: Root | undefined;
let workspace: ReturnType<typeof useAdminWorkspace>;
function Consumer({ name }: { name: string }) {
  const shared = useSharedAdminWorkspace();
  return createElement('span', null, `${name}:${shared.enabled};`);
}
function Shell({ userId, allowed }: { userId?: string; allowed: boolean }) {
  workspace = useAdminWorkspace(userId, allowed);
  return createElement(AdminWorkspaceContext.Provider, { value: workspace },
    createElement(Consumer, { name: 'navigation' }), createElement(Consumer, { name: 'operations' }));
}
async function render(userId: string | undefined, allowed = true) {
  if (!root) root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(Shell, { userId, allowed })); });
}
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

it('updates sibling navigation and content together when storage is blocked', async () => {
  Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
  await render('admin-a');
  expect(dom.document.body.textContent).toBe('navigation:true;operations:true;');
  await act(async () => workspace.setEnabled(false));
  expect(dom.document.body.textContent).toBe('navigation:false;operations:false;');
  await act(async () => workspace.toggle());
  expect(dom.document.body.textContent).toBe('navigation:true;operations:true;');
});

it('isolates accounts and disables the new look outside the admin workspace', async () => {
  await render('admin-a');
  await act(async () => workspace.toggle());
  expect(workspace.enabled).toBe(false);
  await render('admin-b');
  expect(workspace.enabled).toBe(true);
  await render('admin-a');
  expect(workspace.enabled).toBe(false);
  await render('admin-a', false);
  expect(workspace.enabled).toBe(false);
  await act(async () => workspace.setEnabled(true));
  expect(workspace.enabled).toBe(false);
  await render(undefined);
  expect(workspace.enabled).toBe(false);
});
