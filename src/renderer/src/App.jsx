import { useCallback, useState } from 'react'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import GardenBar from './components/GardenBar'
import { useConversations } from './hooks/useConversations'
import { useOllama } from './hooks/useOllama'
import { useMetrics } from './hooks/useMetrics'
import bubble from './assets/bubble1.png'
import skybox from './assets/skybox.png'
import grass from './assets/grass.png'
import balloon from './assets/balloon.png'
import clouds from './assets/clouds.png'
import building from './assets/building.png'

function App() {
  const {
    conversations,
    activeConversation,
    activeId,
    createConversation,
    switchConversation,
    sendAndPrepare,
    appendToken,
    deleteConversation
  } = useConversations()

  // Pass appendToken directly to useOllama — it uses a ref internally
  // so the IPC listener always calls the latest version
  const {
    models,
    selectedModel,
    setSelectedModel,
    isGenerating,
    connectionError,
    sendMessage,
    stopGeneration,
    loadModels
  } = useOllama(appendToken)

  const metrics = useMetrics()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const handleSend = useCallback((text) => {
    if (!text.trim() || isGenerating) return
    if (!activeConversation) return

    const trimmed = text.trim()

    // Build message history BEFORE adding to state (current messages + new user msg)
    const messages = [
      ...activeConversation.messages,
      { role: 'user', content: trimmed }
    ]

    // Single atomic dispatch: adds user message + empty assistant message
    sendAndPrepare(trimmed)

    // Fire off the Ollama request — tokens will flow via IPC to appendToken
    sendMessage(messages)
  }, [activeConversation, isGenerating, sendAndPrepare, sendMessage])

  return (
    <div
      className="app-container"
      style={{
        backgroundImage: `url(${skybox})`,
        gridTemplateColumns: sidebarCollapsed ? '0px 1fr' : '260px 1fr',
        transition: 'grid-template-columns 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      {/* Cloud layer over skybox */}
      <img src={clouds} className="clouds-layer" alt="" />

      {/* Floating bubble decorations — real Frutiger Aero PNGs */}
      <img src={bubble} className="bubble bubble-1" alt="" />
      <img src={bubble} className="bubble bubble-2" alt="" />
      <img src={bubble} className="bubble bubble-3" alt="" />

      {/* Hot air balloon */}
      <img src={balloon} className="hot-air-balloon" alt="" />

      {/* City building on horizon, bottom right */}
      <img src={building} className="horizon-building" alt="" />

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={switchConversation}
        onCreate={createConversation}
        onDelete={deleteConversation}
        onCollapse={setSidebarCollapsed}
      />
      <main className="main-area">
        <ChatArea
          conversation={activeConversation}
          models={models}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
          onSend={handleSend}
          isGenerating={isGenerating}
          connectionError={connectionError}
          onStopGeneration={stopGeneration}
          onRetryConnection={loadModels}
          grassSrc={grass}
        />
      </main>
      <GardenBar metrics={metrics} isGenerating={isGenerating} />
    </div>
  )
}

export default App
