// screenshots every page state so the blade site and the react app can be compared pixel by pixel
// usage: node docs/capture-parity-finals-lab2.cjs <baseUrl> <outDir> [altBaseUrl]
// altBaseUrl serves a database copy with no trashed rows and an unverified test@test.com.
// states marked alt are skipped when it is not given.
const path = require('path');
const fs = require('fs');

// the states. name + viewport makes the file name, so blade and react shots pair up
// as: guest, member (test@test.com) or admin (admin@test.com)
// only: limit to one viewport. alt: run on altBaseUrl. holdTimers: keep toasts on screen
const STATES = [
    // public pages as guest
    { name: 'home', path: '/', as: 'guest' },
    { name: 'about', path: '/about', as: 'guest' },
    { name: 'services', path: '/services', as: 'guest' },
    { name: 'bouquets', path: '/bouquets', as: 'guest' },
    { name: 'bouquets-page-2', path: '/bouquets?page=2', as: 'guest' },
    { name: 'bouquets-category-2', path: '/bouquets?category=2', as: 'guest' },
    { name: 'bouquet-show', path: '/bouquets/118', as: 'guest' },
    { name: 'contact', path: '/contact', as: 'guest' },
    { name: 'login', path: '/login', as: 'guest' },
    { name: 'register', path: '/register', as: 'guest' },
    { name: 'forgot-password', path: '/forgot-password', as: 'guest' },
    { name: 'reset-password', path: '/reset-password/parity-token?email=test%40test.com', as: 'guest' },
    { name: 'not-found', path: '/bouquets/999999', as: 'guest' },

    // public pages while logged in (nav shows My account)
    { name: 'home-member', path: '/', as: 'member' },
    { name: 'bouquets-member', path: '/bouquets', as: 'member' },

    // member pages
    { name: 'orders', path: '/orders', as: 'member' },
    { name: 'favorites', path: '/favorites', as: 'member' },
    { name: 'account', path: '/account', as: 'member' },
    { name: 'profile', path: '/profile', as: 'member' },
    { name: 'confirm-password', path: '/confirm-password', as: 'member' },
    { name: 'posts-submit', path: '/posts/submit', as: 'member' },
    { name: 'posts-show', path: '/posts/118', as: 'member' },
    { name: 'forbidden', path: '/admin/posts', as: 'member' },
    { name: 'verify-email', path: '/verify-email', as: 'member', alt: true },

    // admin pages
    { name: 'admin-orders', path: '/orders', as: 'admin' },
    { name: 'admin-profile', path: '/profile', as: 'admin' },
    { name: 'admin-posts', path: '/admin/posts', as: 'admin' },
    { name: 'admin-posts-page-2', path: '/admin/posts?page=2', as: 'admin' },
    { name: 'admin-posts-create', path: '/admin/posts/create', as: 'admin' },
    { name: 'admin-posts-edit', path: '/admin/posts/118/edit', as: 'admin' },
    { name: 'admin-posts-trash', path: '/admin/posts/trash', as: 'admin' },
    { name: 'admin-posts-trash-empty', path: '/admin/posts/trash', as: 'admin', alt: true },

    // clicked states
    {
        name: 'site-menu-open', path: '/', as: 'guest', only: 'mobile',
        act: (page) => page.getByRole('button', { name: 'Menu' }).click(),
    },
    {
        name: 'app-menu-open', path: '/orders', as: 'member', only: 'mobile',
        act: (page) => page.getByRole('button', { name: 'Menu' }).click(),
    },
    {
        name: 'user-dropdown-open', path: '/orders', as: 'member', only: 'desktop',
        act: (page) => page.getByRole('button', { name: 'profile', exact: true }).click(),
    },
    {
        name: 'about-faq-open', path: '/about', as: 'guest',
        act: (page) => page.getByText('Do you deliver same day?').click(),
    },
    {
        name: 'admin-photo-preview', path: '/admin/posts', as: 'admin',
        act: (page) => page.getByRole('button', { name: /^Preview photo of/ }).first().click(),
    },
    {
        name: 'admin-trash-delete-dialog', path: '/admin/posts/trash', as: 'admin',
        act: (page) => page.getByRole('button', { name: 'Delete', exact: true }).first().click(),
    },
    {
        name: 'login-error', path: '/login', as: 'guest', holdTimers: true,
        act: async (page) => {
            await page.fill('#email', 'test@test.com');
            await page.fill('#password', 'wrong-password');
            await page.getByRole('button', { name: 'Log in' }).click();
            await page.getByText('These credentials do not match our records.').waitFor();
        },
    },
    {
        name: 'contact-success', path: '/contact', as: 'guest', holdTimers: true,
        act: async (page) => {
            await page.fill('#name', 'Parity Check');
            await page.fill('#email', 'parity@test.com');
            await page.fill('#message', 'Hello from the parity check.');
            await page.getByRole('button', { name: 'Send message' }).click();
            await page.getByText('Thanks! We got your message and will reply soon.').waitFor();
        },
    },
    {
        name: 'profile-saved', path: '/profile', as: 'member', holdTimers: true,
        act: async (page) => {
            await page.getByRole('button', { name: 'Save', exact: true }).first().click();
            await page.getByText('Saved.', { exact: true }).waitFor();
        },
    },
];

