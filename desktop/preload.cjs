const { contextBridge, ipcRenderer } = require('electron');

function access(operation, key, value) {
  const reply = ipcRenderer.sendSync('ninefold:storage', operation, key, value);
  if (!reply.ok) throw new Error('Could not access Ninefold saves');
  return reply.data;
}

contextBridge.exposeInMainWorld('ninefoldStorage', {
  getItem: key => access('get', key),
  setItem: (key, value) => access('set', key, value),
  removeItem: key => access('remove', key),
});
