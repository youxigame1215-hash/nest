const assert = require('node:assert/strict');
const { join } = require('node:path');
const { buffer } = require('node:stream/consumers');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const dist = join(__dirname, '..', 'dist');
const viewport = { width: 320, height: 640 };
const control = (page, action) => page.locator(`[data-c="${action}"]`);
const section = (page, id) => page.locator(`details.lesson[data-id="${id}"]`);

async function visibleText(locator, expected) {
  await locator.filter({ hasText: expected }).waitFor();
}

async function openCard(page, card) {
  const row = section(page, card.point.slice(0, 5));
  if (await row.getAttribute('open') === null) await row.locator('summary').click();
  await control(page, `card:${card.index}`).click();
}

async function openPreview(page) {
  await page.goto(pathToFileURL(join(dist, 'preview.html')).href);
  await control(page, 'book:0').click();
}

async function exportProgress(page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    control(page, 'export').click(),
  ]);
  assert.match(download.suggestedFilename(), /^NEST-.+\.json$/);
  return JSON.parse(await buffer(await download.createReadStream()));
}

async function preview(page) {
  await openPreview(page);
  const ids = await page.locator('details.lesson').evaluateAll(rows => rows.map(row => row.dataset.id.slice(0, 2)));
  assert.deepEqual([...new Set(ids)], ['01', '02', '03', '04', '05']);
  assert.ok(await page.locator('main').evaluate(main => main.scrollWidth <= main.clientWidth + 1));

  const sample = await page.evaluate(() => {
    const book = books[0];
    const cards = book.cards.map((card, index) => ({ ...card, index }));
    const third = cards.find(card => card.id === 'D08' && card.point.startsWith('03-02'));
    const fourth = cards.find(card => card.point.startsWith('04') && card.blocks.some(block => block.states));
    return {
      book: book.key,
      third,
      fourth,
      linked: book.questions.filter(question => question.links.includes(third.id)),
      legacy: book.questions.filter(question => question.point.startsWith('03-02')),
      fourthQuestions: book.questions.filter(question => question.links.includes(fourth.id)),
    };
  });
  assert.equal(sample.linked.length, 3);
  assert.equal(sample.legacy.length, 9);
  assert.ok(sample.legacy.every(q => q.options.length ? Number.isInteger(q.gradeKey) && q.explanation : q.reference));
  assert.ok(sample.legacy.some(question => question.options.length > 1));

  const fifthCard = await page.evaluate(() => {
    const index = books[0].cards.findIndex(card => card.id === 'C5-stations');
    return { point: books[0].cards[index].point, index };
  });
  await openCard(page, fifthCard);
  await control(page, 'flip').click();
  await page.locator('article img').evaluate(img => img.decode());
  await control(page, 'detail').click();
  const crop = page.locator('.zoom img');
  await crop.evaluate(img => img.decode());
  assert.deepEqual(await crop.evaluate(img => [img.naturalWidth, img.naturalHeight]), [374, 488]);
  await page.locator('.zoom [data-c="back"]').click();
  await control(page, 'toc').click();

  await openCard(page, sample.third);
  await control(page, 'flip').click();
  await visibleText(page.locator('#questionCount'), '1 / 3');
  assert.ok(await control(page, 'submit').isDisabled());
  await control(page, 'pick:0').click();
  await control(page, 'submit').click();
  await visibleText(page.getByRole('status'), '回答正确');
  await control(page, 'numbers').click();
  assert.match(await control(page, 'jump:0').getAttribute('aria-label'), /已作答/);
  assert.match(await control(page, 'jump:1').getAttribute('aria-label'), /未作答/);
  await control(page, 'jump:2').click();
  await visibleText(page.locator('#questionCount'), '3 / 3');
  await control(page, 'toc').click();

  await openCard(page, sample.fourth);
  const states = page.locator('.states');
  const firstState = states.locator('[data-c="state:0"]');
  const secondState = states.locator('[data-c="state:1"]');
  assert.equal(await firstState.getAttribute('aria-pressed'), 'true');
  const stateContent = states.locator('[aria-live]');
  const before = await stateContent.innerHTML();
  await secondState.click();
  assert.equal(await firstState.getAttribute('aria-pressed'), 'false');
  assert.equal(await secondState.getAttribute('aria-pressed'), 'true');
  assert.notEqual(await stateContent.innerHTML(), before);

  const gradedIndex = sample.fourthQuestions.findIndex(question => Number.isInteger(question.gradeKey));
  assert.ok(gradedIndex >= 0, 'Chapter 4 needs a gradable question linked to its states card');
  const question = sample.fourthQuestions[gradedIndex];
  const wrong = (question.gradeKey + 1) % question.options.length;
  await control(page, 'flip').click();
  if (gradedIndex > 0) {
    await control(page, 'numbers').click();
    await control(page, `jump:${gradedIndex}`).click();
  }
  assert.ok(await control(page, 'submit').isDisabled());
  await control(page, `pick:${wrong}`).click();
  await control(page, 'submit').click();
  await visibleText(page.getByRole('status'), '回答有误');
  await control(page, 'retry').click();
  await control(page, `pick:${question.gradeKey}`).click();
  await control(page, 'submit').click();
  await visibleText(page.getByRole('status'), '已订正');
  await control(page, 'toc').click();

  await control(page, 'review:all').click();
  for (const chapter of ['01', '02', '03', '04', '05']) {
    const points = page.locator(`input[data-point^="${chapter}"]`);
    assert.ok(await points.count(), `Chapter ${chapter} has practice points`);
    assert.ok(await points.evaluateAll(inputs => inputs.every(input => input.checked)));
  }
  await control(page, 'selectChap:03').click();
  assert.ok(await page.locator('input[data-point^="03"]').evaluateAll(inputs => inputs.every(input => !input.checked)));
  assert.ok(await page.locator('input[data-point^="04"]').evaluateAll(inputs => inputs.every(input => input.checked)));
  await control(page, 'selectChap:03').click();
  assert.ok(await page.locator('input[data-point^="03"]').evaluateAll(inputs => inputs.every(input => input.checked)));
  await control(page, 'size:3').click();
  await page.locator('#random').uncheck();
  await control(page, 'start').click();
  await visibleText(page.locator('#questionCount'), '1 / 3');
  for (let i = 0; i < 3; i++) await control(page, 'nextQ').click();
  await visibleText(page.locator('main h2'), '作答 0 / 3 题');
  await control(page, 'toc').click();

  await control(page, 'backup').click();
  const exported = await exportProgress(page);
  assert.equal(exported.format, 'NEST.study');
  assert.equal(exported.version, 1);
  assert.equal(exported.book, sample.book);
  assert.equal(exported.progress.draft[sample.linked[0].id], 0);
  assert.deepEqual(exported.progress.grades[question.id], { first: wrong, last: question.gradeKey, count: 2 });

  await openPreview(page);
  assert.equal(await control(page, 'resume').count(), 0);
  await control(page, 'backup').click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    control(page, 'import').click(),
  ]);
  await chooser.setFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)) });
  await visibleText(page.locator('#importNote'), '合并预览');
  await control(page, 'merge').click();
  await visibleText(page.locator('#importNote'), '进度已合并');
  assert.deepEqual((await exportProgress(page)).progress, exported.progress);
  console.log('PASS public preview: chapters, three linked legacy questions, states, grading, and progress backup');
}