const VIEWPORTS = {
    desktop: { width: 1280, height: 900 },
    mobile: { width: 390, height: 844 },
};

const LOGINS = {
    member: { email: 'test@test.com', password: '123' },
    admin: { email: 'admin@test.com', password: '123' },
};

const root = path.join(__dirname, '..');
const fixedImage = fs.readFileSync(path.join(root, 'petal-express', 'public', 'images', 'bouquets', '01.jpg'));

// no motion, no blinking caret, so two runs match
const STILL_CSS = '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }';

// toasts hide themselves with setTimeout. long timers never fire so the shot can catch them
const HOLD_TIMERS = `(() => {
    const realSetTimeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...rest) => (ms >= 1000 ? 0 : realSetTimeout(fn, ms, ...rest));
})();`;

function loadPlaywright() {
    for (const app of ['petal-express', 'crud-frontend']) {
        const dir = path.join(root, app, 'node_modules', 'playwright');
        if (fs.existsSync(dir)) {
            return require(dir);
        }
    }
    throw new Error('playwright not found in petal-express or crud-frontend node_modules');
}

async function login(page, baseUrl, who) {
    await page.goto(baseUrl + '/login');
    await page.fill('#email', LOGINS[who].email);
    await page.fill('#password', LOGINS[who].password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

// waits until the page looks finished, then takes a full page shot
async function settle(page) {
    await page.addStyleTag({ content: STILL_CSS });
    await page.evaluate(() => {
        document.querySelectorAll('[data-lab-new]').forEach((el) => el.remove());
        document.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete));
    // a click can scroll the page, and a sticky nav is drawn where the scroll left it
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    // let alpine or react finish showing what the click opened
    await page.waitForTimeout(400);
}

async function main() {
    const [baseUrl, outArg, altBaseUrl] = process.argv.slice(2);
    if (!baseUrl || !outArg) {
        console.error('usage: node docs/capture-parity-finals-lab2.cjs <baseUrl> <outDir> [altBaseUrl]');
        process.exit(2);
    }
    const outDir = path.resolve(outArg);
    fs.mkdirSync(outDir, { recursive: true });

    const { chromium } = loadPlaywright();
    const browser = await chromium.launch();
    let saved = 0;
    let skipped = 0;

    for (const state of STATES) {
        const base = state.alt ? altBaseUrl : baseUrl;
        if (!base) {
            console.log('skip', state.name, '(needs altBaseUrl)');
            skipped++;
            continue;
        }

        for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
            if (state.only && state.only !== vpName) {
                continue;
            }

            // fresh context per shot so no session or toast leaks between states
            const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
            await context.route('https://images.unsplash.com/**', (route) => route.fulfill({
                status: 200,
                contentType: 'image/jpeg',
                body: fixedImage,
            }));
            const page = await context.newPage();

            if (state.as !== 'guest') {
                await login(page, base, state.as);
            }
            if (state.holdTimers) {
                await page.addInitScript(HOLD_TIMERS);
            }

            await page.goto(base + state.path, { waitUntil: 'networkidle' });
            if (state.act) {
                await page.addStyleTag({ content: STILL_CSS });
                await state.act(page);
                await page.waitForLoadState('networkidle');
            }
            await settle(page);

            const file = path.join(outDir, `${state.name}--${vpName}.png`);
            await page.screenshot({
                path: file,
                fullPage: true,
                animations: 'disabled',
                mask: [page.getByText(/^Deleted .+ ago$/)],
                maskColor: '#ff00ff',
            });
            saved++;
            console.log('saved', path.basename(file));
            await context.close();
        }
    }

    await browser.close();
    console.log(`done: ${saved} saved, ${skipped} skipped, in ${outDir}`);
}

// feel.cjs reuses the states and logins
module.exports = { STATES, LOGINS };

if (require.main === module) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
