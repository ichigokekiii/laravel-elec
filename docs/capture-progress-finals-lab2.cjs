// screenshots for the Finals Lab Activity 2 submission: CRUD, search, filter, sort,
// combined, validation and empty states in the react app, plus the php artisan test output.
// usage: node docs/capture-progress-finals-lab2.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken.
// the bouquet it adds is deleted for good at the end, so its photo leaves storage/app/public too.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { APP, API, chromium, startServers, stopServers, expect } = require('./check-react-finals-lab2/servers.cjs');

const root = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'progress-shots-finals-lab2');
const SDD = path.join(root, '.superpowers', 'sdd', '2026-11-30-react-migration');
const PHOTO = path.join(root, 'petal-express', 'public', 'images', 'bouquets', '01.jpg');
const TITLE = 'Lab Demo Roses';

let token = '';
let storageState = null;
const made = new Set();

async function shot(page, name) {
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
    console.log('saved', name + '.png');
}

// opens a page and waits for the bouquet list reply that matches the url
async function openList(page, url) {
    const reply = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/bouquets' && res.request().method() === 'GET');
    await page.goto(APP + url);
    const response = await reply;
    await page.waitForTimeout(400);
    return response;
}

async function toast(page, text) {
    await page.locator('[role="status"]').getByText(text, { exact: true }).waitFor({ timeout: 5000 });
}

function row(page, title) {
    return page.locator('main div.rounded-\\[1\\.5rem\\]').filter({ has: page.getByText(title, { exact: true }) });
}

async function apiCall(method, url) {
    const response = await fetch(API + '/api' + url, { method, headers: { Accept: 'application/json', Authorization: 'Bearer ' + token } });
    return response.status;
}

