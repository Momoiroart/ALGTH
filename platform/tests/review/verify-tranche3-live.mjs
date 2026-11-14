import { chromium } from '@playwright/test';

const BASE_URL = process.env.GATE_URL || 'http://127.0.0.1:5176';

async function runLiveVerification() {
  const browser = await chromium.launch({ headless: true });
  const results = {
    student: { passed: false, checks: [] },
    parent: { passed: false, checks: [] },
    teacher: { passed: false, checks: [] },
    admin: { passed: false, checks: [] },
  };

  try {
    // 1. Student Test
    console.log('--- 1. Testing Student Role (demo.student.ready) ---');
    const studentContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const studentPage = await studentContext.newPage();
    const studentErrors = [];
    studentPage.on('pageerror', e => studentErrors.push(String(e)));

    await studentPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    const journeyBtn = studentPage.locator('[data-journey-sign-in]');
    if (await journeyBtn.isVisible()) await journeyBtn.click();
    await studentPage.locator('#login-identifier').fill('demo.student.ready');
    await studentPage.locator('#login-password').fill('LocalDemo!2026');
    await studentPage.locator('.auth-primary').click();

    await studentPage.waitForURL('**/learn', { timeout: 10000 });
    results.student.checks.push('Student login reached /learn');

    // Navigate to HKICO lesson by database UUID
    const lessonUuid = process.env.GATE_LESSON_UUID || 'f1600000-0000-4000-8000-000000000101';
    await studentPage.goto(`${BASE_URL}/learn/lesson/${lessonUuid}`, { waitUntil: 'networkidle' });
    await studentPage.waitForTimeout(3000);
    results.student.checks.push(`Navigated to ${studentPage.url()}`);

    const practiceSection = studentPage.locator('section[aria-label="Optional practice"], section[aria-label="แบบฝึกเสริม"]');
    const practiceCount = await practiceSection.count();
    if (practiceCount > 0) {
      results.student.checks.push('PracticeEntry section mounted');
      const practiceText = await practiceSection.innerText();
      results.student.checks.push(`Practice text snippet: ${practiceText.slice(0, 100)}...`);
      results.student.checks.push(`Has authored disclaimer: ${practiceText.includes('ตัวอย่าง') || practiceText.includes('Authored')}`);
      results.student.checks.push(`Mentions no XP: ${practiceText.includes('ไม่ให้ XP') || practiceText.includes('no XP')}`);

      const disclosureBtn = practiceSection.locator('button');
      results.student.checks.push(`Disclosure button text: ${await disclosureBtn.innerText()}`);
      await disclosureBtn.click();
      await studentPage.waitForTimeout(1500);

      const runner = studentPage.locator('.hkico-exam-runner');
      const runnerVisible = await runner.isVisible();
      results.student.checks.push(`HkicoExamRunner rendered: ${runnerVisible}`);

      if (runnerVisible) {
        const topBarText = await runner.locator('.contextual-stepper-topbar').innerText();
        results.student.checks.push(`Top bar text snippet: ${topBarText.slice(0, 80)}...`);
        results.student.checks.push(`Top bar shows practice / no-XP: ${topBarText.includes('ไม่ให้ XP') || topBarText.includes('No XP')}`);
      }
    } else {
      results.student.checks.push('PracticeEntry section not found');
    }

    const pystepsPlayer = studentPage.locator('.py-player.trace-player');
    const pystepsCount = await pystepsPlayer.count();
    results.student.checks.push(`PyStepsPlayer assessed player present: ${pystepsCount > 0}`);
    results.student.passed = studentErrors.length === 0 && practiceCount > 0 && pystepsCount > 0;
    await studentContext.close();

    // 2. Parent Test
    console.log('--- 2. Testing Parent Role (demo.parent.a@example.test) ---');
    const parentContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const parentPage = await parentContext.newPage();
    const parentErrors = [];
    parentPage.on('pageerror', e => parentErrors.push(String(e)));

    await parentPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    if (await parentPage.locator('[data-journey-sign-in]').isVisible()) {
      await parentPage.locator('[data-journey-sign-in]').click();
    }
    await parentPage.locator('.auth-kind button').nth(1).click();
    await parentPage.locator('#login-identifier').fill('demo.parent.a@example.test');
    await parentPage.locator('#login-password').fill('LocalDemo!2026');
    await parentPage.locator('.auth-primary').click();

    await parentPage.waitForURL('**/family', { timeout: 10000 });
    results.parent.checks.push('Parent login reached /family');
    results.parent.passed = parentErrors.length === 0;
    await parentContext.close();

    // 3. Teacher Test
    console.log('--- 3. Testing Teacher Role (demo.teacher.a@example.test) ---');
    const teacherContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const teacherPage = await teacherContext.newPage();
    const teacherErrors = [];
    teacherPage.on('pageerror', e => teacherErrors.push(String(e)));

    await teacherPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    if (await teacherPage.locator('[data-journey-sign-in]').isVisible()) {
      await teacherPage.locator('[data-journey-sign-in]').click();
    }
    await teacherPage.locator('.auth-kind button').nth(1).click();
    await teacherPage.locator('#login-identifier').fill('demo.teacher.a@example.test');
    await teacherPage.locator('#login-password').fill('LocalDemo!2026');
    await teacherPage.locator('.auth-primary').click();

    await teacherPage.waitForURL('**/teach**', { timeout: 10000 });
    results.teacher.checks.push(`Teacher login reached ${teacherPage.url()}`);
    await teacherPage.goto(`${BASE_URL}/teach/logs`, { waitUntil: 'networkidle' });
    results.teacher.checks.push(`New attendance studio mounted on teacher route: ${await teacherPage.locator('.teacher-studio-attendance').count() > 0}`);
    results.teacher.passed = teacherErrors.length === 0; // Login smoke only; does not certify attendance integration.
    await teacherContext.close();

    // 4. Admin Test
    console.log('--- 4. Testing Admin Role (demo.admin.a@example.test) ---');
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminContext.newPage();
    const adminErrors = [];
    adminPage.on('pageerror', e => adminErrors.push(String(e)));

    await adminPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    if (await adminPage.locator('[data-journey-sign-in]').isVisible()) {
      await adminPage.locator('[data-journey-sign-in]').click();
    }
    await adminPage.locator('.auth-kind button').nth(1).click();
    await adminPage.locator('#login-identifier').fill('demo.admin.a@example.test');
    await adminPage.locator('#login-password').fill('LocalDemo!2026');
    await adminPage.locator('.auth-primary').click();

    await adminPage.waitForURL('**/admin/**', { timeout: 10000 });
    results.admin.checks.push(`Admin login reached ${adminPage.url()}`);

    // Check calendar tab and batch operations dialog
    await adminPage.goto(`${BASE_URL}/admin/calendar`, { waitUntil: 'networkidle' });
    await adminPage.waitForTimeout(2000);
    results.admin.checks.push(`Navigated to ${adminPage.url()}`);

    // Look for Batch Operations button
    const batchBtn = adminPage.locator('button.admin-calendar-batch-btn');
    const batchBtnCount = await batchBtn.count();
    results.admin.checks.push(`admin-calendar-batch-btn found: ${batchBtnCount > 0}`);
    if (batchBtnCount > 0) {
      await batchBtn.click();
      await adminPage.waitForTimeout(1000);
      const dialog = adminPage.locator('.batch-ops-dialog');
      const dialogVisible = await dialog.isVisible();
      results.admin.checks.push(`Batch operations dialog visible: ${dialogVisible}`);
      if (dialogVisible) {
        const dialogText = await dialog.innerText();
        results.admin.checks.push(`Local unlock absent: ${!dialogText.includes('ปลดล็อกเฉพาะอุปกรณ์') && !dialogText.includes('Unlock session locally')}`);
        results.admin.checks.push(`Unavailable audit notice present: ${dialogText.includes('ยังไม่มีบริการ') || dialogText.includes('Server audit log RPC') || dialogText.includes('unavailable') || dialogText.includes('ไม่สามารถ')}`);
      }
    }

    // Check admin pay page
    await adminPage.goto(`${BASE_URL}/admin/pay`, { waitUntil: 'networkidle' });
    await adminPage.waitForTimeout(2000);
    results.admin.checks.push(`Navigated to ${adminPage.url()}`);

    results.admin.checks.push(`PayrollPreview on current admin pay variant: ${await adminPage.locator('.payroll-preview').count() > 0}`);
    results.admin.passed = adminErrors.length === 0 && batchBtnCount > 0; // Route smoke only; not persistence/financial acceptance.
    await adminContext.close();

  } finally {
    await browser.close();
  }

  console.log('\n=== Verification Summary ===');
  console.log(JSON.stringify(results, null, 2));
}

runLiveVerification().catch(err => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
