/**
 * The game's one tie to Steam, kept in the main process so the page stays sandboxed. The standalone app
 * needs no client. Steam builds require an identified account before opening saves.
 */
function connect(appId, library = () => require('steamworks.js')) {
  if (!Number.isSafeInteger(appId) || appId <= 0) return null;
  let steam, client;
  try {
    steam = library();
    client = steam.init(appId);
  } catch (error) {
    console.warn('Could not initialize Steam:', error.message ?? error);
    return null;
  }
  const told = new Set();
  // Use the Steamworks identity, never the OS user or an ID left in a config file.
  let account;
  try {
    const value = client.localplayer.getSteamId().steamId64;
    if (typeof value === 'bigint' && value > 0n) account = String(value);
  } catch { /* Older clients may have no player yet. */ }
  let onDeck = false;
  try { onDeck = client.utils.isSteamRunningOnSteamDeck(); } catch { /* An older client. */ }
  return {
    account, onDeck,
    /** The overlay is drawn into the window on Windows only. The Deck draws its own over everything. */
    overlay() {
      if (process.platform === 'win32' && !onDeck) steam.electronEnableSteamOverlay();
    },
    /** Safe to repeat: the page sends all it has earned, so what was won offline arrives next time. */
    achieve(ids) {
      if (!Array.isArray(ids)) return;
      for (const id of ids.slice(0, 100)) {
        if (typeof id !== 'string' || !/^[A-Z0-9_]{1,40}$/.test(id) || told.has(id)) continue;
        try {
          if (client.achievement.isActivated(id) || client.achievement.activate(id)) told.add(id);
        } catch (error) { console.warn('Steam refused', id, error.message ?? error); }
      }
    },
  };
}

module.exports = { connect };
