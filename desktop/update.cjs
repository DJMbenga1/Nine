const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

/*
 * The apps update themselves with the web build that main publishes to Pages. Only game files change:
 * a check reads update.json, fetches the files whose hashes this copy lacks, and leaves the finished
 * set for the next time the game opens. A set that does not start is dropped for the one that shipped.
 *
 * SHELL is what the game may expect of this folder's code. Raise it in the same change as a game that
 * needs a newer preload or main process. Older apps then stay on the game they have and say so.
 */
const SHELL = 1;
const SITE = 'https://djmbenga1.github.io/Nine/';
const MANIFEST = 'update.json';
/** Launches an update may fail to finish before it is dropped. One can be a player closing the window early. */
const TRIES = 2;

const digest = data => createHash('sha256').update(data).digest('hex');
const stored = (name, hash) => hash + path.extname(name);

function validManifest(value) {
  return !!value && Number.isSafeInteger(value.shell) && Number.isSafeInteger(value.built)
    && !!value.files && typeof value.files === 'object' && Object.hasOwn(value.files, 'index.html')
    && Object.entries(value.files).every(([name, hash]) =>
      name.split('/').every(part => /^[\w-][\w.-]*$/.test(part)) && typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash));
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(value), { flush: true });
  fs.renameSync(file + '.tmp', file);
}

