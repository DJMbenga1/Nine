const path = require('node:path');

function assetPath(root, url) {
  const { protocol, host, username, password, pathname } = new URL(url);
  if (protocol !== 'ninefold:' || host !== 'game' || username || password) return null;
  const parts = pathname.slice(1).split('/').map(decodeURIComponent);
  if (parts.some(name => !/^[\w-][\w.-]*$/.test(name))) return null;
  return path.join(root, ...parts);
}

function gamePage(url) {
  return /^ninefold:\/\/game\/(index|painted|engraved)\.html(?:[?#].*)?$/.test(url);
}

module.exports = { assetPath, gamePage };
