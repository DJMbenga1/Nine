const { contextBridge, ipcRenderer } = require('electron');

function ask(channel, ...args) {
  const reply = ipcRenderer.sendSync(channel, ...args);
  if (!reply.ok) throw new Error('Ninefold could not do that');
  return reply.data;
}

contextBridge.exposeInMainWorld('ninefoldStorage', {
  getItem: key => ask('ninefold:storage', 'get', key),
  setItem: (key, value) => ask('ninefold:storage', 'set', key, value),
  removeItem: key => ask('ninefold:storage', 'remove', key),
});

contextBridge.exposeInMainWorld('ninefoldDesktop', {
  /** Run from the repository rather than from a packaged build: the testing switches work. */
  dev: process.argv.includes('--ninefold-dev'),
  achieve: ids => { ask('ninefold:desktop', 'achieve', ids); },
  isFullscreen: () => ask('ninefold:desktop', 'isFullscreen'),
  setFullscreen: on => { ask('ninefold:desktop', 'setFullscreen', on); },
  updates: {
    status: () => ask('ninefold:desktop', 'updateStatus'),
    listen: callback => { ipcRenderer.on('ninefold:update', (_event, status) => callback(status)); },
    check: () => { ask('ninefold:desktop', 'checkForUpdates'); },
    restart: () => { ask('ninefold:desktop', 'restartToUpdate'); },
  },
  quit: () => { ask('ninefold:desktop', 'quit'); },
});
