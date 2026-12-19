const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const folder = join(__dirname, '..');
const css = readFileSync(join(folder, 'study.css'), 'utf8');
const chrome = join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe');
const viewport = { width: 320, height: 640 };
const control = (page, action) => page.locator(`[data-c="${action}"]`);
const lesson = (page, id) => page.locator(`details.lesson[data-id="${id}"]`);

function sampleImage(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="100"><rect width="240" height="100" fill="${color}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const points = {
  '02-01-01': '测试考点甲',
  '02-01-02': '测试考点乙',
  '02-02-01': '测试考点丙',
  '03-02-01': '测试考点丁',
};
const cards = Object.keys(points).map((point, index) => ({
  id: `CARD-${index + 1}`,
  title: `测试知识卡 ${index + 1}`,
  point,
  ask: '测试设问',
  summary: '测试概要',
  source: '测试资料',
  pages: '第 1 页',
  blocks: index ? [{ text: '测试阅读内容' }] : [
    { steps: ['起点', '中间过程', '结果'] },
    {
      headers: ['项目', '甲组的详细观察记录与特征说明', '乙组的详细观察记录与特征说明', '丙组的详细观察记录与特征说明'],
      rows: [['测试结果', '甲组数据', '乙组数据', '丙组数据']],
    },
    { pair: [
      { image: sampleImage('green'), caption: '测试图甲' },
      { image: sampleImage('blue'), caption: '测试图乙' },
    ] },
  ],
}));
const questions = [0, 0, 1, 2, 3, 3].map((card, index) => ({
  id: `Q-${index + 1}`,
  point: cards[card].point,
  links: [cards[card].id],
  prompt: `测试题目 ${index + 1}`,
  material: '测试材料',
  options: ['测试选项甲', '测试选项乙'],
  images: [],
  fit: '测试配套',
  source: '测试出处',
}));
const book = {
  key: 'chapter-test',
  title: '测试教材',
  section: '测试单元',
  source: '测试来源',
  volume: '测试册',
  topic: '两章测试',
  cover: '<p>测试封面</p>',
  chapterTitles: ['测试第一章', '测试第二章', '测试第三章', '测试第四章', '测试第五章'],
  sections: [
    ['02-01', '第一节', '测试第二章第一节'],
    ['02-02', '第二节', '测试第二章第二节'],
    ['03-02', '第二节', '测试第三章第二节'],
  ],
  points,
  cards,
  questions,
};
const legacy = {
  seen: ['CARD-4'],
  draft: { 'Q-5': 0 },
  reports: [{ date: '旧复习日期', ids: ['Q-5'], answers: { 'Q-5': 0 }, done: 1 }],
  last: 'CARD-4',
};

async function textIs(locator, expected) {
  await locator.filter({ hasText: expected }).waitFor({ state: 'visible' });
}

async function fitsViewport(page, selector) {
  const element = page.locator(selector);
  const box = await element.boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width + 1, selector);
  assert.ok(await element.evaluate(node => node.scrollWidth <= node.clientWidth + 1), selector);
}

async function checkedPoints(page, expected) {
  const actual = await page.locator('input[data-point]:checked').evaluateAll(inputs => (
    inputs.map(input => input.dataset.point)
  ));
  assert.deepEqual(actual, expected);
}

async function configureAll(page, questionCount) {
  await control(page, 'size:Infinity').click();
  await page.locator('#random').uncheck();
  await textIs(control(page, 'start'), `开始复习 · ${questionCount} 题`);
}

async function finishReview(page, order, scope) {
  await control(page, 'start').click();
  for (const [index, question] of order.entries()) {
    await textIs(page.locator('article strong'), questions[question - 1].prompt);
    await textIs(control(page, 'nextQ'), index === order.length - 1 ? '查看报告' : '下一题');
    if (!index) await control(page, 'pick:0').click();
    await control(page, 'nextQ').click();
  }
  await textIs(page.locator('main h2'), `作答 1 / ${order.length} 题`);
  assert.equal(await page.locator('main details').count(), order.length);
  const saved = await page.evaluate(() => window.testProgress.reports[0]);
  assert.equal(saved.scope, scope);
  assert.deepEqual(saved.ids, order.map(id => `Q-${id}`));
  assert.deepEqual(saved.answers, { [`Q-${order[0]}`]: 0 });
  await fitsViewport(page, 'main');
}

