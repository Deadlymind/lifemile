import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {readFileSync} from 'node:fs';

const home='https://lifemile.deadlymind.com/';
const other='https://another-app.deadlymind.com/';
for(const engine of [chromium,firefox,webkit]){
  // The short-lived Caddy container issues a local certificate on the runner.
  const browser=await engine.launch(engine===chromium?{args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']}:{});
  try {
    for(const [width,height] of [[390,844],[1440,900]]) {
      const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:width===390});
      try {
        const page=await ctx.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('requestfailed',r=>console.log(engine.name(),r.url(),r.failure()?.errorText));
        page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250));});
        await page.addInitScript(()=>{
          const original=navigator.serviceWorker.register.bind(navigator.serviceWorker);
          navigator.serviceWorker.register=(...args)=>original(...args).catch(error=>{console.error(String(error));throw error;});
        });
        page.on('request',r=>{if(r.url().startsWith('https:')&&![home,other].some(s=>r.url().startsWith(s)))errors.push(r.url());});
        await page.clock.setFixedTime(new Date('2026-12-29T22:12:14Z'));
        page.setDefaultTimeout(18000);
        async function ready(mode){
          await page.waitForFunction(mode=>(document.documentElement.dataset.look||'classic')===mode && !!document.querySelector('#walk')?.innerText && !!navigator.serviceWorker.controller,mode);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          if(mode==='new')await page.waitForFunction(()=>document.querySelector('.terrain canvas')?.width>0);
        }
        await page.goto(home);
        await ready('classic');
        await page.locator('#add').click();
        await page.locator('#words').fill('A weekend in June');
        await page.locator('#keep').click();
        await page.waitForFunction(()=>document.querySelector('#caption').textContent==='A weekend in June');
        await page.waitForTimeout(400);
        const check=async()=>assert.equal(await page.locator('#caption').textContent(),'A weekend in June');
        const switchTo=async mode=>{
          await page.locator('[data-switch]').click();
          await ready(mode);
          await check();
        };
        await switchTo('new');
        const chosen=(await ctx.cookies(other)).find(c=>c.name==='loadout-look');
        assert.equal(chosen.value,'new');
        assert(chosen.expires>Date.now()/1000+360*86400);
        assert.equal((await page.request.get(other)).status(),200);
        assert.match(await (await page.request.get(other)).text(),/data-look="new"/);
        const theme=()=>page.locator('html').getAttribute('data-theme');
        const before=await theme();
        await page.locator('[data-theme-toggle]').click();
        assert.notEqual(await theme(),before);
        const file=page.waitForEvent('download');
        await page.locator('#save').click();
        const data=JSON.parse(readFileSync(await (await file).path(),'utf8'));
        assert.equal(data.cards.at(-1).text,'A weekend in June');
        const caches=await page.evaluate(async()=>{
          const pages=await Promise.all(['/','/?look=new'].map(async path=>(await window.caches.match(path,{ignoreVary:true})).text()));
          return pages.map(page=>page.includes('data-look="new"'));
        });
        assert.deepEqual(caches,[false,true]);
        await ctx.setOffline(true);
        await page.reload();await ready('new');await check();
        await switchTo('classic');await switchTo('new');
        await page.addInitScript(()=>{
          const first=new URLSearchParams(location.search).get('first');
          if(first)addEventListener('DOMContentLoaded',()=>location.replace('/?again='+first),{once:true});
        });
        for(const mode of ['classic','new']){
          const choice=mode==='new'?'new-kept':'classic';
          await page.goto(home+'?look='+choice+'&first='+mode,{waitUntil:'commit'});
          await page.waitForURL(home+'?again='+mode);
          await ready(mode);
        }
        await ctx.setOffline(false);
        await switchTo('classic');
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        await page.goto(home+'?look=new');await ready('new');await check();
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        const missing=await page.goto(home+'missing?look=new');
        assert.equal(missing.status(),404);
        assert.equal(await page.locator('html').getAttribute('data-look'),'new');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'classic, timeline, theme, file, cookie, offline, switch, 404 passed');
      } catch (error) {
        console.log(engine.name(),width,await ctx.pages()[0]?.evaluate(async()=>({
          url:location.href,body:document.body.innerText.slice(0,260),cookie:document.cookie,
          sw:(await navigator.serviceWorker.getRegistrations()).map(r=>r.active?.state||r.installing?.state),keys:await caches.keys()
        })).catch(()=>null));
        throw error;
      } finally {await ctx.close();}
    }
  } finally {await browser.close();}
}
