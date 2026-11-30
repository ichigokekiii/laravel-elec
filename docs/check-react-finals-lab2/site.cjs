// browser checks for the public site pages (task 6): the showcase query bar and pills,
// home, the bouquet page and its 404, and the contact form.
// every list check looks at the screen and at the query string laravel received.
// usage: node docs/check-react-finals-lab2/site.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken. exits 1 on any failure.
const { APP, chromium, startServers, stopServers, expect } = require('./servers.cjs');

let failures = 0;

async function check(name, browser, fn) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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
    // let react draw the reply
    await page.waitForTimeout(300);
    return { params, body };
}

// open the showcase and wait for its first list
async function openShowcase(page, search = '') {
    const first = listReply(page);
    await page.goto(APP + '/bouquets' + search);
    return first;
}

// the rows on screen: title, category line and price
async function rows(page) {
    return page.evaluate(() => Array.from(document.querySelectorAll('main ul li a')).filter((a) => a.querySelector('h3')).map((a) => {
        const lines = a.querySelectorAll('p');
        return { title: a.querySelector('h3').textContent.trim(), meta: lines[0].textContent.trim(), price: lines[1].textContent.trim() };
    }));
}

// a category pill above the list
function pill(page, name) {
    return page.locator('main div.flex-wrap.gap-3 > a').filter({ hasText: name });
}

// "₱1,299" as a BigInt, so 19 digit prices compare exactly
function priceOf(label) {
    return BigInt(label.replace(/\D/g, ''));
}

function sameTitles(list, body) {
    const shown = list.map((row) => row.title).join('|');
    const sent = body.data.map((item) => item.title).join('|');
    expect(shown === sent, `screen shows ${shown} but laravel sent ${sent}`);
}

function inOrder(values, compare, label) {
    for (let i = 1; i < values.length; i++) {
        expect(compare(values[i - 1], values[i]) <= 0, `${label} out of order at ${i}: ${values[i - 1]} then ${values[i]}`);
    }
}

const byNumber = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// sqlite compares text byte by byte, the same as js < for these titles
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

