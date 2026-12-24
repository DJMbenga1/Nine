const path = require('node:path');

/** The file a game address asks for, such as music/study.mp3, or null when it may not. */
function assetName(url) {
  const { protocol, host, username, password, pathname } = new URL(url);
  if (protocol !== 'ninefold:' || host !== 'game' || username || password) return null;
  const parts = pathname.slice(1).split('/').map(decodeURIComponent);
  if (parts.some(name => !/^[\w-][\w.-]*$/.test(name))) return null;
  return parts.join('/');
}

function assetPath(root, url) {
  const name = assetName(url);
  return name && path.join(root, ...name.split('/'));
}

function gamePage(url) {
  return /^ninefold:\/\/game\/(index|painted|engraved)\.html(?:[?#].*)?$/.test(url);
}

module.exports = { assetName, assetPath, gamePage };
