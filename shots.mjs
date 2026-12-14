import puppeteer from 'puppeteer-core';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = 'C:/Users/trade/AppData/Local/Temp/opencode';
const URL = 'http://127.0.0.1:4173/';

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  defaultViewport: { width: 360, height: 740, isMobile: true, hasTouch: true },
});

async function shoot(name, fn) {
  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 900));
  if (fn) await fn(page);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(name);
  await page.close();
}

const clickText = async (page, text) => {
  const h = await page.evaluateHandle((txt) => {
    const els = [...document.querySelectorAll('button, a, [role=button]')];
    return els.find(e => e.textContent.trim().includes(txt)) || null;
  }, text);
  if (h) await h.asElement()?.click();
  await new Promise(r => setTimeout(r, 700));
};

// English welcome 320
await browser.newPage(); // warm
await shoot('en_320_welcome', async (page) => {
  await page.setViewport({ width: 320, height: 640, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 500));
});

// Hindi home 360
await shoot('hi_360_home', async (page) => {
  await page.evaluate(() => localStorage.setItem('optm_language_v1', 'hi'));
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await clickText(page, 'शुरू करें');
  await new Promise(r => setTimeout(r, 600));
});

// Bengali home 320
await shoot('bn_320_home', async (page) => {
  await page.setViewport({ width: 320, height: 640, isMobile: true, hasTouch: true });
  await page.evaluate(() => localStorage.setItem('optm_language_v1', 'bn'));
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await clickText(page, 'শুরু করুন');
  await new Promise(r => setTimeout(r, 600));
});

// Bengali care + profile 390 (longest words)
await shoot('bn_390_care', async (page) => {
  await page.setViewport({ width: 390, height: 780, isMobile: true, hasTouch: true });
  await page.evaluate(() => localStorage.setItem('optm_language_v1', 'bn'));
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await clickText(page, 'শুরু করুন');
  await clickText(page, 'কেয়ার প্ল্যান');
});
await shoot('bn_390_profile', async (page) => {
  await page.setViewport({ width: 390, height: 780, isMobile: true, hasTouch: true });
  await page.evaluate(() => localStorage.setItem('optm_language_v1', 'bn'));
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await clickText(page, 'শুরু করুন');
  await clickText(page, 'প্রোফাইল');
});

// Hindi meds 320
await shoot('hi_320_meds', async (page) => {
  await page.setViewport({ width: 320, height: 640, isMobile: true, hasTouch: true });
  await page.evaluate(() => localStorage.setItem('optm_language_v1', 'hi'));
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  await clickText(page, 'शुरू करें');
  await clickText(page, 'दवाइयाँ');
});

await browser.close();
console.log('done');
