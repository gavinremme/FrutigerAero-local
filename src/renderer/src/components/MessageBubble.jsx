import './MessageBubble.css'

function MessageBubble({ role, content, isStreaming }) {
  return (
    <div className={`message-row ${role}`}>
      <div className={`message-bubble ${role}`}>
        <div className="message-content">
          {content}
          {isStreaming && <span className="cursor-blink">|</span>}
        </div>
      </div>
    </div>
  )
}

export default MessageBubble