async function run(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><div id="study" style="position:relative;height:100dvh"></div></body>');
  await page.addScriptTag({ path: join(folder, 'study.js') });
  await page.evaluate(({ book, css, legacy }) => {
    window.testProgress = legacy;
    const api = {
      read: () => structuredClone(window.testProgress),
      write: (_key, state) => { window.testProgress = structuredClone(state); },
      clock: () => '09:00',
      label: '测试进度',
    };
    window.openTestBook = () => mountStudy(document.querySelector('#study'), api, [book], css);
    window.testStudy = window.openTestBook();
  }, { book, css, legacy });

  await control(page, 'book:0').click();
  assert.deepEqual(await page.locator('main .hero h2').allTextContents(), ['测试第二章', '测试第三章']);
  assert.deepEqual(await page.locator('main .lesson').evaluateAll(rows => rows.map(row => row.dataset.id)), [
    '02-01', '02-02', '03-02',
  ]);
  assert.equal(await page.locator('main .upcoming').count(), 3);
  await textIs(page.locator('main .hero').first(), '已浏览 0 / 3 张');
  await textIs(page.locator('main .hero').last(), '已浏览 1 / 1 张');
  await textIs(lesson(page, '03-02').locator('summary'), '上次阅读');
  await fitsViewport(page, 'main');
  await fitsViewport(page, 'footer');
  await lesson(page, '03-02').locator('summary').click();
  await textIs(control(page, 'card:3'), '已浏览');
  await textIs(lesson(page, '03-02').locator('[data-c="report:0"]'), '旧复习日期');
  await lesson(page, '03-02').locator('[data-c="report:0"]').click();
  await textIs(page.locator('header b'), '第三章第二节复习记录');
  await textIs(page.locator('main h2'), '作答 1 / 1 题');
  await control(page, 'toc').click();
  await control(page, 'resume').click();
  await textIs(page.locator('article h2'), cards[3].title);
  await control(page, 'flip').click();
  await textIs(page.locator('#hint'), '已记录作答');
  assert.equal(await control(page, 'pick:0').evaluate(node => node.classList.contains('picked')), true);
  await control(page, 'toc').click();
  await lesson(page, '02-01').locator('summary').click();
  await page.locator('details.lesson[data-id="03-02"]:not([open])').waitFor();
  console.log('PASS two-chapter directory, 320px layout, old reading progress, draft and section report');

  await control(page, 'card:0').click();
  assert.deepEqual(await page.locator('.steps li').allTextContents(), ['起点', '中间过程', '结果']);
  assert.deepEqual(await page.locator('.compareTable thead th').allTextContents(), book.cards[0].blocks[1].headers);
  assert.deepEqual(await page.locator('.compareTable tbody :is(th,td)').allTextContents(), book.cards[0].blocks[1].rows[0]);
  assert.ok(await page.locator('.compareTable').evaluate(node => node.scrollWidth > node.clientWidth));
  await fitsViewport(page, 'main');
  await fitsViewport(page, '.comparison');
  const images = page.locator('.comparison img');
  assert.deepEqual(await images.evaluateAll(nodes => nodes.map(node => node.alt)), ['测试图甲', '测试图乙']);
  const [left, right] = await Promise.all([images.first().boundingBox(), images.last().boundingBox()]);
  assert.ok(left && right && left.x + left.width <= right.x && Math.abs(left.y - right.y) <= 1);
  for (const [index, caption] of ['测试图甲', '测试图乙'].entries()) {
    await page.locator('.comparison button').nth(index).click();
    const enlarged = page.locator('.zoom img');
    await enlarged.waitFor();
    assert.equal(await enlarged.getAttribute('alt'), caption);
    assert.ok(await enlarged.evaluate(node => node.complete && node.naturalWidth === 240));
    await control(page, 'scale:1.5').click();
    assert.equal(await enlarged.evaluate(node => node.style.width), '150%');
    await page.locator('.zoom [data-c="back"]').click();
    await enlarged.waitFor({ state: 'detached' });
  }
  await control(page, 'next').click();
  await textIs(control(page, 'next'), '下一节');
  await control(page, 'next').click();
  await textIs(control(page, 'next'), '下一章');
  await control(page, 'next').click();
  await textIs(page.locator('article h2'), cards[3].title);
  await control(page, 'toc').click();
  console.log('PASS steps, scrollable comparison table, side-by-side images, zoom and next-chapter navigation');

  await control(page, 'review:02').click();
  assert.equal(await page.locator('.chapterChoices').count(), 0);
  await checkedPoints(page, Object.keys(points).slice(0, 3));
  await configureAll(page, 4);
  await finishReview(page, [1, 3, 4, 2], '02');
  await textIs(page.locator('header b'), '第二章复习记录');
  await control(page, 'toc').click();

  await control(page, 'review:all').click();
  await checkedPoints(page, Object.keys(points));
  await fitsViewport(page, '.chapterChoices');
  await control(page, 'selectChap:02').click();
  await checkedPoints(page, ['03-02-01']);
  await control(page, 'selectChap:03').click();
  await checkedPoints(page, []);
  assert.ok(await control(page, 'start').isDisabled());
  await control(page, 'selectChap:03').click();
  await checkedPoints(page, ['03-02-01']);
  await configureAll(page, 2);
  await finishReview(page, [5, 6], 'all');
  await textIs(page.locator('header b'), '跨章复习记录');

  await control(page, 'setup').click();
  await checkedPoints(page, Object.keys(points));
  await configureAll(page, 6);
  await finishReview(page, [1, 3, 4, 5, 2, 6], 'all');
  await control(page, 'toc').click();
  await page.evaluate(() => {
    window.testStudy.dispose();
    window.testStudy = window.openTestBook();
  });
  await control(page, 'book:0').click();
  const history = page.locator('main details').filter({ has: page.locator('summary').filter({ hasText: '复习记录（4）' }) });
  await history.locator('summary').click();
  assert.deepEqual((await history.locator('button').allTextContents()).map(label => label.split(' · ')[0]), [
    '跨章', '跨章', '第二章', '第三章第二节',
  ]);
  await control(history, 'report:0').click();
  await textIs(page.locator('main h2'), '作答 1 / 6 题');
  const firstQuestion = page.locator('main details').first();
  await firstQuestion.locator('summary').click();
  await textIs(firstQuestion, '你的作答　A · 测试选项甲');
  await control(firstQuestion, 'card:0').click();
  await textIs(page.locator('article h2'), cards[0].title);
  assert.deepEqual(errors, []);
  console.log('PASS chapter and cross-chapter scopes, empty selection, all questions and persisted report review');
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chrome });
  try {
    const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(7000);
    await run(page);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