async function guest(page) {
  const url = 'http://127.0.0.1:19731/';
  await page.route(url, route => route.fulfill({ path: join(dist, 'index.html'), contentType: 'text/html; charset=utf-8' }));
  await page.goto(url);
  await page.locator('[data-a="guest"]').click();
  await page.locator('nav [data-a="tab:1"]').click();
  await control(page, 'agenda').click();
  await page.locator('#agendaList [data-a="add:task"]').click();
  await page.locator('#planner input[name="title"]').fill('测试日程');
  await page.locator('#sheet [data-a="close"]').click();
  await page.locator('#agendaList').waitFor();
  await page.locator('#sheet [data-a="close"]').click();
  await page.locator('#shade').waitFor({ state: 'hidden' });
  assert.ok(await control(page, 'agenda').evaluate(button => button.getRootNode().activeElement === button));
  await control(page, 'book:0').click();
  await section(page, '03-02').locator('summary').click();
  await section(page, '03-02').locator('[data-c^="card:"]').first().click();
  await control(page, 'toc').click();
  await control(page, 'resume').waitFor();
  await page.reload();
  await page.locator('[data-a="guest"]').click();
  await page.locator('nav [data-a="tab:1"]').click();
  await control(page, 'book:0').click();
  assert.equal(await control(page, 'resume').count(), 0);
  console.log('PASS public guest agenda and reload');
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform==='win32'?join(process.env.ProgramFiles || 'C:/Program Files','Google','Chrome','Application','chrome.exe'):undefined) });
  try {
    const errors = [];
    for (const test of [preview, guest]) {
      const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
      page.setDefaultTimeout(6000);
      page.on('pageerror', error => errors.push(error.message));
      await test(page);
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
