// browser checks for the admin pages (task 8): add and edit with real photo uploads,
// client and server validation, delete with a confirm, trash restore and delete,
// the last row on the last page, and every query control on the admin list.
// usage: node docs/check-react-finals-lab2/admin.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken. exits 1 on any failure.
// it only edits and deletes bouquets it made itself, because laravel deletes the old photo
// file from storage/app/public, which the real database shares.
const fs = require('fs');
const path = require('path');
const { APP, API, chromium, startServers, stopServers, expect } = require('./servers.cjs');

const root = path.join(__dirname, '..', '..');
const PHOTO = path.join(root, 'petal-express', 'public', 'images', 'bouquets', '01.jpg');
const PRODUCTS = path.join(root, 'petal-express', 'storage', 'app', 'public', 'products');
const FIX_FIELDS = 'Please fix the highlighted fields.';

let failures = 0;
let token = '';
let storageState = null;
// every bouquet this script made, removed again at the end
const made = new Set();

async function check(name, browser, fn) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, storageState });
    const page = await context.newPage();
    try {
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

// straight to the api with the admin token, for setup and for reading what laravel saved
async function apiCall(method, url, body) {
    const response = await fetch(API + '/api' + url, {
        method,
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token },
        body,
    });
    return { status: response.status, body: await response.json() };
}

async function makeBouquet(title, price = '1500') {
    const data = new FormData();
    data.append('title', title);
    data.append('body', 'Made by the admin check.');
    data.append('price', price);
    data.append('category_id', '2');
    data.append('image', new Blob([fs.readFileSync(PHOTO)], { type: 'image/jpeg' }), '01.jpg');
    const { status, body } = await apiCall('POST', '/bouquets', data);
    expect(status === 201, 'setup create answered ' + status);
    made.add(body.data.id);
    return body.data;
}

// the next GET /api/bouquets list reply whose query matches, as { params, body }
async function listReply(page, wanted = {}) {
    const response = await page.waitForResponse((res) => {
        const url = new URL(res.url());
        if (url.pathname !== '/api/bouquets' || res.request().method() !== 'GET') {
            return false;
        }
        return Object.entries(wanted).every(([key, value]) => url.searchParams.get(key) === value);
    }, { timeout: 5000 });
    const params = Object.fromEntries(new URL(response.url()).searchParams);
    const body = await response.json();
    await page.waitForTimeout(300);
    return { params, body };
}

async function openList(page, search = '') {
    const first = listReply(page);
    await page.goto(APP + '/admin/posts' + search);
    return first;
}

// the admin rows on screen: title, price and category line
async function rows(page) {
    return page.evaluate(() => Array.from(document.querySelectorAll('main div.rounded-\\[1\\.5rem\\]')).map((row) => {
        const lines = row.querySelectorAll('p');
        return { title: lines[0].textContent.trim(), price: lines[1].textContent.trim(), meta: lines[2].textContent.trim() };
    }));
}

function row(page, title) {
    return page.locator('main div.rounded-\\[1\\.5rem\\]').filter({ has: page.getByText(title, { exact: true }) });
}

function sameTitles(list, body) {
    const shown = list.map((item) => item.title).join('|');
    const sent = body.data.map((item) => item.title).join('|');
    expect(shown === sent, `screen shows ${shown} but laravel sent ${sent}`);
}

function priceOf(label) {
    return BigInt(label.replace(/\D/g, ''));
}

function inOrder(values, compare, label) {
    for (let i = 1; i < values.length; i++) {
        expect(compare(values[i - 1], values[i]) <= 0, `${label} out of order at ${i}: ${values[i - 1]} then ${values[i]}`);
    }
}

const byValue = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// counts every request to a url while fn runs
async function countRequests(page, method, pathname, fn) {
    let count = 0;
    const listener = (request) => {
        if (request.method() === method && new URL(request.url()).pathname === pathname) {
            count++;
        }
    };
    page.on('request', listener);
    await fn();
    await page.waitForTimeout(500);
    page.off('request', listener);
    return count;
}

// the error list in the field's wrapper. price sits one div deeper, next to the ₱ span
async function errorUnder(page, id) {
    const depth = id === 'price' ? 2 : 1;
    return (await page.locator(`#${id}`).locator(`xpath=ancestor::div[${depth}]/ul`).textContent()).trim();
}