// the test run as a terminal window: text file plus a screenshot of it
async function testShot(browser) {
    let output;
    try {
        output = execFileSync('php', ['artisan', 'test'], {
            cwd: path.join(root, 'petal-express'),
            // a scratch file, never the real database
            env: { ...process.env, DB_DATABASE: path.join(SDD, 'progress-test.sqlite'), NO_COLOR: '1' },
            encoding: 'utf8',
        });
    } catch (error) {
        output = error.stdout + '\n' + error.stderr;
    }
    const text = '$ cd petal-express\n$ php artisan test\n' + output.replace(/\x1b\[[0-9;]*m/g, '').trimEnd() + '\n';
    fs.writeFileSync(path.join(OUT, 'php-artisan-test.txt'), text);
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const page = await browser.newPage({ viewport: { width: 1100, height: 600 } });
    await page.setContent(`<body style="margin:0;background:#1e1e1e"><div style="background:#2d2d2d;color:#f5f5f5;font:15px Menlo,monospace;padding:10px 16px">Terminal: petal-express</div><pre style="margin:0;padding:16px 24px;color:#d4d4d4;font:13px/1.5 Menlo,monospace;white-space:pre-wrap">${escaped}</pre></body>`);
    await page.screenshot({ path: path.join(OUT, '18-php-artisan-test.png'), fullPage: true });
    await page.close();
    console.log('saved 18-php-artisan-test.png');
    expect(/Tests:\s+\d+ passed/.test(text) && !/failed/i.test(text.split('Tests:')[1] ?? ''), 'php artisan test did not pass');
}

(async () => {
    fs.mkdirSync(OUT, { recursive: true });
    fs.copyFileSync(path.join(SDD, 'react-base.sqlite'), path.join(SDD, 'progress-test.sqlite'));
    await startServers('progress-shots.sqlite');
    const browser = await chromium.launch();

    // log in once through the form and reuse the saved token
    {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.goto(APP + '/login');
        await page.fill('#email', 'admin@test.com');
        await page.fill('#password', '123');
        await page.getByRole('button', { name: 'Log in' }).click();
        await page.waitForURL((url) => url.pathname === '/admin/posts');
        token = await page.evaluate(() => localStorage.getItem('token'));
        storageState = await context.storageState();
        await context.close();
    }

    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, storageState });
    const page = await context.newPage();

    // read
    await openList(page, '/bouquets');
    await shot(page, '01-read-showcase-list');
    await openList(page, '/admin/posts');
    await shot(page, '02-read-admin-list');

    // create
    await page.goto(APP + '/admin/posts/create');
    await page.locator('#category_id option[value="2"]').waitFor({ state: 'attached' });
    await page.fill('#title', TITLE);
    await page.fill('#price', '1499');
    await page.selectOption('#category_id', '2');
    await page.fill('#body', 'Red roses and baby\'s breath, added from the React form.');
    await page.setInputFiles('#image', PHOTO);
    await shot(page, '03-create-form');
    const created = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/bouquets' && res.request().method() === 'POST');
    await page.getByRole('button', { name: 'Save bouquet' }).click();
    const createdReply = await created;
    expect(createdReply.status() === 201, 'create answered ' + createdReply.status());
    const id = (await createdReply.json()).data.id;
    made.add(id);
    await toast(page, 'Bouquet added. Watermark applied.');
    await page.waitForTimeout(600);
    await shot(page, '04-create-saved');

    // update
    await page.goto(APP + `/admin/posts/${id}/edit`);
    await page.locator('#title').waitFor();
    await page.waitForFunction(() => document.querySelector('#title').value !== '');
    await page.fill('#title', TITLE + ' (edited)');
    await page.fill('#price', '1799');
    await shot(page, '05-update-form');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await toast(page, 'Bouquet updated.');
    await page.waitForTimeout(600);
    await shot(page, '06-update-saved');

    // delete with confirmation
    await openList(page, '/admin/posts?search=Lab%20Demo');
    await row(page, TITLE + ' (edited)').getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByText('Move this bouquet to Trash?').waitFor();
    await shot(page, '07-delete-confirm');
    await page.getByRole('dialog').getByRole('button', { name: 'Move to Trash' }).click();
    await toast(page, 'Bouquet moved to Trash.');
    await page.waitForTimeout(600);
    await shot(page, '08-delete-done');

    // search, filter, sort: laravel does the work, the url holds the query
    const queries = [
        ['09-search', '/bouquets?search=rose'],
        ['10-filter-category', '/bouquets?category=2'],
        ['11-filter-price', '/bouquets?min_price=1000&max_price=3000'],
        ['12-sort-price-asc', '/bouquets?sort_by=price&sort_order=asc'],
        ['13-sort-price-desc', '/bouquets?sort_by=price&sort_order=desc'],
        ['14-combined', '/bouquets?category=2&min_price=1000&max_price=3000&sort_by=price&sort_order=asc'],
    ];
    for (const [name, url] of queries) {
        const reply = await openList(page, url);
        expect(reply.status() === 200, `${url} answered ${reply.status()}`);
        await shot(page, name);
    }

    // validation: empty admin form, then a price range laravel refuses
    await page.goto(APP + '/admin/posts/create');
    await page.locator('#title').waitFor();
    await page.getByRole('button', { name: 'Save bouquet' }).click();
    await toast(page, 'Please fix the highlighted fields.');
    await shot(page, '15-validation-form');
    const bad = await openList(page, '/bouquets?min_price=5000&max_price=1000');
    expect(bad.status() === 422, 'min above max answered ' + bad.status());
    await page.getByText('The highest price must be at least the lowest price.').first().waitFor();
    await shot(page, '16-validation-query');

    // empty result
    await openList(page, '/bouquets?search=zzzz-no-such-bouquet');
    await shot(page, '17-empty-result');

    await context.close();
    await testShot(browser);

    for (const bouquetId of made) {
        await apiCall('DELETE', '/bouquets/' + bouquetId);
        expect(await apiCall('DELETE', `/bouquets/${bouquetId}/force`) === 200, 'cleanup failed for ' + bouquetId);
    }

    await browser.close();
    stopServers();
    console.log('done');
})().catch(async (error) => {
    console.error(error.message);
    for (const bouquetId of made) {
        await apiCall('DELETE', '/bouquets/' + bouquetId).catch(() => {});
        await apiCall('DELETE', `/bouquets/${bouquetId}/force`).catch(() => {});
    }
    stopServers();
    process.exit(1);
});
