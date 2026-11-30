// browser checks for the auth, member and profile pages (task 7): login for both roles,
// wrong password, remember me, register, logout from the three places, profile and password
// forms, the role 403 pages, forgot password and the custom order form.
// usage: node docs/check-react-finals-lab2/auth.cjs
// it starts laravel on 8000 (a scratch copy of react-base.sqlite) and vite on 5173,
// and refuses to run when either port is already taken. exits 1 on any failure.
const { APP, API, chromium, startServers, stopServers, expect } = require('./servers.cjs');

let failures = 0;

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

// fill the login form and wait for laravel's reply
async function logIn(page, email, password, remember = false) {
    await page.goto(APP + '/login');
    await page.fill('#email', email);
    await page.fill('#password', password);
    if (remember) {
        await page.check('#remember_me');
    }
    const reply = page.waitForResponse((res) => res.url() === API + '/api/login');
    await page.getByRole('button', { name: 'Log in' }).click();
    return reply;
}

// GET /api/user with a token, straight from node
async function userStatus(token) {
    const res = await fetch(API + '/api/user', { headers: { Accept: 'application/json', Authorization: 'Bearer ' + token } });
    return res.status;
}

function token(page) {
    return page.evaluate(() => localStorage.getItem('token'));
}

// logged out means: back home, no token in the browser, and laravel no longer takes the old one
async function expectLoggedOut(page, oldToken) {
    await page.waitForURL(APP + '/', { timeout: 5000 });
    await page.waitForFunction(() => localStorage.getItem('token') === null, null, { timeout: 5000 });
    expect(await userStatus(oldToken) === 401, 'laravel still accepts the old token');
    await page.getByRole('link', { name: 'Login', exact: true }).first().waitFor({ timeout: 3000 });
}

let registered = 0;

// a new member, so the password checks never touch the seeded logins
async function registerMember(page) {
    registered++;
    const email = `check${registered}-${Date.now()}@test.com`;
    await page.goto(APP + '/register');
    await page.fill('#name', 'Check Member');
    await page.fill('#email', email);
    await page.fill('#password', 'password123');
    await page.fill('#password_confirmation', 'password123');
    const reply = page.waitForResponse((res) => res.url() === API + '/api/register');
    await page.getByRole('button', { name: 'Register' }).click();
    return { email, response: await reply };
}

