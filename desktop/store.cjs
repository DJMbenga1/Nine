const fs = require('node:fs');
const path = require('node:path');

// Each key holds the game's original serialized string. Keep writes synchronous
// so the game knows whether it is safe to leave the current Attempt.
function createStore(directory) {
  return function access(operation, key, value) {
    if (typeof key !== 'string' || !/^ninefold-[a-z0-9-]{1,80}$/.test(key)) {
      throw new Error('Invalid save key');
    }
    // Keep local snapshots and quarantined data outside the Auto-Cloud *.save pattern.
    const file = path.join(directory, key + (key.startsWith('ninefold-recovery-') ? '.local' : '.save'));
    switch (operation) {
      case 'get':
        try {
          return fs.readFileSync(file, 'utf8');
        } catch (error) {
          if (error.code === 'ENOENT') return null;
          throw error;
        }
      case 'set':
        if (typeof value !== 'string') throw new Error('Invalid save data');
        // Defer directory creation so a blocked folder reaches the recovery UI
        // through the normal storage error path instead of aborting startup.
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(file + '.tmp', value, { flush: true });
        fs.renameSync(file + '.tmp', file);
        return null;
      case 'remove':
        fs.rmSync(file, { force: true });
        return null;
      default:
        throw new Error('Invalid storage operation');
    }
  };
}

// Standalone and legacy downloads retain their original path. A Steam client
// without an identified player must not read or sync another player's progress.
function saveDirectory(userData, appId, steam) {
  const root = path.join(userData, 'saves');
  if (!appId) return root;
  if (!/^[1-9]\d{0,19}$/.test(steam?.account ?? '')) throw Error('No Steam account');
  return path.join(root, steam.account);
}

module.exports = { createStore, saveDirectory };
