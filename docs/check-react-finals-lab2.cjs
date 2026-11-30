// browser checks for the shared react parts (task 5): stale replies, 401 return path,
// a dead api, and the login redirects.
// usage: node docs/check-react-finals-lab2.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken. exits 1 on any failure.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const sdd = path.join(root, '.superpowers', 'sdd', '2026-11-30-react-migration');
const { chromium } = require(path.join(root, 'crud-frontend', 'node_modules', 'playwright'));

const APP = 'http://127.0.0.1:5173';
const API = 'http://127.0.0.1:8000';
const LOGINS = {
    member: { email: 'test@test.com', password: '123', name: 'profile' },
    admin: { email: 'admin@test.com', password: '123', name: 'admin' },
};

const children = [];
let failures = 0;

function portOpen(port) {
    return new Promise((resolve) => {
        const socket = net.connect(port, '127.0.0.1');
        socket.once('connect', () => { socket.end(); resolve(true); });
        socket.once('error', () => resolve(false));
    });
}

async function waitForPort(port, name) {
    for (let i = 0; i < 100; i++) {
        if (await portOpen(port)) {
            return;
        }
        await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error(`${name} did not start on port ${port}`);
}

// a fresh scratch database each run, never the live one.
// a server already on 8000 might use the live database, so refuse instead of reusing it
async function startServers() {
    for (const [port, name] of [[8000, 'laravel'], [5173, 'vite']]) {
        if (await portOpen(port)) {
            throw new Error(`port ${port} is already in use. stop that server first, this script starts its own ${name}`);
        }
    }

    const db = path.join(sdd, 'react-check.sqlite');
    fs.copyFileSync(path.join(sdd, 'react-base.sqlite'), db);
    // --no-reload, or artisan serve drops the DB_DATABASE override
    children.push(spawn('php', ['artisan', 'serve', '--no-reload', '--host=127.0.0.1', '--port=8000'], {
        cwd: path.join(root, 'petal-express'),
        env: { ...process.env, DB_DATABASE: db, SESSION_DRIVER: 'array', CACHE_STORE: 'array' },
        stdio: 'ignore',
        detached: true,
    }));
    await waitForPort(8000, 'laravel');

    children.push(spawn('npx', ['vite'], {
        cwd: path.join(root, 'crud-frontend'),
        stdio: 'ignore',
        detached: true,
    }));
    await waitForPort(5173, 'vite');
}

// each server runs in its own process group, so its php workers stop too
function stopServers() {
    children.forEach((child) => {
        try {
            process.kill(-child.pid);
        } catch {
            // already stopped
        }
    });
}

async function check(name, browser, fn) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    try {
        await fn(page, context);
        console.log('PASS', name);
    } catch (error) {
        failures++;
        console.log('FAIL', name);
        console.log('    ' + String(error.message).split('\n')[0]);
    } finally {
        await context.close();
    }
}

