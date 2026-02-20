const { app, BrowserWindow, ipcMain } = require('electron')
const { join } = require('path')
const path = require('path')
const fs = require('fs')

let mainWindow = null

// ============================================
// Ollama API
// ============================================
const OLLAMA_BASE = 'http://localhost:11434'
let currentAbortController = null

async function listModels() {
  const res = await fetch(`${OLLAMA_BASE}/api/tags`)
  if (!res.ok) throw new Error(`Ollama responded with status ${res.status}`)
  const data = await res.json()
  return data.models || []
}

async function streamChat(model, messages, onToken, onDone) {
  currentAbortController = new AbortController()

  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true }),
    signal: currentAbortController.signal
  })

  if (!res.ok) throw new Error(`Ollama responded with status ${res.status}`)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()

      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const json = JSON.parse(line)
          if (json.message?.content) {
            onToken(json.message.content)
          }
          if (json.done) {
            onDone(json)
            return
          }
        } catch (parseErr) {
          // skip malformed lines
        }
      }
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      onDone({ done: true, aborted: true })
    } else {
      throw err
    }
  } finally {
    currentAbortController = null
  }
}

function abortChat() {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
}

// ============================================
// Conversations (JSON file persistence)
// ============================================
function getConversationsDir() {
  return path.join(app.getPath('userData'), 'conversations')
}

function ensureConversationsDir() {
  const dir = getConversationsDir()
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function saveConversation(conversation) {
  ensureConversationsDir()
  const filePath = path.join(getConversationsDir(), `${conversation.id}.json`)
  fs.writeFileSync(filePath, JSON.stringify(conversation, null, 2), 'utf-8')
}

function loadAllConversations() {
  ensureConversationsDir()
  const dir = getConversationsDir()
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  const conversations = []

  for (const f of files) {
    try {
      const data = fs.readFileSync(path.join(dir, f), 'utf-8')
      conversations.push(JSON.parse(data))
    } catch (err) {
      // skip corrupted files
    }
  }

  return conversations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

function deleteConversation(id) {
  const filePath = path.join(getConversationsDir(), `${id}.json`)
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath)
  }
}

// ============================================
// System Metrics (The Garden)
// ============================================
let metricsInterval = null
let tokenTimestamps = []

function startMetrics(win) {
  // Use os module for lightweight CPU/RAM — no heavy subprocess spawning
  const os = require('os')

  function getCpuUsage() {
    const cpus = os.cpus()
    let totalIdle = 0, totalTick = 0
    for (const cpu of cpus) {
      for (const type in cpu.times) totalTick += cpu.times[type]
      totalIdle += cpu.times.idle
    }
    return { idle: totalIdle / cpus.length, total: totalTick / cpus.length }
  }

  let prevCpu = getCpuUsage()

  metricsInterval = setInterval(() => {
    try {
      const currCpu = getCpuUsage()
      const idleDiff = currCpu.idle - prevCpu.idle
      const totalDiff = currCpu.total - prevCpu.total
      const cpuPercent = totalDiff > 0 ? Math.round((1 - idleDiff / totalDiff) * 1000) / 10 : 0
      prevCpu = currCpu

      const totalMem = os.totalmem()
      const freeMem = os.freemem()
      const usedMem = totalMem - freeMem

      // Calculate tokens/sec from recent timestamps
      const now = Date.now()
      tokenTimestamps = tokenTimestamps.filter(t => now - t < 1000)
      const tps = tokenTimestamps.length

      if (win && !win.isDestroyed()) {
        win.webContents.send('metrics:update', {
          cpu: cpuPercent,
          ramUsed: Math.round(usedMem / 1073741824 * 10) / 10,
          ramTotal: Math.round(totalMem / 1073741824 * 10) / 10,
          gpuUsage: null,
          gpuName: null,
          tokensPerSec: tps
        })
      }
    } catch (err) {
      // silently ignore
    }
  }, 200)
}

function recordToken() {
  tokenTimestamps.push(Date.now())
}

function stopMetrics() {
  if (metricsInterval) {
    clearInterval(metricsInterval)
    metricsInterval = null
  }
}

// ============================================
// Window Creation
// ============================================
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Local LLM',
    icon: join(__dirname, '../../build/icon.ico'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  startMetrics(mainWindow)
}

// ============================================
// IPC Handlers
// ============================================
ipcMain.handle('ollama:list-models', async () => {
  try {
    return await listModels()
  } catch (err) {
    return { error: err.message }
  }
})

ipcMain.handle('ollama:chat', async (event, model, messages) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  try {
    await streamChat(
      model,
      messages,
      (token) => {
        recordToken()
        win.webContents.send('ollama:token', token)
      },
      (data) => {
        win.webContents.send('ollama:done', data)
      }
    )
  } catch (err) {
    win.webContents.send('ollama:error', err.message)
  }
})

ipcMain.handle('ollama:stop', () => {
  abortChat()
})

ipcMain.handle('conversations:save', (_, conversation) => {
  saveConversation(conversation)
})

ipcMain.handle('conversations:load-all', () => {
  return loadAllConversations()
})

ipcMain.handle('conversations:delete', (_, id) => {
  deleteConversation(id)
})

// ============================================
// App Lifecycle
// ============================================
app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  stopMetrics()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
