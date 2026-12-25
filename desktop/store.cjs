const fs = require('node:fs');
const path = require('node:path');

// Each key holds the game's original serialized string. Keep writes synchronous
// so the game knows whether it is safe to leave the current Attempt.
function createStore(directory) {
  fs.mkdirSync(directory, { recursive: true });
  return function access(operation, key, value) {
    if (typeof key !== 'string' || !/^ninefold-[a-z0-9-]{1,80}$/.test(key)) {
      throw new Error('Invalid save key');
    }
    const file = path.join(directory, key + '.save');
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

module.exports = { createStore };