/** `root` is the web build inside the app. `directory` is where updates are kept. */
function createUpdates({ root, directory, fetch, site = SITE, enabled = true, timeoutMs = 30000 }) {
  const files = path.join(directory, 'files');
  const readyFile = path.join(directory, 'ready.json');
  const stateFile = path.join(directory, 'state.json');
  const read = enabled ? readJson(path.join(root, MANIFEST)) : null;
  const shipped = validManifest(read) ? read : null;
  let active = null;
  let checking = null;

  /** The file that holds one version of `name`: the app's own copy when it is the same one. */
  const locate = (manifest, name) => shipped?.files[name] === manifest.files[name]
    ? path.join(root, ...name.split('/')) : path.join(files, stored(name, manifest.files[name]));

  const usable = manifest => validManifest(manifest) && manifest.shell <= SHELL && manifest.built > shipped.built;

  function intact(file, hash) {
    try {
      return digest(fs.readFileSync(file)) === hash;
    } catch {
      return false;
    }
  }

  /** The update waiting on disk, if every file it brought is still whole. */
  function ready() {
    const manifest = readJson(readyFile);
    if (!shipped || !usable(manifest) || readJson(stateFile)?.rejected === manifest.built) return null;
    return Object.entries(manifest.files).every(([name, hash]) => shipped.files[name] === hash
      || intact(locate(manifest, name), hash)) ? manifest : null;
  }

  function reject() {
    const failed = active;
    active = null;
    if (failed) recordLaunch({ rejected: failed.built });
  }

  // Failure to write bookkeeping must not prevent the bundled game from
  // opening or close a version which has already drawn successfully.
  function recordLaunch(state) {
    try { writeJson(stateFile, state); }
    catch (error) { console.warn('Could not save update status:', error.message); }
  }

  /** Choose the version to open. Call it only while no page is open. */
  function choose() {
    active = null;
    if (!shipped) return null;
    try {
      active = ready();
      if (!active) return null;
      const state = readJson(stateFile);
      const tries = state?.trying === active.built ? state.tries : 0;
      if (tries >= TRIES) reject();
      else writeJson(stateFile, { trying: active.built, tries: tries + 1 });
    } catch (error) {
      console.error('Could not open the update', error);
      active = null;
    }
    return active;
  }

  /** The game started: this version is good. */
  function confirm() {
    if (active) recordLaunch({});
  }

  async function get(name, query) {
    // Keep a stalled connection or body from blocking every later check. A slow one may take its time.
    const controller = new AbortController();
    let timer;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), timeoutMs);
    };
    wait();
    try {
      const response = await fetch(`${site}${name}?${query}`, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw Error(`${name}: ${response.status}`);
      const parts = [];
      for await (const part of response.body ?? []) {
        wait();
        parts.push(part);
      }
      return Buffer.concat(parts);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Drop files that neither the open version nor the one just fetched uses. */
  function tidy(...manifests) {
    const wanted = new Set(manifests.filter(Boolean).flatMap(manifest =>
      Object.entries(manifest.files).map(([name, hash]) => stored(name, hash))));
    for (const file of fs.readdirSync(files, { withFileTypes: true })) {
      if (file.isFile() && !wanted.has(file.name)) fs.rmSync(path.join(files, file.name), { force: true });
    }
  }

  async function look() {
    if (!shipped) return 'current';
    const manifest = JSON.parse((await get(MANIFEST, Date.now())).toString('utf8'));
    if (!validManifest(manifest)) throw Error('Unreadable update');
    const running = active?.built ?? shipped.built;
    // A stale Pages response must never downgrade a newer, verified download.
    const waiting = ready();
    if (waiting && waiting.built > running && waiting.built >= manifest.built) return 'ready';
    if (manifest.built <= running) return 'current';
    if (readJson(stateFile)?.rejected === manifest.built) return 'rejected';
    if (manifest.shell > SHELL) return 'app';
    fs.mkdirSync(files, { recursive: true });
    for (const [name, hash] of Object.entries(manifest.files)) {
      const file = locate(manifest, name);
      if (shipped.files[name] === hash || intact(file, hash)) continue;
      const data = await get(name, hash);
      // The site may be halfway through publishing. Nothing is used until every file matches.
      if (digest(data) !== hash) throw Error(`${name} does not match the update`);
      fs.writeFileSync(file + '.tmp', data, { flush: true });
      fs.renameSync(file + '.tmp', file);
    }
    writeJson(readyFile, manifest);
    // The download is already committed. A locked obsolete file is no
    // reason to hide Restart to Update or mark this check as failed.
    try { tidy(manifest, active); }
    catch (error) { console.warn('Could not remove old update files:', error.message); }
    return 'ready';
  }

  return {
    choose, confirm, reject,
    get active() { return active; },
    availability: !enabled ? 'steam' : shipped ? 'idle' : 'unavailable',
    /** Throws on network, verification and disk failures. A rejected launch needs a newer build. */
    check() {
      checking ??= look().finally(() => { checking = null; });
      return checking;
    },
    /** Where the open version keeps a file, or null when it has none by that name. */
    file(name) {
      if (!active) return path.join(root, ...name.split('/'));
      return Object.hasOwn(active.files, name) ? locate(active, name) : null;
    },
  };
}

// One timer for startup, manual checks and retries. Never overlap a slow download.
// A verified update remains available for restart even if the next check fails.
function scheduleUpdates(updates, changed) {
  const minute = 60_000;
  const retries = [1, 5, 15, 30];
  let failures = 0;
  let timer;
  let checking = false;
  let status = updates.availability;
  function report(next) {
    if (status === next || status === 'ready') return;
    status = next;
    changed(status);
  }

  async function check() {
    if (checking || updates.availability !== 'idle') return;
    checking = true;
    clearTimeout(timer);
    report('checking');
    let delay = 6 * 60;
    try {
      const result = await updates.check();
      failures = 0;
      report(result);
    } catch (error) {
      console.warn('Ninefold update failed:', error.message);
      delay = retries[Math.min(failures++, retries.length - 1)];
      report('retrying');
    } finally {
      checking = false;
      timer = setTimeout(check, delay * minute);
    }
  }
  return { check, get status() { return status; },
    /** The game opens afresh, as when a Mac's window is opened again: what was ready is open now, or was dropped. */
    reopened() { if (status === 'ready') status = checking ? 'checking' : updates.availability; } };
}

module.exports = { scheduleUpdates, createUpdates, digest, validManifest, MANIFEST, SHELL };