async function fillForm(page, values) {
    await page.fill('#title', values.title);
    await page.fill('#price', values.price);
    await page.selectOption('#category_id', values.category_id);
    await page.fill('#body', values.body);
}

async function toast(page, text) {
    await page.locator('[role="status"]').getByText(text, { exact: true }).waitFor({ timeout: 3000 });
}

(async () => {
    const productsBefore = fs.readdirSync(PRODUCTS).length;
    await startServers('react-check-admin.sqlite');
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

    let createdId = null;

    await check('adding a bouquet with a jpg saves it and shows it first with a toast', browser, async (page) => {
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#category_id option[value="3"]').waitFor({ state: 'attached' });
        await fillForm(page, { title: 'Check Added Bouquet', price: '1299', category_id: '3', body: 'A real jpg upload.' });
        await page.setInputFiles('#image', PHOTO);
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/bouquets' && res.request().method() === 'POST');
        const list = listReply(page);
        await page.getByRole('button', { name: 'Save bouquet' }).click();
        const response = await reply;
        expect(response.status() === 201, 'laravel answered ' + response.status());
        const saved = (await response.json()).data;
        createdId = saved.id;
        made.add(createdId);
        expect(saved.image && saved.image.startsWith('products/'), 'no photo saved: ' + saved.image);
        await page.waitForURL((url) => url.pathname === '/admin/posts');
        await toast(page, 'Bouquet added. Watermark applied.');
        await list;
        const first = (await rows(page))[0];
        expect(first.title === 'Check Added Bouquet', 'first row is ' + first.title);
        expect(first.price === '₱1,299' && first.meta === 'Sympathy · Added by admin', 'row shows ' + JSON.stringify(first));
        const thumb = await page.locator('main button[aria-label="Preview photo of Check Added Bouquet"] img').getAttribute('src');
        expect(thumb.endsWith('/storage/' + saved.image), 'thumb is ' + thumb);
    });

    await check('editing without a photo keeps the photo', browser, async (page) => {
        const before = (await apiCall('GET', '/bouquets/' + createdId)).body.data;
        await page.goto(APP + `/admin/posts/${createdId}/edit`);
        await page.locator('#title').waitFor();
        expect(await page.inputValue('#title') === 'Check Added Bouquet', 'title not filled');
        expect(await page.inputValue('#category_id') === '3', 'category not picked');
        await page.getByRole('button', { name: 'Preview photo of Check Added Bouquet' }).waitFor({ timeout: 3000 });
        await page.fill('#title', 'Check Edited Bouquet');
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}`);
        await page.getByRole('button', { name: 'Save changes' }).click();
        const response = await reply;
        expect(response.status() === 200, 'laravel answered ' + response.status());
        const sent = response.request().postData() ?? '';
        expect(sent.includes('name="_method"') && !sent.includes('name="image"'), 'request sent a photo or no _method');
        await page.waitForURL((url) => url.pathname === '/admin/posts');
        await toast(page, 'Bouquet updated.');
        const after = (await apiCall('GET', '/bouquets/' + createdId)).body.data;
        expect(after.title === 'Check Edited Bouquet', 'title is ' + after.title);
        expect(after.image === before.image, `photo changed from ${before.image} to ${after.image}`);
    });

    await check('editing with a photo replaces the photo', browser, async (page) => {
        const before = (await apiCall('GET', '/bouquets/' + createdId)).body.data;
        await page.goto(APP + `/admin/posts/${createdId}/edit`);
        await page.locator('#title').waitFor();
        await page.setInputFiles('#image', PHOTO);
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}`);
        await page.getByRole('button', { name: 'Save changes' }).click();
        expect((await reply).status() === 200, 'save failed');
        await toast(page, 'Bouquet updated.');
        const after = (await apiCall('GET', '/bouquets/' + createdId)).body.data;
        expect(after.image && after.image !== before.image, 'photo did not change');
        expect(!fs.existsSync(path.join(PRODUCTS, path.basename(before.image))), 'old photo file was not removed');
    });

    await check('a 19 digit price shows exactly in the list and the edit form', browser, async (page) => {
        await openList(page);
        const reply = listReply(page, { search: 'AKO' });
        await page.fill('#query-search', 'AKO');
        await reply;
        const ako = (await rows(page)).find((item) => item.title === 'AKO');
        expect(ako && ako.price === '₱9,223,372,036,854,775,807', 'AKO shows ' + JSON.stringify(ako));
        await row(page, 'AKO').getByRole('link', { name: 'Edit' }).click();
        await page.waitForURL((url) => url.pathname === '/admin/posts/108/edit');
        await page.locator('#title').waitFor();
        expect(await page.inputValue('#price') === '9223372036854775807', 'price field is ' + await page.inputValue('#price'));
        // postrequest allows 16 digits, so this row cannot be saved as is (blade was the same)
        const sent = await countRequests(page, 'POST', '/api/bouquets/108', () => page.getByRole('button', { name: 'Save changes' }).click());
        expect(sent === 0, 'a request was sent');
        expect(await errorUnder(page, 'price') === 'Use up to 16 digits, with no decimals.', 'no price error');
        expect((await apiCall('GET', '/bouquets/108')).body.data.price === '9223372036854775807', 'price changed in laravel');
    });

    await check('a 16 digit price above the js safe integer stays exact after save', browser, async (page) => {
        await page.goto(APP + `/admin/posts/${createdId}/edit`);
        await page.locator('#title').waitFor();
        // a pasted value loses letters and decimals, like blade's oninput
        await page.fill('#price', '9a999.5');
        expect(await page.inputValue('#price') === '9999', 'filter left ' + await page.inputValue('#price'));
        await page.fill('#price', '9007199254740993');
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}`);
        await page.getByRole('button', { name: 'Save changes' }).click();
        const saved = (await (await reply).json()).data;
        expect(saved.price === '9007199254740993', 'laravel saved ' + saved.price);
        await page.waitForURL((url) => url.pathname === '/admin/posts');
        await page.goto(APP + `/admin/posts/${createdId}/edit`);
        await page.locator('#title').waitFor();
        expect(await page.inputValue('#price') === '9007199254740993', 'edit form shows ' + await page.inputValue('#price'));
        await openList(page, '?search=Check%20Edited');
        const shown = (await rows(page)).find((item) => item.title === 'Check Edited Bouquet');
        expect(shown.price === '₱9,007,199,254,740,993', 'list shows ' + shown.price);
    });

    await check('client checks show postrequest messages and send nothing', browser, async (page) => {
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#title').waitFor();
        await page.fill('#body', '   ');
        const sent = await countRequests(page, 'POST', '/api/bouquets', () => page.getByRole('button', { name: 'Save bouquet' }).click());
        expect(sent === 0, 'a request was sent');
        await toast(page, FIX_FIELDS);
        const wanted = {
            title: 'Please give the bouquet a name.',
            price: 'Please add a price.',
            category_id: 'Please pick a category.',
            body: 'Please add a short description.',
            image: 'Please upload a photo for this bouquet.',
        };
        for (const [id, message] of Object.entries(wanted)) {
            const shown = await errorUnder(page, id);
            expect(shown === message, `${id} shows "${shown}"`);
        }
        await page.setInputFiles('#image', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a photo') });
        await page.getByRole('button', { name: 'Save bouquet' }).click();
        expect(await errorUnder(page, 'image') === 'Use JPG, PNG, or WebP.', 'no type error');
    });

    await check('a photo over 3 MB is stopped before sending', browser, async (page) => {
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#category_id option[value="2"]').waitFor({ state: 'attached' });
        await fillForm(page, { title: 'Too Big', price: '100', category_id: '2', body: 'Oversize photo.' });
        const big = Buffer.alloc(3 * 1024 * 1024 + 1);
        fs.readFileSync(PHOTO).copy(big);
        await page.setInputFiles('#image', { name: 'big.jpg', mimeType: 'image/jpeg', buffer: big });
        const sent = await countRequests(page, 'POST', '/api/bouquets', () => page.getByRole('button', { name: 'Save bouquet' }).click());
        expect(sent === 0, 'a request was sent');
        expect(await errorUnder(page, 'image') === 'The photo must be 3 MB or smaller.', 'no size error');
        await toast(page, FIX_FIELDS);
    });

    await check('a laravel 422 shows under the field with the toast', browser, async (page) => {
        // a category laravel does not know gets past the client check
        await page.route('**/api/categories', async (route) => {
            const response = await route.fetch();
            const body = await response.json();
            body.data.push({ id: 99999, name: 'Ghost', posts_count: 0 });
            await route.fulfill({ response, json: body });
        });
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#category_id option[value="99999"]').waitFor({ state: 'attached' });
        await fillForm(page, { title: 'Ghost Bouquet', price: '100', category_id: '99999', body: 'Bad category.' });
        await page.setInputFiles('#image', PHOTO);
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/bouquets' && res.request().method() === 'POST');
        await page.getByRole('button', { name: 'Save bouquet' }).click();
        expect((await reply).status() === 422, 'laravel did not answer 422');
        await toast(page, FIX_FIELDS);
        expect(await errorUnder(page, 'category_id') === 'That category is not in the list.', 'no category error');
        expect(new URL(page.url()).pathname === '/admin/posts/create', 'left the form');
        expect(await page.inputValue('#title') === 'Ghost Bouquet', 'typed name lost');
        expect(await page.getByRole('button', { name: 'Save bouquet' }).isEnabled(), 'button still disabled');
    });

    await check('a 413 shows the photo size message', browser, async (page) => {
        await page.route('**/api/bouquets', (route) => (route.request().method() === 'POST'
            ? route.fulfill({ status: 413, contentType: 'text/html', body: 'Payload Too Large' })
            : route.continue()));
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#category_id option[value="2"]').waitFor({ state: 'attached' });
        await fillForm(page, { title: 'Big Upload', price: '100', category_id: '2', body: 'Server says too large.' });
        await page.setInputFiles('#image', PHOTO);
        await page.getByRole('button', { name: 'Save bouquet' }).click();
        await toast(page, FIX_FIELDS);
        expect(await errorUnder(page, 'image') === 'The photo must be 3 MB or smaller.', 'no size error');
    });

    await check('the save button is disabled while saving', browser, async (page) => {
        let release;
        const held = new Promise((resolve) => { release = resolve; });
        await page.route('**/api/bouquets', async (route) => {
            if (route.request().method() !== 'POST') {
                return route.continue();
            }
            await held;
            return route.fulfill({ status: 422, json: { message: 'x', errors: { title: ['Held.'] } } });
        });
        await page.goto(APP + '/admin/posts/create');
        await page.locator('#category_id option[value="2"]').waitFor({ state: 'attached' });
        await fillForm(page, { title: 'Slow Save', price: '100', category_id: '2', body: 'Slow.' });
        await page.setInputFiles('#image', PHOTO);
        await page.getByRole('button', { name: 'Save bouquet' }).click();
        await page.waitForTimeout(200);
        expect(await page.getByRole('button', { name: 'Save bouquet' }).isDisabled(), 'button not disabled while saving');
        release();
        await page.getByText('Held.').waitFor({ timeout: 3000 });
        expect(await page.getByRole('button', { name: 'Save bouquet' }).isEnabled(), 'button not enabled again');
    });

    await check('cancel and escape close the delete dialog and delete nothing', browser, async (page) => {
        await openList(page, '?search=Check%20Edited');
        const sent = await countRequests(page, 'DELETE', `/api/bouquets/${createdId}`, async () => {
            await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Delete' }).click();
            const dialog = page.getByRole('dialog');
            await dialog.getByText('Move this bouquet to Trash?').waitFor({ timeout: 3000 });
            expect((await dialog.locator('p').textContent()).includes('Check Edited Bouquet'), 'dialog does not name the bouquet');
            await dialog.getByRole('button', { name: 'Cancel' }).click();
            await dialog.waitFor({ state: 'detached' });
            await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Delete' }).click();
            await page.getByRole('dialog').waitFor();
            await page.keyboard.press('Escape');
            await page.getByRole('dialog').waitFor({ state: 'detached' });
        });
        expect(sent === 0, 'a delete was sent');
        expect((await rows(page)).some((item) => item.title === 'Check Edited Bouquet'), 'row is gone');
    });

    await check('confirming delete moves the bouquet to trash and reloads the list', browser, async (page) => {
        await openList(page);
        const countBefore = Number((await page.getByRole('link', { name: /^Trash \(\d+\)$/ }).textContent()).match(/\d+/)[0]);
        const search = listReply(page, { search: 'Check Edited' });
        await page.fill('#query-search', 'Check Edited');
        await search;
        await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Delete' }).click();
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}` && res.request().method() === 'DELETE');
        const reload = listReply(page, { search: 'Check Edited' });
        await page.getByRole('dialog').getByRole('button', { name: 'Move to Trash' }).click();
        expect((await reply).status() === 200, 'delete failed');
        await toast(page, 'Bouquet moved to Trash.');
        await reload;
        expect(!(await rows(page)).some((item) => item.title === 'Check Edited Bouquet'), 'row still listed');
        await page.getByRole('link', { name: `Trash (${countBefore + 1})` }).waitFor({ timeout: 3000 });
    });

    await check('restore brings the bouquet back to the showcase', browser, async (page) => {
        await page.goto(APP + '/admin/posts/trash');
        await row(page, 'Check Edited Bouquet').waitFor({ timeout: 3000 });
        expect(await row(page, 'Check Edited Bouquet').getByText(/^Deleted .+ ago$/).count() === 1, 'no Deleted ... ago line');
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}/restore`);
        await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Restore' }).click();
        expect((await reply).status() === 200, 'restore failed');
        await toast(page, 'Bouquet restored.');
        await row(page, 'Check Edited Bouquet').waitFor({ state: 'detached', timeout: 3000 });
        const after = await apiCall('GET', '/bouquets/' + createdId);
        expect(after.status === 200 && after.body.data.deleted_at === null, 'not live again');
    });

    await check('trash delete asks first, then deletes for good', browser, async (page) => {
        expect((await apiCall('DELETE', '/bouquets/' + createdId)).status === 200, 'setup trash failed');
        await page.goto(APP + '/admin/posts/trash');
        await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Delete' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByText('Delete this bouquet?').waitFor({ timeout: 3000 });
        expect((await dialog.locator('p').textContent()).trim() === 'Check Edited Bouquet and its photo will be removed. This cannot be undone.', 'dialog text changed');
        await dialog.getByRole('button', { name: 'Cancel' }).click();
        await dialog.waitFor({ state: 'detached' });
        expect((await apiCall('GET', '/bouquets/trash')).body.data.some((item) => item.id === createdId), 'cancel removed it');

        await row(page, 'Check Edited Bouquet').getByRole('button', { name: 'Delete' }).click();
        const reply = page.waitForResponse((res) => new URL(res.url()).pathname === `/api/bouquets/${createdId}/force`);
        await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
        expect((await reply).status() === 200, 'force delete failed');
        await toast(page, 'Bouquet deleted.');
        await row(page, 'Check Edited Bouquet').waitFor({ state: 'detached', timeout: 3000 });
        expect((await apiCall('GET', '/bouquets/' + createdId)).status === 404, 'still in laravel');
        made.delete(createdId);
    });

    await check('deleting the only row on the last page goes back one page', browser, async (page) => {
        for (let i = 1; i <= 11; i++) {
            await makeBouquet(`Lastpage Check ${String(i).padStart(2, '0')}`);
        }
        const { body } = await openList(page, '?search=Lastpage%20Check&page=2');
        expect(body.meta.current_page === 2 && body.data.length === 1, 'page 2 has ' + body.data.length + ' rows');
        const only = (await rows(page))[0].title;
        await row(page, only).getByRole('button', { name: 'Delete' }).click();
        const empty = listReply(page, { search: 'Lastpage Check', page: '2' });
        const back = page.waitForResponse((res) => {
            const url = new URL(res.url());
            return url.pathname === '/api/bouquets' && url.searchParams.get('search') === 'Lastpage Check' && !url.searchParams.has('page');
        }, { timeout: 5000 });
        await page.getByRole('dialog').getByRole('button', { name: 'Move to Trash' }).click();
        expect((await empty).body.data.length === 0, 'page 2 still had rows');
        const backBody = await (await back).json();
        await page.waitForTimeout(300);
        expect(new URL(page.url()).searchParams.get('page') === null, 'url still on page ' + new URL(page.url()).searchParams.get('page'));
        const list = await rows(page);
        expect(list.length === 10, `${list.length} rows on page 1`);
        sameTitles(list, backBody);
        expect(await page.getByText('No bouquets in the showcase yet.').count() === 0, 'empty message shown');
    });

    await check('admin search sends search= and per_page=10', browser, async (page) => {
        await openList(page);
        const reply = listReply(page, { search: 'Pogi' });
        await page.fill('#query-search', 'Pogi');
        const { params, body } = await reply;
        expect(params.per_page === '10', 'per_page is ' + params.per_page);
        const list = await rows(page);
        expect(list.length > 0 && list.length <= 10, `${list.length} rows`);
        sameTitles(list, body);
    });

    await check('admin category filter shows only that category', browser, async (page) => {
        await openList(page);
        const reply = listReply(page, { category: '2' });
        await page.selectOption('#query-category', '2');
        const { body } = await reply;
        const list = await rows(page);
        expect(list.length > 0 && list.every((item) => item.meta.startsWith('Anniversary')), 'rows not all Anniversary');
        sameTitles(list, body);
    });

    await check('admin price range shows prices inside it', browser, async (page) => {
        await openList(page);
        await page.fill('#query-min-price', '1000');
        const reply = listReply(page, { min_price: '1000', max_price: '2000' });
        await page.fill('#query-max-price', '2000');
        const { body } = await reply;
        const list = await rows(page);
        expect(list.length > 0, 'no rows');
        sameTitles(list, body);
        list.forEach((item) => {
            const price = priceOf(item.price);
            expect(price >= 1000n && price <= 2000n, `${item.title} costs ${item.price}`);
        });
    });

    for (const [sortBy, order] of [['price', 'asc'], ['price', 'desc'], ['title', 'asc'], ['title', 'desc']]) {
        await check(`admin sort by ${sortBy} ${order}`, browser, async (page) => {
            await openList(page);
            let reply = listReply(page, { sort_by: sortBy });
            await page.selectOption('#query-sort-by', sortBy);
            let result = await reply;
            if (order === 'desc') {
                reply = listReply(page, { sort_by: sortBy, sort_order: 'desc' });
                await page.selectOption('#query-sort-order', 'desc');
                result = await reply;
            }
            expect((result.params.sort_order ?? 'asc') === order, 'request sort_order is ' + result.params.sort_order);
            const list = await rows(page);
            expect(list.length === 10, `${list.length} rows`);
            sameTitles(list, result.body);
            const values = sortBy === 'price' ? list.map((item) => priceOf(item.price)) : list.map((item) => item.title);
            inOrder(values, order === 'asc' ? byValue : (a, b) => byValue(b, a), sortBy);
        });
    }

    await check('admin combined query and Reset', browser, async (page) => {
        await openList(page);
        await page.selectOption('#query-category', '4');
        await page.fill('#query-min-price', '1000');
        await page.fill('#query-max-price', '3000');
        await page.waitForTimeout(600);
        await page.selectOption('#query-sort-by', 'price');
        const reply = listReply(page, { search: 'e', category: '4', min_price: '1000', max_price: '3000', sort_by: 'price', sort_order: 'desc' });
        await page.selectOption('#query-sort-order', 'desc');
        await page.fill('#query-search', 'e');
        const { body } = await reply;
        const list = await rows(page);
        expect(list.length > 0, 'no rows');
        sameTitles(list, body);
        list.forEach((item) => {
            const price = priceOf(item.price);
            expect(item.meta.startsWith('Thank You'), `${item.title} is ${item.meta}`);
            expect(price >= 1000n && price <= 3000n, `${item.title} costs ${item.price}`);
        });
        inOrder(list.map((item) => priceOf(item.price)), (a, b) => byValue(b, a), 'price');

        const reset = listReply(page);
        await page.getByRole('button', { name: 'Reset' }).click();
        const { params, body: resetBody } = await reset;
        expect(Object.keys(params).join(',') === 'per_page', 'reset sent ' + JSON.stringify(params));
        expect(new URL(page.url()).search === '', 'url still has ' + new URL(page.url()).search);
        for (const id of ['#query-search', '#query-category', '#query-min-price', '#query-max-price', '#query-sort-by']) {
            expect(await page.inputValue(id) === '', id + ' was not cleared');
        }
        sameTitles(await rows(page), resetBody);
    });

    // remove what this script made: trash first, then delete for good, which also removes the photo
    for (const id of made) {
        await apiCall('DELETE', '/bouquets/' + id);
        await apiCall('DELETE', `/bouquets/${id}/force`);
    }
    const productsAfter = fs.readdirSync(PRODUCTS).length;
    if (productsAfter !== productsBefore) {
        failures++;
        console.log(`FAIL storage/app/public/products had ${productsBefore} files, now ${productsAfter}`);
    }

    await browser.close();
    stopServers();
    console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILED`);
    process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
    console.error(error.message);
    stopServers();
    process.exit(1);
});
