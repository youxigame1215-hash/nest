const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const folder = join(__dirname, '..');
const css = readFileSync(join(folder, 'study.css'), 'utf8');
const chrome = join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe');
const control = (container, action) => container.locator(`[data-c="${action}"]`);
const lesson = page => page.locator('details.lesson[data-id="01-01"]');
const point = '01-01-01';
const cardId = 'CARD-1';

const questions = [
  { id: 'Q-1', prompt: '需要订正的测试题', gradeKey: 1, explanation: '测试解析说明为何应选乙。' },
  { id: 'Q-2', prompt: '首答正确的测试题', gradeKey: 0, explanation: '测试解析说明为何应选甲。' },
  { id: 'Q-3', prompt: '没有标答的测试题' },
].map(question => ({
  point,
  links: [cardId],
  material: '测试材料',
  options: ['测试选项甲', '测试选项乙'],
  images: [],
  fit: '测试配套',
  source: '测试出处',
  ...question,
}));

const book = {
  key: 'grading-test',
  title: '判分测试教材',
  section: '测试单元',
  source: '测试来源',
  volume: '测试册',
  topic: '测试专题',
  cover: '<p>测试封面</p>',
  chapterTitles: ['测试第一章'],
  sections: [['01-01', '第一节', '测试第一章第一节']],
  points: { [point]: '测试考点' },
  cards: [{
    id: cardId,
    point,
    title: '测试知识卡',
    ask: '测试设问',
    summary: '测试概要',
    source: '测试资料',
    pages: '第 1 页',
    blocks: [{ text: '测试阅读内容' }],
  }],
  questions,
};

async function textIs(locator, expected) {
  await locator.filter({ hasText: expected }).waitFor({ state: 'visible' });
}

async function mount(page) {
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><div id="study" style="position:relative;height:100dvh"></div></body>');
  await page.addScriptTag({ path: join(folder, 'study.js') });
  await page.evaluate(({ book, css }) => {
    window.testProgress = null;
    mountStudy(document.querySelector('#study'), {
      read: () => structuredClone(window.testProgress),
      write: (_key, state) => { window.testProgress = structuredClone(state); },
      clock: () => '09:00',
      label: '测试进度',
    }, [book], css);
  }, { book, css });
  await control(page, 'book:0').click();
}

async function startReview(page, action) {
  await action.click();
  await control(page, 'size:Infinity').click();
  await page.locator('#random').uncheck();
  await textIs(control(page, 'start'), '开始复习 · 3 题');
  await control(page, 'start').click();
}

async function answerAndCorrect(page) {
  const result = page.locator('article .result');
  const submit = control(page, 'submit');
  await textIs(page.locator('article strong'), questions[0].prompt);
  assert.ok(await submit.isDisabled());
  await control(page, 'pick:0').click();
  assert.equal(await result.count(), 0, '选择选项时应先隐藏解析');
  await submit.click();
  await textIs(result, '回答有误');
  await textIs(result, '正确选项 B');
  await textIs(result, questions[0].explanation);
  await textIs(result, '首次选择 A');
  await textIs(result, '已提交 1 次');

  await control(page, 'retry').click();
  assert.ok(await submit.isDisabled());
  await control(page, 'pick:1').click();
  assert.equal(await result.count(), 0, '订正也应等到提交后显示结果');
  await submit.click();
  await textIs(result, '已订正');
  await textIs(result, '首次选择 A');
  await textIs(result, '已提交 2 次');
  assert.equal(await control(page, 'retry').count(), 0);
}

async function checkRates(page, first, corrected) {
  const firstRate = page.locator('.rate').filter({ hasText: '首次正确率' });
  const correctionRate = page.locator('.rate').filter({ hasText: '订正完成率' });
  await textIs(firstRate, first[0]);
  await textIs(firstRate, first[1]);
  await textIs(correctionRate, corrected[0]);
  if (corrected[1]) await textIs(correctionRate, corrected[1]);
}

async function checkMixedReport(page) {
  await textIs(page.locator('main h2'), '作答 3 / 3 题');
  await checkRates(page, ['50%', '1 / 2 题'], ['100%', '1 / 1 题']);
  const corrected = page.locator('main details').filter({ hasText: questions[0].prompt });
  await corrected.locator('summary').click();
  await textIs(corrected.locator('.result'), '首次选择 A');
  await textIs(corrected.locator('.result'), '已订正');
  const ungraded = page.locator('main details').filter({ hasText: questions[2].prompt });
  await ungraded.locator('summary').click();
  await textIs(ungraded, '你的作答　A · 测试选项甲');
  assert.equal(await ungraded.locator('.result').count(), 0);
}

async function checkSkippedReport(page) {
  await textIs(page.locator('main h2'), '作答 2 / 3 题');
  await checkRates(page, ['100%', '1 / 1 题'], ['无须订正']);
  const skipped = page.locator('main details').filter({ hasText: questions[1].prompt });
  await textIs(skipped.locator('summary'), '跳过');
  assert.equal(await skipped.locator('.result').count(), 0);
}