(async () => {
    await startServers('react-check-site.sqlite');
    const browser = await chromium.launch();

    await check('home shows the six newest and the count from meta.total', browser, async (page) => {
        const reply = listReply(page, { per_page: '6' });
        await page.goto(APP + '/');
        const { params, body } = await reply;
        expect(Object.keys(params).join(',') === 'per_page', 'home sent ' + JSON.stringify(params));
        const list = await rows(page);
        expect(list.length === 6, `home shows ${list.length} rows`);
        sameTitles(list, body);
        await page.getByText(`${body.meta.total} bouquets in the showcase. Six of the newest are below.`).waitFor({ timeout: 3000 });
        expect(await page.title() === 'Home | Petal Express', 'title is ' + await page.title());
    });

    await check('search sends search= and shows only what laravel matched', browser, async (page) => {
        await openShowcase(page);
        const reply = listReply(page, { search: 'Pogi' });
        await page.fill('#query-search', 'Pogi');
        const { body } = await reply;
        const list = await rows(page);
        expect(list.length > 0, 'no rows for Pogi');
        sameTitles(list, body);
        expect(list.some((row) => /pogi/i.test(row.title)), 'no title has Pogi in it');
        expect(new URL(page.url()).searchParams.get('search') === 'Pogi', 'url lost the search');
    });

    await check('a category pill and the dropdown share category=', browser, async (page) => {
        await openShowcase(page);
        let reply = listReply(page, { category: '2' });
        await pill(page, 'Anniversary').click();
        await reply;
        let list = await rows(page);
        expect(list.length > 0 && list.every((row) => row.meta === 'Anniversary'), 'rows not all Anniversary: ' + JSON.stringify(list.map((r) => r.meta)));
        expect(await page.inputValue('#query-category') === '2', 'dropdown did not follow the pill');
        expect(await pill(page, 'Anniversary').getAttribute('class').then((c) => c.includes('bg-accent')), 'Anniversary pill not active');

        reply = listReply(page, { category: '3' });
        await page.selectOption('#query-category', '3');
        await reply;
        list = await rows(page);
        expect(list.length > 0 && list.every((row) => row.meta === 'Sympathy'), 'rows not all Sympathy');
        expect(await pill(page, 'Sympathy').getAttribute('class').then((c) => c.includes('bg-accent')), 'Sympathy pill not active after the dropdown');
        expect(await pill(page, /^All/).getAttribute('class').then((c) => !c.includes('bg-accent')), 'All pill still active');
    });

    await check('price range sends min_price and max_price and shows prices inside it', browser, async (page) => {
        await openShowcase(page);
        await page.fill('#query-min-price', '1000');
        const reply = listReply(page, { min_price: '1000', max_price: '2000' });
        await page.fill('#query-max-price', '2000');
        const { body } = await reply;
        const list = await rows(page);
        expect(list.length > 0, 'no rows between 1000 and 2000');
        sameTitles(list, body);
        list.forEach((row) => {
            const price = priceOf(row.price);
            expect(price >= 1000n && price <= 2000n, `${row.title} costs ${row.price}`);
        });
    });

    for (const [sortBy, order] of [['price', 'asc'], ['price', 'desc'], ['title', 'asc'], ['title', 'desc']]) {
        await check(`sort by ${sortBy} ${order} sends sort_by=${sortBy}&sort_order=${order}`, browser, async (page) => {
            await openShowcase(page);
            let reply = listReply(page, { sort_by: sortBy });
            await page.selectOption('#query-sort-by', sortBy);
            let result = await reply;
            if (order === 'desc') {
                reply = listReply(page, { sort_by: sortBy, sort_order: 'desc' });
                await page.selectOption('#query-sort-order', 'desc');
                result = await reply;
            }
            // asc is the default, so the first request may leave sort_order out
            expect((result.params.sort_order ?? 'asc') === order, 'request sort_order is ' + result.params.sort_order);
            const list = await rows(page);
            expect(list.length === 9, `${list.length} rows`);
            sameTitles(list, result.body);
            const values = sortBy === 'price' ? list.map((row) => priceOf(row.price)) : list.map((row) => row.title);
            const compare = sortBy === 'price' ? byNumber : byText;
            inOrder(values, order === 'asc' ? compare : (a, b) => compare(b, a), sortBy);
        });
    }

    await check('combined search, category, price and sort all reach laravel', browser, async (page) => {
        await openShowcase(page);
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
        expect(list.length > 0, 'combined query shows no rows');
        sameTitles(list, body);
        list.forEach((row) => {
            const price = priceOf(row.price);
            expect(row.meta === 'Thank You', `${row.title} is ${row.meta}`);
            expect(price >= 1000n && price <= 3000n, `${row.title} costs ${row.price}`);
        });
        inOrder(list.map((row) => priceOf(row.price)), (a, b) => byNumber(b, a), 'price');
    });

    await check('a search with no match shows the empty message', browser, async (page) => {
        await openShowcase(page);
        const reply = listReply(page, { search: 'no such bouquet zzz' });
        await page.fill('#query-search', 'no such bouquet zzz');
        const { body } = await reply;
        expect(body.data.length === 0, 'laravel matched something');
        await page.getByText('New blooms are on the way. Check back soon.').waitFor({ timeout: 3000 });
        expect((await rows(page)).length === 0, 'rows still on screen');
    });

    await check('Reset clears the url, the fields and the request', browser, async (page) => {
        await openShowcase(page, '?search=a&category=3&min_price=1&max_price=5000&sort_by=price&sort_order=desc');
        const reply = listReply(page);
        await page.getByRole('button', { name: 'Reset' }).click();
        const { params, body } = await reply;
        expect(Object.keys(params).join(',') === 'per_page', 'reset sent ' + JSON.stringify(params));
        expect(new URL(page.url()).search === '', 'url still has ' + new URL(page.url()).search);
        for (const id of ['#query-search', '#query-category', '#query-min-price', '#query-max-price', '#query-sort-by']) {
            expect(await page.inputValue(id) === '', id + ' was not cleared');
        }
        sameTitles(await rows(page), body);
        expect(await pill(page, /^All/).getAttribute('class').then((c) => c.includes('bg-accent')), 'All pill not active');
    });

    await check('browser Back goes to the previous query', browser, async (page) => {
        await openShowcase(page);
        let reply = listReply(page, { category: '2' });
        await page.selectOption('#query-category', '2');
        const before = await reply;
        reply = listReply(page, { category: '2', sort_by: 'title' });
        await page.selectOption('#query-sort-by', 'title');
        await reply;

        reply = listReply(page, { category: '2' });
        await page.goBack();
        const { params } = await reply;
        expect(params.sort_by === undefined, 'back still sent sort_by');
        expect(new URL(page.url()).search === '?category=2', 'url after back is ' + new URL(page.url()).search);
        expect(await page.inputValue('#query-sort-by') === '', 'sort field did not follow back');
        expect(await page.inputValue('#query-category') === '2', 'category field lost');
        sameTitles(await rows(page), before.body);
    });

    await check('refresh keeps the query in the fields and the request', browser, async (page) => {
        const query = '?search=a&category=3&sort_by=price&sort_order=desc';
        await openShowcase(page, query);
        const reply = listReply(page);
        await page.reload();
        const { params, body } = await reply;
        expect(params.search === 'a' && params.category === '3' && params.sort_by === 'price' && params.sort_order === 'desc', 'reload sent ' + JSON.stringify(params));
        expect(new URL(page.url()).search === query, 'url changed to ' + new URL(page.url()).search);
        expect(await page.inputValue('#query-search') === 'a', 'search field empty after reload');
        expect(await page.inputValue('#query-category') === '3', 'category field empty after reload');
        expect(await page.inputValue('#query-sort-by') === 'price', 'sort field empty after reload');
        expect(await page.inputValue('#query-sort-order') === 'desc', 'direction field wrong after reload');
        sameTitles(await rows(page), body);
    });

    await check('page 2 keeps the category and sends page=2', browser, async (page) => {
        await openShowcase(page, '?category=5');
        const reply = listReply(page, { category: '5', page: '2' });
        await page.getByRole('link', { name: '2', exact: true }).click();
        const { body } = await reply;
        expect(body.meta.current_page === 2, 'laravel sent page ' + body.meta.current_page);
        sameTitles(await rows(page), body);
    });

    await check('a row opens its bouquet page with the bouquet title', browser, async (page) => {
        await openShowcase(page);
        await page.getByRole('link', { name: /Best Company Ever/ }).click();
        await page.waitForURL((url) => url.pathname === '/bouquets/118');
        await page.locator('h1', { hasText: 'Best Company Ever' }).waitFor({ timeout: 3000 });
        await page.getByText('₱99,999').waitFor({ timeout: 3000 });
        expect(await page.title() === 'Best Company Ever | Petal Express', 'title is ' + await page.title());
    });

    await check('a missing bouquet shows the 404 page', browser, async (page) => {
        const reply = page.waitForResponse((res) => res.url().endsWith('/api/bouquets/999999'));
        await page.goto(APP + '/bouquets/999999');
        expect((await reply).status() === 404, 'laravel did not answer 404');
        await page.getByText('Not Found').waitFor({ timeout: 3000 });
        expect(await page.title() === 'Not Found', 'title is ' + await page.title());
    });

    await check('contact errors show under the field, keep the typed values and toast', browser, async (page) => {
        await page.goto(APP + '/contact');
        const longName = 'a'.repeat(101);
        await page.fill('#name', longName);
        await page.fill('#email', 'parity@test.com');
        await page.fill('#message', 'Hello there.');
        const reply = page.waitForResponse((res) => res.url().endsWith('/api/contact'));
        await page.getByRole('button', { name: 'Send message' }).click();
        expect((await reply).status() === 422, 'laravel did not answer 422');
        await page.getByText('Please fix the highlighted fields.').waitFor({ timeout: 3000 });
        const nameError = await page.locator('#name + ul.text-red-600').textContent();
        expect(nameError.trim().length > 0, 'no error under name');
        expect(await page.inputValue('#name') === longName, 'name was cleared');
        expect(await page.inputValue('#message') === 'Hello there.', 'message was cleared');
    });

    await check('contact success toasts and clears the fields', browser, async (page) => {
        await page.goto(APP + '/contact');
        await page.fill('#name', 'Parity Check');
        await page.fill('#email', 'parity@test.com');
        await page.fill('#message', 'Hello from the check.');
        const reply = page.waitForResponse((res) => res.url().endsWith('/api/contact'));
        await page.getByRole('button', { name: 'Send message' }).click();
        const response = await reply;
        expect(response.status() === 200, 'laravel answered ' + response.status());
        expect(JSON.parse(response.request().postData()).name === 'Parity Check', 'form values not sent');
        await page.getByText('Thanks! We got your message and will reply soon.').waitFor({ timeout: 3000 });
        for (const id of ['#name', '#email', '#message']) {
            expect(await page.inputValue(id) === '', id + ' was not cleared');
        }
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
