import {openLesson,closePanels,showCode,resetReplay,openPanel} from './workbench-helpers.js';
import { test, expect } from '@playwright/test';

test('production build serves local Python assets and executes inside the lesson without a CDN', async ({ page, request, baseURL }) => {
  const errors = [];
  const external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (!request.url().startsWith(baseURL)) external.push(request.url()); });
  for (const name of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
    const response = await request.get(`/python/${name}`);
    expect(response.ok(), name).toBe(true);
    expect(response.headers()['content-type'], name).not.toContain('text/html');
  }
  await page.goto('/lesson?id=hello-robot');
  await expect(page.getByRole('region', { name: 'Lesson code workspace', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Python code editor' }).fill('import math\nprint(math.factorial(5))\nprint_data("Production ready")');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByText('Run finished', { exact: true })).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole('region', { name: 'Python output', exact: true })).toHaveText('120');
  await openPanel(page,'Results');
  await expect(page.getByRole('region',{name:'Final robot result',exact:true})).toContainText('Production ready');
  await closePanels(page);
  const playground = page.getByRole('region', { name: 'Robot playground', exact: true });
  await expect(playground.getByRole('button',{name:'Watch run',exact:true})).toBeVisible();
  await playground.getByText('Inspect robot',{exact:true}).click();
  await expect(playground.getByRole('region', { name: 'Replay state' })).toContainText('Production ready');
  await expect(page).toHaveURL(/\/lesson\?id=hello-robot$/);
  expect(errors).toEqual([]);
  await openPanel(page,'Inputs');await expect(page.getByRole('radio', { name: 'Web simulator', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'Real robot', exact: true }).check();await closePanels(page);
  await expect(page.getByRole('region', { name: 'Robot upload guide', exact: true })).toContainText('Not uploaded');
  await expect(page.getByRole('textbox', { name: 'Python code editor' })).toContainText('Production ready');
  expect(external).toEqual([]);
});
