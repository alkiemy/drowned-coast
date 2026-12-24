import test from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright-core'

test('plan a defense with mouse and touch', async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  t.after(() => server.close())
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  })
  t.after(() => browser.close())

  for (const mobile of [false, true]) {
    await t.test(mobile ? 'touch' : 'mouse', async (check) => {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
        hasTouch: mobile,
        isMobile: mobile,
      })
      check.after(() => page.close())
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(server.resolvedUrls.local[0] + '?seed=454545')
      const card = (i) => page.locator('.card').nth(i)
      const pad = (i) => page.locator('.site').nth(i)
      const hit = (el) => (mobile ? el.tap() : el.click())
      const gold = async (n) => assert.equal(await page.locator('#gold').textContent(), String(n))
      const mid = async (el) => {
        const b = await el.boundingBox()
        return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }
      }
      const cdp = await page.context().newCDPSession(page)
      const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] })
      const drag = async (from, to, cancel = false) => {
        const start = await mid(from)
        const end = to ? await mid(to) : { x: 43, y: 351 }
        if (mobile) {
          await touch('touchStart', start)
          await touch('touchMove', end)
        } else {
          await page.mouse.move(start.x, start.y)
          await page.mouse.down()
          await page.mouse.move(end.x, end.y, { steps: 3 })
        }
        const tag = page.locator('#cargo')
        await tag.waitFor({ state: 'visible' })
        if (to)
          assert.equal(
            await tag.evaluate((e) => e.classList.contains('valid')),
            await to.evaluate((e) => e.classList.contains('empty')),
          )
        if (mobile) await touch(cancel ? 'touchCancel' : 'touchEnd')
        else {
          if (cancel) await page.keyboard.press('Escape')
          await page.mouse.up()
        }
        await tag.waitFor({ state: 'hidden' })
        assert.equal(await page.locator('.card.selected').count(), 0)
      }
      await card(0).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await hit(page.locator('#incoming'))
      await page.locator('#overlay .crew-cut').waitFor()
      assert.match(await page.locator('.crew-row').textContent(), /8 × Drowned/)
      await hit(page.locator('#overlay .close'))
      await drag(card(0), null)
      await drag(card(0), pad(2), true)
      await gold(150)
      await drag(card(0), pad(2))
      await gold(80)
      await drag(card(1), pad(2))
      await gold(80)
      await hit(card(1))
      await hit(pad(1))
      await gold(25)
      await page.reload()
      await card(0).waitFor()
      await hit(pad(0))
      await hit(card(2))
      await gold(65)
      await hit(pad(0))
      await hit(page.locator('[data-action=upgrade]'))
      await hit(page.locator('#overlay .close'))
      await gold(65)
      await hit(page.locator('[data-action=upgrade]'))
      await hit(page.locator('[data-action=specialize]').last())
      await gold(0)
      assert.match(await page.locator('.inspect').textContent(), /Maelstrom/)
      await hit(page.locator('[data-action=move]'))
      await hit(pad(2))
      assert.match(await pad(2).getAttribute('aria-label'), /Maelstrom/)
      await hit(page.locator('[data-action=start]'))
      await hit(page.locator('[data-action=pause]'))
      await page.locator('#overlay[data-sheet=pause]').waitFor()
      assert.deepEqual(errors, [])
    })
  }
})
