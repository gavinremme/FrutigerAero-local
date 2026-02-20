const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Ollama
  listModels: () => ipcRenderer.invoke('ollama:list-models'),
  startChat: (model, messages) => ipcRenderer.invoke('ollama:chat', model, messages),
  stopGeneration: () => ipcRenderer.invoke('ollama:stop'),

  onToken: (callback) => {
    const handler = (_event, token) => callback(token)
    ipcRenderer.on('ollama:token', handler)
    return () => ipcRenderer.removeListener('ollama:token', handler)
  },
  onDone: (callback) => {
    const handler = (_event, data) => callback(data)
    ipcRenderer.on('ollama:done', handler)
    return () => ipcRenderer.removeListener('ollama:done', handler)
  },
  onError: (callback) => {
    const handler = (_event, error) => callback(error)
    ipcRenderer.on('ollama:error', handler)
    return () => ipcRenderer.removeListener('ollama:error', handler)
  },

  // Conversations
  saveConversation: (conversation) => ipcRenderer.invoke('conversations:save', conversation),
  loadConversations: () => ipcRenderer.invoke('conversations:load-all'),
  deleteConversation: (id) => ipcRenderer.invoke('conversations:delete', id),

  // Metrics
  onMetrics: (callback) => {
    const handler = (_event, data) => callback(data)
    ipcRenderer.on('metrics:update', handler)
    return () => ipcRenderer.removeListener('metrics:update', handler)
  }
})