(async () => {
    await startServers('react-check-auth.sqlite');
    const browser = await chromium.launch();

    await check('a member login lands on /orders', browser, async (page) => {
        const response = await logIn(page, 'test@test.com', '123');
        expect(response.status() === 200, 'laravel answered ' + response.status());
        await page.waitForURL(APP + '/orders', { timeout: 5000 });
        await page.getByRole('heading', { name: 'My orders' }).waitFor();
        await page.locator('main').getByRole('link', { name: 'Custom order' }).waitFor();
    });

    await check('an admin login lands on /admin/posts', browser, async (page) => {
        await logIn(page, 'admin@test.com', '123');
        await page.waitForURL(APP + '/admin/posts', { timeout: 5000 });
    });

    await check('a wrong password shows the error under email, keeps the email, no toast', browser, async (page) => {
        const response = await logIn(page, 'test@test.com', 'wrong-password');
        expect(response.status() === 422, 'laravel answered ' + response.status());
        const error = page.locator('#email ~ ul.text-red-600');
        await error.waitFor({ timeout: 3000 });
        expect((await error.textContent()).trim() === 'These credentials do not match our records.', 'wrong error text');
        expect(page.url() === APP + '/login', 'left the login page');
        expect(await page.inputValue('#email') === 'test@test.com', 'email was cleared');
        expect(await page.inputValue('#password') === '', 'password was kept');
        expect(await page.locator('[role="status"]').count() === 0, 'a toast showed');
        expect(await token(page) === null, 'a token was saved');
    });

    await check('remember me sends remember and the token works in a new browser', browser, async (page, context) => {
        const response = await logIn(page, 'test@test.com', '123', true);
        expect(JSON.parse(response.request().postData()).remember === true, 'remember was not sent');
        await page.waitForURL(APP + '/orders', { timeout: 5000 });
        const saved = await token(page);

        // a new context with the same storage, like closing and reopening the browser
        const again = await browser.newContext({ storageState: await context.storageState() });
        try {
            const next = await again.newPage();
            await next.goto(APP + '/account');
            await next.getByText('test@test.com', { exact: true }).waitFor({ timeout: 5000 });
            expect(next.url() === APP + '/account', 'sent away from /account');
            expect(await token(next) === saved, 'the token changed');
            expect(await userStatus(saved) === 200, 'laravel does not take the token');
        } finally {
            await again.close();
        }
    });

    await check('register makes a member and lands on /orders', browser, async (page) => {
        const { response } = await registerMember(page);
        expect(response.status() === 201, 'laravel answered ' + response.status());
        await page.waitForURL(APP + '/orders', { timeout: 5000 });
        const user = await page.evaluate(() => JSON.parse(localStorage.getItem('user')));
        expect(user.role === 'user' && user.name === 'Check Member', 'saved user is ' + JSON.stringify(user));
    });

    await check('register errors show under the fields', browser, async (page) => {
        await page.goto(APP + '/register');
        await page.fill('#name', 'Taken');
        await page.fill('#email', 'test@test.com');
        await page.fill('#password', 'password123');
        await page.fill('#password_confirmation', 'different123');
        await page.getByRole('button', { name: 'Register' }).click();
        await page.locator('#email ~ ul.text-red-600').waitFor({ timeout: 3000 });
        await page.locator('#password ~ ul.text-red-600').waitFor({ timeout: 3000 });
        expect(await page.inputValue('#password') === '', 'password was kept');
    });

    await check('logout from the user menu goes home as a guest', browser, async (page) => {
        await logIn(page, 'test@test.com', '123');
        await page.waitForURL(APP + '/orders');
        const old = await token(page);
        await page.getByRole('button', { name: 'profile', exact: true }).click();
        await page.getByRole('link', { name: 'Log Out' }).click();
        await expectLoggedOut(page, old);
    });

    await check('logout from the profile page goes home as a guest', browser, async (page) => {
        await logIn(page, 'test@test.com', '123');
        await page.waitForURL(APP + '/orders');
        const old = await token(page);
        await page.goto(APP + '/profile');
        await page.locator('main').getByRole('button', { name: 'Log Out' }).click();
        await expectLoggedOut(page, old);
    });

    await check('logout from the account page goes home as a guest', browser, async (page) => {
        await logIn(page, 'test@test.com', '123');
        await page.waitForURL(APP + '/orders');
        const old = await token(page);
        await page.goto(APP + '/account');
        await page.locator('main').getByRole('button', { name: 'Log out' }).click();
        await expectLoggedOut(page, old);
    });

    await check('saving the profile shows Saved. for 2 seconds and updates the name', browser, async (page) => {
        await registerMember(page);
        await page.waitForURL(APP + '/orders');
        await page.goto(APP + '/profile');
        await page.fill('#name', 'Renamed Member');
        const reply = page.waitForResponse((res) => res.url() === API + '/api/profile');
        await page.getByRole('button', { name: 'Save', exact: true }).first().click();
        expect((await reply).status() === 200, 'laravel did not answer 200');
        const saved = page.getByText('Saved.', { exact: true });
        await saved.waitFor({ timeout: 3000 });
        await saved.waitFor({ state: 'detached', timeout: 3500 });
        const user = await page.evaluate(() => JSON.parse(localStorage.getItem('user')));
        expect(user.name === 'Renamed Member', 'stored name is ' + user.name);
        await page.goto(APP + '/account');
        await page.locator('main dd').getByText('Renamed Member', { exact: true }).waitFor({ timeout: 3000 });
    });

    await check('password errors show under the right fields with no toast', browser, async (page) => {
        await registerMember(page);
        await page.waitForURL(APP + '/orders');
        await page.goto(APP + '/profile');

        // wrong current password
        await page.fill('#update_password_current_password', 'not-my-password');
        await page.fill('#update_password_password', 'newpassword123');
        await page.fill('#update_password_password_confirmation', 'newpassword123');
        let reply = page.waitForResponse((res) => res.url() === API + '/api/password');
        await page.getByRole('button', { name: 'Save', exact: true }).nth(1).click();
        expect((await reply).status() === 422, 'laravel did not answer 422');
        await page.locator('#update_password_current_password ~ ul.text-red-600').waitFor({ timeout: 3000 });
        expect(await page.locator('#update_password_password ~ ul').count() === 0, 'an error showed under the new password');
        expect(await page.locator('[role="status"]').count() === 0, 'a toast showed');
        expect(await page.inputValue('#update_password_current_password') === '', 'the password fields were kept');

        // confirmation does not match
        await page.fill('#update_password_current_password', 'password123');
        await page.fill('#update_password_password', 'newpassword123');
        await page.fill('#update_password_password_confirmation', 'other-password');
        await page.getByRole('button', { name: 'Save', exact: true }).nth(1).click();
        await page.locator('#update_password_password ~ ul.text-red-600').waitFor({ timeout: 3000 });
        expect(await page.locator('#update_password_current_password ~ ul').count() === 0, 'the old current password error stayed');

        // a good change shows the second Saved.
        await page.fill('#update_password_current_password', 'password123');
        await page.fill('#update_password_password', 'newpassword123');
        await page.fill('#update_password_password_confirmation', 'newpassword123');
        reply = page.waitForResponse((res) => res.url() === API + '/api/password');
        await page.getByRole('button', { name: 'Save', exact: true }).nth(1).click();
        expect((await reply).status() === 200, 'laravel did not answer 200');
        await page.getByText('Saved.', { exact: true }).waitFor({ timeout: 3000 });
        expect(await page.locator('ul.text-red-600').count() === 0, 'errors stayed after saving');
    });

    await check('an admin gets the 403 page on /posts/submit', browser, async (page) => {
        await logIn(page, 'admin@test.com', '123');
        await page.waitForURL(APP + '/admin/posts');
        await page.goto(APP + '/posts/submit');
        await page.getByText('You do not have access to this page.').waitFor({ timeout: 3000 });
        expect(page.url() === APP + '/posts/submit', 'the url changed');
    });

    await check('a member gets the 403 page on /admin/posts', browser, async (page) => {
        await logIn(page, 'test@test.com', '123');
        await page.waitForURL(APP + '/orders');
        await page.goto(APP + '/admin/posts');
        await page.getByText('You do not have access to this page.').waitFor({ timeout: 3000 });
        expect(page.url() === APP + '/admin/posts', 'the url changed');
    });

    await check('forgot password shows laravel\'s status message', browser, async (page) => {
        await page.goto(APP + '/forgot-password');
        await page.fill('#email', 'test@test.com');
        const reply = page.waitForResponse((res) => res.url() === API + '/api/forgot-password');
        await page.getByRole('button', { name: 'Email Password Reset Link' }).click();
        const body = await (await reply).json();
        await page.locator('div.text-green-600').filter({ hasText: body.message }).waitFor({ timeout: 3000 });
        expect(body.message === 'We have emailed your password reset link.', 'laravel said ' + body.message);
    });

    await check('the custom order form toasts and clears the fields', browser, async (page) => {
        await logIn(page, 'test@test.com', '123');
        await page.waitForURL(APP + '/orders');
        await page.goto(APP + '/posts/submit');
        await page.fill('#title', 'Graduation');
        await page.fill('#body', 'Pink and white, under 2000.');
        const reply = page.waitForResponse((res) => res.url() === API + '/api/custom-orders');
        await page.getByRole('button', { name: 'Send request' }).click();
        expect((await reply).status() === 200, 'laravel did not answer 200');
        await page.getByText('Thanks! We received your custom request and will follow up soon.').waitFor({ timeout: 3000 });
        expect(await page.inputValue('#title') === '', 'title was not cleared');
        expect(await page.inputValue('#body') === '', 'details were not cleared');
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
