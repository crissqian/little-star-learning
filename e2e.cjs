const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const logs = [];
  page.on('console', m => logs.push(m.text()));
  await page.goto('https://crissqian.github.io/little-star-learning/', { waitUntil: 'networkidle2', timeout: 60000 });
  await page.evaluate(async () => { localStorage.clear(); const rs = await caches.keys(); await Promise.all(rs.map(k => caches.delete(k))); });
  await page.reload({ waitUntil: 'networkidle2', timeout: 60000 });

  await page.click('input');
  await page.keyboard.type('littlebear1');
  const typed = await page.evaluate(() => document.querySelector('input').value);
  console.log('[输入] littlebear1 ->', typed);

  const btns = await page.$$('button');
  for (const b of btns) {
    const t = await page.evaluate(el => el.textContent.trim(), b);
    if (t === '进入') { await b.click(); console.log('[点击] 进入'); break; }
  }
  await new Promise(r => setTimeout(r, 9000));
  const dump = await page.evaluate(() => ({
    keys: Object.keys(localStorage),
    code: localStorage.getItem('star_island_family_code'),
    state: (() => { try { const s = JSON.parse(localStorage.getItem('star_island_state') || 'null'); return s ? { stars: s.stars, bank: s.bank && s.bank.fixed, rewards: (s.rewards||[]).map(r => [r.id, r.name, r.cost]), journals: (s.journals||[]).length, pets: (s.pets||[]).length } : null; } catch(e) { return 'ERR ' + e.message; } })(),
    bodyText: document.body.innerText.slice(0, 400),
  }));
  console.log('[家庭码]', dump.code);
  console.log('[本地状态]', JSON.stringify(dump.state, null, 1));
  console.log('[正文]', dump.bodyText.replace(/\n+/g, ' | '));
  await page.screenshot({ path: '/tmp/e2e_home.png' });
  await browser.close();
})();
