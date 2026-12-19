const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { deflateSync } = require('node:zlib');
const { chromium } = require('playwright');

const source = pathToFileURL(join(__dirname, '..', 'dist', 'review.html')).href;
const chapterFourIds = Array.from({ length: 2 }, (_, index) => 'W' + String(index + 1).padStart(2, '0'));
const chrome = process.env.NEST_REVIEW_BROWSER || join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe');

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (~crc) >>> 0;
}

function png(red) {
  function chunk(type, data) {
    const name = Buffer.from(type);
    const header = Buffer.alloc(4);
    const footer = Buffer.alloc(4);
    header.writeUInt32BE(data.length);
    footer.writeUInt32BE(crc32(Buffer.concat([name, data])));
    return Buffer.concat([header, name, data, footer]);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.from([0, red, 24, 64, red, 24, 64]);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat([row, row]))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function readZip(bytes) {
  const end = bytes.length - 22;
  assert.equal(bytes.readUInt32LE(end), 0x06054b50);
  const count = bytes.readUInt16LE(end + 10);
  const directory = bytes.readUInt32LE(end + 16);
  assert.equal(directory + bytes.readUInt32LE(end + 12), end);
  let cursor = directory;
  const entries = new Map();
  for (let entry = 0; entry < count; entry++) {
    assert.equal(bytes.readUInt32LE(cursor), 0x02014b50);
    assert.equal(bytes.readUInt16LE(cursor + 10), 0, 'Compression method');
    const length = bytes.readUInt16LE(cursor + 28);
    const name = bytes.toString('utf8', cursor + 46, cursor + 46 + length);
    const position = bytes.readUInt32LE(cursor + 42);
    assert.equal(bytes.readUInt32LE(position), 0x04034b50);
    assert.equal(bytes.readUInt16LE(position + 26), length);
    assert.equal(bytes.toString('utf8', position + 30, position + 30 + length), name);
    const offset = position + 30 + length + bytes.readUInt16LE(position + 28);
    const size = bytes.readUInt32LE(cursor + 24);
    const data = bytes.subarray(offset, offset + size);
    assert.equal(crc32(data), bytes.readUInt32LE(cursor + 16), name);
    assert.equal(crc32(data), bytes.readUInt32LE(position + 14), name);
    assert(!entries.has(name), name);
    entries.set(name, data);
    cursor += 46 + length + bytes.readUInt16LE(cursor + 30) + bytes.readUInt16LE(cursor + 32);
  }
  assert.equal(cursor, end);
  return entries;
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fixture = (name, buffer, mimeType = 'image/png') => ({ name, buffer, mimeType });

async function run() {
  const browser = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
  const errors = [];
  const external = [];
  const report = [];
  try {
    const context = await browser.newContext({ offline: true, acceptDownloads: true, viewport: { width: 1280, height: 850 } });
    const page = await context.newPage();
    await context.route(/^https?:/, route => {
      external.push(route.request().url());
      return route.abort();
    });
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(10000);
    const el = id => page.locator('#' + id);
    const hasText = (id, phrase) => page.waitForFunction(([key, expected]) =>
      document.getElementById(key).textContent.includes(expected), [id, phrase]);
    const upload = files => el('files').setInputFiles(files);

    await page.goto(source, { waitUntil: 'domcontentloaded' });
    await page.locator('#list button').first().waitFor();
    const ids = await page.locator('#list button b').allTextContents();
    assert.equal(ids.length, 2);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.filter(id => id.startsWith('W')), chapterFourIds);
    assert.equal(Number(await el('progress').getAttribute('max')), ids.length);
    assert.equal(await el('pass').isDisabled(), true);
    await el('out').click();
    await hasText('msg', '请先载入并验收');
    for (const id of ids) {
      await page.locator('#list button').filter({ has: page.locator('b', { hasText: new RegExp('^' + id + '$') }) }).click();
      if (id.startsWith('N')) {
        await hasText('left', '独立新绘');
      } else {
        await page.waitForFunction(() => document.querySelector('#left img')?.naturalWidth > 0);
      }
    }
    await el('query').fill(ids[0]);
    assert.deepEqual(await page.locator('#list button b').allTextContents(), [ids[0]]);
    await el('query').fill('');
    report.push('离线载入、搜索及逐项打开 ' + ids.length + ' 个任务通过');

    await el('chapter').selectOption('第四章');
    assert.deepEqual(await page.locator('#list button b').allTextContents(), chapterFourIds);
    await el('chapter').selectOption('');
    const [first, second] = chapterFourIds;
    const version1 = png(32);
    const version2 = png(128);
    const rejected = png(200);
    await upload([
      fixture(first + '_v1.png', version1),
      fixture(first + '_v2.png', version2),
      fixture(first + '_v3_重复.png', version2),
      fixture(second + '_v1.png', rejected),
    ]);
    await hasText('msg', '新增 3 个版本');
    assert.equal(await el('versions').inputValue(), hash(version2));
    assert.equal(await el('versions').locator('option').count(), 2);
    await hasText('newsize', '2 × 2');

    await el('pass').click();
    await hasText('msg', '请完成六项核对再通过');
    await el('reject').click();
    await hasText('msg', '请填写返修意见');
    const note = '检查西侧标注 <img src=x onerror=window.reviewRan=1>';
    await el('note').fill(note);
    await el('reject').click();
    await hasText('status', '退回重绘');
    await hasText('prompt', note);
    assert.equal(await el('feedback').getAttribute('open'), '');
    assert.equal(await el('prompt').locator('img').count(), 0);
    assert.equal(await page.evaluate(() => window.reviewRan), undefined);
    await el('versions').selectOption(hash(version1));
    assert.equal(await el('note').inputValue(), '');
    const checks = await el('checks').locator('input').all();
    assert.equal(checks.length, 6);
    for (const check of checks) await check.check();
    await el('note').fill('核对通过');
    await el('pass').click();
    await hasText('status', '已通过');
    const download = page.waitForEvent('download');
    await el('out').click();
    const zip = await download;
    assert.equal(zip.suggestedFilename(), 'NEST-待替换-1张.zip');
    const files = readZip(await readFile(await zip.path()));
    assert.deepEqual([...files.keys()], [first + '.png', 'manifest.json']);
    assert.deepEqual(files.get(first + '.png'), version1);
    const [entry] = JSON.parse(files.get('manifest.json').toString('utf8'));
    assert.equal(entry.id, first);
    assert.equal(entry.path, first + '.png');
    assert.equal(entry.replacementHash, hash(version1));
    assert.equal(entry.sourceName, first + '_v1.png');
    assert.equal(entry.note, '核对通过');
    await el('versions').selectOption(hash(version2));
    await hasText('status', '退回重绘');
    assert.equal(await el('note').inputValue(), note);
    assert.equal(await el('checks').locator('input:checked').count(), 0);
    await el('out').click();
    await hasText('msg', '请先载入并验收');
    report.push('版本去重及隔离、六项核对、返修提示、仅打包当前选中的通过图及 ZIP 校验通过');

    await page.evaluate(() => {
      const create = URL.createObjectURL.bind(URL);
      const revoke = URL.revokeObjectURL.bind(URL);
      const pending = new Set();
      window.reviewPendingImageUrls = pending;
      URL.createObjectURL = blob => {
        const url = create(blob);
        if (blob.type.startsWith('image/')) pending.add(url);
        return url;
      };
      URL.revokeObjectURL = url => {
        pending.delete(url);
        revoke(url);
      };
    });
    const invalid = [
      fixture('invalid.png', version1),
      fixture(first + '_假图.png', Buffer.from('plain text with no PNG signature')),
      fixture(first + '_损坏.png', version1.subarray(0, 12)),
      fixture(first + '_超限.png', Buffer.alloc(32 * 1024 * 1024 + 1)),
      fixture(first + '_微型.png', Buffer.from([1])),
    ];
    await upload(invalid);
    await hasText('msg', '新增 0 个版本');
    for (const file of invalid) await hasText('msg', file.name);
    assert.equal(await el('versions').locator('option').count(), 2);
    await el('records').setInputFiles(fixture('invalid.json', Buffer.from(
      JSON.stringify({ format: 'NEST.review.1', db: {
        [first + '-' + hash(version1)]: { flags: [0], note: 'bad', status: '已通过' },
      } }),
    ), 'application/json'));
    await hasText('msg', '原记录未改变');
    await el('versions').selectOption(hash(version1));
    await hasText('status', '已通过');
    report.push('错误文件名、伪造格式、截断文件、超限文件及不合法验收记录可靠拒绝');

    const leakedUrls = await page.evaluate(() => window.reviewPendingImageUrls.size);
    assert.equal(leakedUrls, 0, '被拒绝的损坏图片留下未释放的图片 URL');
    report.push('损坏图片被拒绝后，临时图片 URL 已释放');

    const backupEvent = page.waitForEvent('download');
    await el('backup').click();
    const backup = await backupEvent;
    const backupBytes = await readFile(await backup.path());
    const freshContext = await browser.newContext({ offline: true });
    try {
      const fresh = await freshContext.newPage();
      await fresh.goto(source, { waitUntil: 'domcontentloaded' });
      await fresh.locator('#records').setInputFiles(fixture('backup.json', backupBytes, 'application/json'));
      await fresh.waitForFunction(() => document.querySelector('#msg').textContent.includes('记录已合并'));
      await fresh.locator('#files').setInputFiles([
        fixture(first + '_v1.png', version1),
        fixture(first + '_v2.png', version2),
      ]);
      await fresh.waitForFunction(() => document.querySelector('#status').textContent === '退回重绘');
      assert.equal(await fresh.locator('#note').inputValue(), note);
      await fresh.locator('#versions').selectOption(hash(version1));
      assert.equal(await fresh.locator('#status').textContent(), '已通过');
      assert.equal(await fresh.locator('#checks input:checked').count(), 6);
    } finally {
      await freshContext.close();
    }
    report.push('导出的校对记录可在独立离线会话恢复，并按图像内容匹配版本');

    const layout = [];
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 680 });
      await el('plus').click();
      const size = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      layout.push({ width, ...size });
      await el('reset').click();
    }
    assert(layout.every(size => size.scroll <= size.viewport), JSON.stringify(layout));

    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    report.push('320、375、768、1280 像素宽度放大后无页面横向溢出，且无联网请求或脚本错误');
  } finally {
    console.log(report.join('\n'));
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
