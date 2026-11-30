// browser checks for what the parity screenshots cannot see: hover and focus colors,
// the user dropdown fade, escape on the dialogs, tab order, and console errors.
// usage: node docs/check-react-finals-lab2/feel.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken. exits 1 on any failure.
const { APP, chromium, startServers, stopServers, expect } = require('./servers.cjs');
const { STATES, LOGINS } = require('../capture-parity-finals-lab2.cjs');

// tailwind's accent (#4f6fa5) as the browser reports it
const ACCENT = 'rgb(79, 111, 165)';

let failures = 0;

async function check(name, browser, fn, as = 'guest', viewport = { width: 1280, height: 900 }) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    try {
        if (as !== 'guest') {
            await login(page, as);
        }
        await fn(page);
        console.log('PASS', name);
    } catch (error) {
        failures++;
        console.log('FAIL', name);
        console.log('    ' + String(error.message).split('\n')[0]);
    } finally {
        await context.close();
    }
}

async function login(page, who) {
    await page.goto(APP + '/login');
    await page.fill('#email', LOGINS[who].email);
    await page.fill('#password', LOGINS[who].password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

function style(locator, prop) {
    return locator.evaluate((el, p) => getComputedStyle(el)[p], prop);
}

// the style before and while the mouse is over it
async function hoverChange(page, locator, prop) {
    await page.mouse.move(0, 0);
    const before = await style(locator, prop);
    await locator.hover();
    // tailwind's transition class runs 150ms
    await page.waitForTimeout(250);
    const after = await style(locator, prop);
    return { before, after };
}

// the id or text of the focused element
function focused(page) {
    return page.evaluate(() => {
        const el = document.activeElement;
        return el.id || el.textContent.trim();
    });
}

// presses tab until the wanted control has focus, at most 40 times
async function tabTo(page, wanted) {
    const seen = [];
    for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        const now = await focused(page);
        seen.push(now);
        if (now === wanted) {
            return seen;
        }
    }
    throw new Error(`tab never reached ${wanted}, saw ${seen.slice(0, 12).join(', ')}`);
}

(async () => {
    await startServers('react-check-feel.sqlite');
    const browser = await chromium.launch();

    try {
        await check('site nav link turns accent on hover', browser, async (page) => {
            await page.goto(APP + '/');
            const about = page.locator('nav').getByRole('link', { name: 'About', exact: true });
            const { before, after } = await hoverChange(page, about, 'color');
            expect(before !== ACCENT, `About is already ${before}`);
            expect(after === ACCENT, `hovered About is ${after}`);
        });

        await check('the active nav link stays accent without hover', browser, async (page) => {
            await page.goto(APP + '/about');
            const about = page.locator('nav').getByRole('link', { name: 'About', exact: true });
            expect(await style(about, 'color') === ACCENT, 'active About is not accent');
        });

        await check('login pill gets a gray background and accent text on hover', browser, async (page) => {
            await page.goto(APP + '/');
            const pill = page.locator('nav').getByRole('link', { name: 'Login' });
            const bg = await hoverChange(page, pill, 'backgroundColor');
            expect(bg.after === 'rgb(249, 250, 251)', `hovered background is ${bg.after}`);
            expect(await style(pill, 'color') === ACCENT, 'hovered text is not accent');
        });

        await check('log in button darkens on hover and shows a ring on keyboard focus', browser, async (page) => {
            await page.goto(APP + '/login');
            const button = page.getByRole('button', { name: 'Log in' });
            const bg = await hoverChange(page, button, 'backgroundColor');
            expect(bg.before !== bg.after, `background stayed ${bg.before}`);
            await page.mouse.move(0, 0);
            expect(await style(button, 'boxShadow') === 'none', 'ring shows before focus');
            await button.focus();
            const ring = await style(button, 'boxShadow');
            expect(ring !== 'none', 'no ring on focus');
        });

        await check('user dropdown fades in over 200ms and out over 75ms', browser, async (page) => {
            await page.goto(APP + '/orders');
            const menu = page.locator('div.absolute.z-50.w-48');
            await page.getByRole('button', { name: 'profile', exact: true }).click();
            // right after the click the box starts see-through, then reaches full opacity
            const first = Number(await style(menu, 'opacity'));
            expect(await style(menu, 'transitionDuration') === '0.2s', 'open transition is not 200ms');
            expect(first < 1, `menu started at opacity ${first}`);
            await page.waitForTimeout(350);
            expect(Number(await style(menu, 'opacity')) === 1, 'menu never reached full opacity');
            await page.mouse.click(5, 600);
            expect(await style(menu, 'transitionDuration') === '0.075s', 'close transition is not 75ms');
            await menu.waitFor({ state: 'detached', timeout: 1000 });
        }, 'member');

        await check('escape closes the photo preview', browser, async (page) => {
            await page.goto(APP + '/admin/posts');
            await page.getByRole('button', { name: /^Preview photo of/ }).first().click();
            const dialog = page.getByRole('dialog');
            await dialog.waitFor();
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'detached', timeout: 1000 });
        }, 'admin');

        await check('escape closes the move to trash dialog and nothing is deleted', browser, async (page) => {
            await page.goto(APP + '/admin/posts');
            const titles = page.locator('main p.font-playfair');
            await titles.first().waitFor();
            const firstTitle = await titles.first().textContent();
            await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
            const dialog = page.getByRole('dialog');
            await dialog.getByText('Move this bouquet to Trash?').waitFor();
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'detached', timeout: 1000 });
            await page.reload();
            await titles.first().waitFor();
            expect(await titles.first().textContent() === firstTitle, 'the first bouquet changed');
        }, 'admin');

        await check('escape closes the trash delete dialog', browser, async (page) => {
            await page.goto(APP + '/admin/posts/trash');
            await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
            const dialog = page.getByRole('dialog');
            await dialog.waitFor();
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'detached', timeout: 1000 });
        }, 'admin');

        await check('tab moves through the login form in order', browser, async (page) => {
            await page.goto(APP + '/login');
            // email has autofocus, so tab goes on from there
            expect(await focused(page) === 'email', 'email does not start focused');
            const order = [];
            for (let i = 0; i < 4; i++) {
                await page.keyboard.press('Tab');
                order.push(await focused(page));
            }
            const wanted = ['password', 'remember_me', 'Forgot your password?', 'Log in'];
            expect(order.join('|') === wanted.join('|'), `tab order was ${order.join(', ')}`);
            await page.keyboard.press('Shift+Tab');
            expect(await focused(page) === 'Forgot your password?', 'shift tab did not go back');
        });

        await check('tab reaches every showcase query control', browser, async (page) => {
            await page.goto(APP + '/bouquets');
            const seen = await tabTo(page, 'query-search');
            for (const id of ['query-category', 'query-min-price', 'query-max-price', 'query-sort-by']) {
                await page.keyboard.press('Tab');
                const now = await focused(page);
                expect(now === id, `after ${seen[seen.length - 1]} came ${now}, wanted ${id}`);
                seen.push(now);
            }
            // sort order is disabled until a sort is picked, so reset comes next
            await page.keyboard.press('Tab');
            expect(await focused(page) === 'Reset', 'reset is not next');
        });

        await check('tab reaches the admin add link, query bar and row actions', browser, async (page) => {
            await page.goto(APP + '/admin/posts');
            await page.getByRole('button', { name: /^Preview photo of/ }).first().waitFor();
            await tabTo(page, 'Add bouquet');
            await tabTo(page, 'query-search');
            await tabTo(page, 'Edit');
            await tabTo(page, 'Delete');
            await page.keyboard.press('Enter');
            await page.getByRole('dialog').waitFor();
        }, 'admin');

        // every parity state, with its clicks, and nothing red in the console.
        // chrome logs every 4xx reply, so the one reply a state is about is allowed
        const EXPECTED_STATUS = { 'not-found': 404, 'login-error': 422 };
        for (const state of STATES) {
            await check(`no console errors on ${state.name}`, browser, async (page) => {
                const errors = [];
                page.on('pageerror', (error) => errors.push(error.message));
                page.on('console', (msg) => {
                    const allowed = `status of ${EXPECTED_STATUS[state.name]} `;
                    if (msg.type() === 'error' && !(EXPECTED_STATUS[state.name] && msg.text().includes(allowed))) {
                        errors.push(msg.text());
                    }
                });
                const viewport = state.only === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 900 };
                await page.setViewportSize(viewport);
                await page.goto(APP + state.path, { waitUntil: 'networkidle' });
                if (state.act) {
                    await state.act(page);
                    await page.waitForLoadState('networkidle');
                }
                expect(errors.length === 0, errors.join(' / '));
            }, state.as);
        }
    } finally {
        await browser.close();
        stopServers();
    }

    console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILED`);
    process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
    console.error(error);
    stopServers();
    process.exit(1);
});
