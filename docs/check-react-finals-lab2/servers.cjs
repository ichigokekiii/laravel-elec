// shared start/stop for the browser checks in this folder.
// same pattern as docs/check-react-finals-lab2.cjs: laravel on 8000 with a scratch copy of
// react-base.sqlite, vite on 5173, and a refusal when either port is already taken
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..', '..');
const sdd = path.join(root, '.superpowers', 'sdd', '2026-11-30-react-migration');
const { chromium } = require(path.join(root, 'crud-frontend', 'node_modules', 'playwright'));

const APP = 'http://127.0.0.1:5173';
const API = 'http://127.0.0.1:8000';

const children = [];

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
async function startServers(dbName) {
    for (const [port, name] of [[8000, 'laravel'], [5173, 'vite']]) {
        if (await portOpen(port)) {
            throw new Error(`port ${port} is already in use. stop that server first, this script starts its own ${name}`);
        }
    }

    const db = path.join(sdd, dbName);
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

function expect(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

module.exports = { APP, API, chromium, startServers, stopServers, expect };
