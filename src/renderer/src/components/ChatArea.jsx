import { useState, useRef, useEffect } from 'react'
import MessageBubble from './MessageBubble'
import ModelSelector from './ModelSelector'
import buddy from '../assets/buddy.png'
import './ChatArea.css'

function ChatArea({
  conversation,
  models,
  selectedModel,
  onModelChange,
  onSend,
  isGenerating,
  connectionError,
  onStopGeneration,
  onRetryConnection,
  grassSrc
}) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  // Scroll to bottom when a new message is added (track message count, not content)
  const messageCount = conversation?.messages?.length ?? 0
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messageCount])

  // Also scroll to bottom when streaming completes
  useEffect(() => {
    if (!isGenerating) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isGenerating])

  const handleSubmit = () => {
    if (!input.trim() || isGenerating) return
    onSend(input)
    setInput('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
    if (e.key === 'Escape' && isGenerating) {
      onStopGeneration()
    }
  }

  // Auto-resize textarea
  const handleInput = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px'
  }

  // Empty state when no conversation is selected
  if (!conversation) {
    return (
      <div className="chat-area">
        <div className="chat-empty">
          <div className="chat-empty-icon">&#x1f331;</div>
          <h2>Welcome to Local LLM</h2>
          <p>Create a new conversation to get started.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="chat-area">
      {/* Top bar with model selector */}
      <div className="chat-topbar">
        <ModelSelector
          models={models}
          selectedModel={selectedModel}
          onChange={onModelChange}
        />
        {connectionError && (
          <div className="connection-error">
            <span>{connectionError}</span>
            <button className="btn-retry" onClick={onRetryConnection}>Retry</button>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {conversation.messages.length === 0 && (
          <div className="chat-start-hint">
            Send a message to start the conversation.
          </div>
        )}
        {conversation.messages.map((msg, idx) => (
          <MessageBubble
            key={idx}
            role={msg.role}
            content={msg.content}
            isStreaming={isGenerating && idx === conversation.messages.length - 1 && msg.role === 'assistant'}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Grass foreground — inside chat stacking context, above messages, below input */}
      {grassSrc && <img src={grassSrc} className="grass-foreground" alt="" />}

      {/* Input area */}
      <div className="chat-input-area">
        <img src={buddy} className="input-buddy" alt="" />
        <textarea
          ref={textareaRef}
          className="chat-input"
          value={input}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Type a message... (Enter to send, Shift+Enter for newline)"
          rows={1}
          disabled={isGenerating}
        />
        {isGenerating ? (
          <button className="btn-stop" onClick={onStopGeneration} title="Stop generating">
            &#x25A0;
          </button>
        ) : (
          <button
            className="btn-send"
            onClick={handleSubmit}
            disabled={!input.trim()}
            title="Send message"
          >
            &#x25B6;
          </button>
        )}
      </div>
    </div>
  )
}

export default ChatArea