function expect(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

async function waitPath(page, pathname) {
    await page.waitForURL((url) => url.pathname === pathname, { timeout: 5000 });
}

async function login(page, who) {
    await page.fill('#email', LOGINS[who].email);
    await page.fill('#password', LOGINS[who].password);
    await page.getByRole('button', { name: 'Log in' }).click();
}

async function loginFromStart(page, who) {
    await page.goto(APP + '/login');
    await login(page, who);
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

async function rowTitles(page) {
    return page.locator('main li h3').allTextContents().then((list) => list.map((t) => t.trim()));
}

(async () => {
    await startServers();
    const browser = await chromium.launch();

    await check('a slow old search reply does not replace a newer one', browser, async (page) => {
        await page.goto(APP + '/bouquets', { waitUntil: 'networkidle' });
        const before = await rowTitles(page);
        expect(before.length > 0, 'the list loaded no rows');

        // hold the first search for 2.5 s so it lands after the second
        let released = false;
        await page.route('**/api/bouquets?*search=Pogi*', async (route) => {
            await new Promise((r) => setTimeout(r, 2500));
            released = true;
            await route.continue();
        });

        await page.fill('#query-search', 'Pogi');
        await page.waitForRequest((req) => req.url().includes('search=Pogi'));
        // old rows stay while the new list loads
        const during = await rowTitles(page);
        expect(during.join('|') === before.join('|'), 'rows were cleared while loading');

        await page.fill('#query-search', 'Best Company');
        // the newer reply shows first
        await page.waitForFunction(() => document.querySelectorAll('main li h3').length === 1, null, { timeout: 5000 });
        expect(!released, 'the slow reply came back too early to test anything');

        // wait for the slow reply to arrive, then give react a moment
        while (!released) {
            await page.waitForTimeout(100);
        }
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(300);

        const after = await rowTitles(page);
        expect(after.length === 1 && after[0] === 'Best Company Ever', 'list shows ' + JSON.stringify(after));
        expect(new URL(page.url()).searchParams.get('search') === 'Best Company', 'url lost the search');
    });

    await check('a query change goes back to page 1', browser, async (page) => {
        await page.goto(APP + '/bouquets?page=2', { waitUntil: 'networkidle' });
        await page.selectOption('#query-category', '2');
        await page.waitForURL((url) => url.searchParams.get('category') === '2');
        expect(!new URL(page.url()).searchParams.has('page'), 'page stayed in the url');
    });

    await check('a 422 shows its message in the query bar', browser, async (page) => {
        await page.goto(APP + '/bouquets?min_price=500&max_price=10', { waitUntil: 'networkidle' });
        const text = await page.locator('[data-lab-new] ul.text-red-600').allTextContents();
        expect(text.join(' ').trim().length > 0, 'no error text under the fields');
    });

    await check('a dead token sends you to /login and back to the page after login', browser, async (page) => {
        await loginFromStart(page, 'member');
        await page.evaluate(() => localStorage.setItem('token', '1|broken'));
        await page.goto(APP + '/profile');
        await waitPath(page, '/login');
        expect(await page.evaluate(() => localStorage.getItem('token')) === null, 'dead token was kept');
        await login(page, 'member');
        await waitPath(page, '/profile');
    });

    await check('a dead api keeps the user logged in', browser, async (page) => {
        await loginFromStart(page, 'member');
        await page.goto(APP + '/orders', { waitUntil: 'networkidle' });
        await page.route(API + '/api/**', (route) => route.abort());
        await page.reload();
        await page.waitForTimeout(800);
        await waitPath(page, '/orders');
        expect(await page.getByRole('button', { name: LOGINS.member.name, exact: true }).isVisible(), 'user name gone from the nav');
        expect(await page.evaluate(() => localStorage.getItem('token')) !== null, 'token was removed');
    });

    await check('guests are sent to /login from member and admin pages', browser, async (page) => {
        for (const target of ['/orders', '/profile', '/posts/submit', '/admin/posts']) {
            await page.goto(APP + target);
            await waitPath(page, '/login');
        }
    });

    await check('a guest opening /admin/posts lands there after an admin login', browser, async (page) => {
        await page.goto(APP + '/admin/posts?page=2');
        await waitPath(page, '/login');
        await login(page, 'admin');
        await waitPath(page, '/admin/posts');
        expect(new URL(page.url()).search === '?page=2', 'query string lost: ' + page.url());
    });

    await check('a member gets the 403 page on /admin/posts', browser, async (page) => {
        await loginFromStart(page, 'member');
        await page.goto(APP + '/admin/posts');
        await page.getByText('You do not have access to this page.').waitFor({ timeout: 5000 });
        expect(await page.title() === 'Forbidden', 'title is ' + await page.title());
    });

    await check('an admin gets the 403 page on /posts/submit', browser, async (page) => {
        await loginFromStart(page, 'admin');
        await page.goto(APP + '/posts/submit');
        await page.getByText('You do not have access to this page.').waitFor({ timeout: 5000 });
    });

    await check('login and /dashboard send each role to its home page', browser, async (page) => {
        await page.goto(APP + '/login');
        await login(page, 'member');
        await waitPath(page, '/orders');
        await page.goto(APP + '/login');
        await waitPath(page, '/orders');
        await page.goto(APP + '/register');
        await waitPath(page, '/orders');
    });

    await check('an admin login lands on /admin/posts', browser, async (page) => {
        await page.goto(APP + '/login');
        await login(page, 'admin');
        await waitPath(page, '/admin/posts');
        await page.goto(APP + '/dashboard');
        await waitPath(page, '/admin/posts');
    });

    await check('logging out from the user menu goes home as a guest', browser, async (page) => {
        await loginFromStart(page, 'member');
        await page.getByRole('button', { name: LOGINS.member.name, exact: true }).click();
        await page.getByText('Log Out').click();
        await waitPath(page, '/');
        await page.getByRole('link', { name: 'Login' }).waitFor({ timeout: 5000 });
        expect(await page.evaluate(() => localStorage.getItem('token')) === null, 'token kept after logout');
    });

    await check('an unknown url shows the 404 page', browser, async (page) => {
        await page.goto(APP + '/no-such-page');
        await page.getByText('Not Found').waitFor({ timeout: 5000 });
        expect(await page.title() === 'Not Found', 'title is ' + await page.title());
    });

    await browser.close();
    stopServers();
    console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILED`);
    process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
    console.error(error.message);
    stopServers();
    process.exit(1);
});