async function openHistoryReport(page, index) {
  const history = page.locator('main details').filter({
    has: page.locator('summary').filter({ hasText: '复习记录（2）' }),
  });
  await history.locator('summary').click();
  await control(history, `report:${index}`).click();
}

async function run(page, restoredPage) {
  const errors = [];
  for (const testPage of [page, restoredPage]) {
    testPage.on('pageerror', error => errors.push(error.message));
  }
  await mount(page);
  await lesson(page).locator('summary').click();
  await control(page, 'card:0').click();
  await control(page, 'flip').click();
  await answerAndCorrect(page);
  const correctedGrade = { first: 0, last: 1, count: 2 };
  const savedPractice = await page.evaluate(() => window.testProgress);
  assert.deepEqual(savedPractice.draft, { 'Q-1': 1 });
  assert.deepEqual(savedPractice.grades, { 'Q-1': correctedGrade });
  console.log('PASS lesson practice requires submission, reveals the explanation, and preserves the first answer after correction');

  await control(page, 'toc').click();
  await startReview(page, control(lesson(page), 'review:01-01'));
  await answerAndCorrect(page);
  await control(page, 'nextQ').click();
  await textIs(page.locator('article strong'), questions[1].prompt);
  await control(page, 'pick:0').click();
  assert.equal(await page.locator('article .result').count(), 0);
  await control(page, 'submit').click();
  await textIs(page.locator('article .result'), questions[1].explanation);
  await control(page, 'nextQ').click();
  await textIs(page.locator('article strong'), questions[2].prompt);
  await control(page, 'pick:0').click();
  await textIs(page.locator('#hint'), '已记录作答');
  assert.equal(await control(page, 'submit').count(), 0);
  await control(page, 'nextQ').click();
  await checkMixedReport(page);
  const mixed = await page.evaluate(() => window.testProgress.reports[0]);
  assert.deepEqual(mixed.answers, { 'Q-1': 1, 'Q-2': 0, 'Q-3': 0 });
  assert.deepEqual(mixed.grades, {
    'Q-1': correctedGrade,
    'Q-2': { first: 0, last: 0, count: 1 },
  });

  await startReview(page, control(page, 'setup'));
  await control(page, 'pick:1').click();
  await control(page, 'submit').click();
  await textIs(page.locator('article .result'), '回答正确');
  await control(page, 'nextQ').click();
  await textIs(page.locator('article strong'), questions[1].prompt);
  await control(page, 'pick:0').click();
  await control(page, 'nextQ').click();
  await textIs(page.locator('article strong'), questions[2].prompt);
  await control(page, 'pick:0').click();
  await control(page, 'nextQ').click();
  await checkSkippedReport(page);
  const skipped = await page.evaluate(() => window.testProgress.reports[0]);
  assert.deepEqual(skipped.answers, { 'Q-1': 1, 'Q-3': 0 });
  assert.deepEqual(skipped.grades, { 'Q-1': { first: 1, last: 1, count: 1 } });
  console.log('PASS review rates exclude ungraded and skipped questions, and a round with no wrong answers needs no correction');

  await control(page, 'toc').click();
  await control(page, 'backup').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    control(page, 'export').click(),
  ]);
  const buffer = readFileSync(await download.path());
  const backup = JSON.parse(buffer.toString('utf8'));
  assert.deepEqual(backup.progress.grades, savedPractice.grades);
  assert.deepEqual(backup.progress.reports, [skipped, mixed]);

  await mount(restoredPage);
  await control(restoredPage, 'backup').click();
  await restoredPage.locator('#pickBackup').setInputFiles({
    name: download.suggestedFilename(),
    mimeType: 'application/json',
    buffer,
  });
  await textIs(restoredPage.locator('#importNote'), '复习 2 次');
  assert.equal(await restoredPage.evaluate(() => window.testProgress), null);
  await control(restoredPage, 'merge').click();
  await textIs(restoredPage.locator('#importNote'), '进度已合并');
  assert.deepEqual(await restoredPage.evaluate(() => window.testProgress), backup.progress);
  await control(restoredPage, 'toc').click();
  await control(restoredPage, 'resume').click();
  await control(restoredPage, 'flip').click();
  await textIs(restoredPage.locator('article .result'), '首次选择 A');
  await textIs(restoredPage.locator('article .result'), '已订正');
  await control(restoredPage, 'toc').click();
  await openHistoryReport(restoredPage, 0);
  await checkSkippedReport(restoredPage);
  await control(restoredPage, 'toc').click();
  await openHistoryReport(restoredPage, 1);
  await checkMixedReport(restoredPage);
  assert.deepEqual(errors, []);
  console.log('PASS progress export and import restore lesson grades, review reports, and both accuracy rates');
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chrome });
  try {
    const options = { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' };
    const page = await browser.newPage(options);
    const restoredPage = await browser.newPage(options);
    for (const testPage of [page, restoredPage]) testPage.setDefaultTimeout(7000);
    await run(page, restoredPage);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
