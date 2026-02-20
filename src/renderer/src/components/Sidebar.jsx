import { useState } from 'react'
import './Sidebar.css'

function Sidebar({ conversations, activeId, onSelect, onCreate, onDelete, onCollapse }) {
  const [collapsed, setCollapsed] = useState(false)

  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    onCollapse?.(next)
  }

  return (
    <div className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      {/* Glass tab handle — always visible, toggles sidebar */}
      <button
        className="sidebar-toggle"
        onClick={toggle}
        title={collapsed ? 'Show sidebar' : 'Hide sidebar'}
      >
        <span className="sidebar-toggle-arrow">{collapsed ? '›' : '‹'}</span>
      </button>

      <div className="sidebar-inner">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Conversations</h2>
          <button className="btn-new-chat" onClick={onCreate} title="New conversation">
            +
          </button>
        </div>
        <div className="sidebar-list">
          {conversations.length === 0 && (
            <div className="sidebar-empty">
              No conversations yet. Click + to start one.
            </div>
          )}
          {conversations.map(convo => (
            <div
              key={convo.id}
              className={`sidebar-item ${convo.id === activeId ? 'active' : ''}`}
              onClick={() => onSelect(convo.id)}
            >
              <div className="sidebar-item-title">{convo.title}</div>
              <div className="sidebar-item-meta">
                {new Date(convo.createdAt).toLocaleDateString()}
              </div>
              <button
                className="sidebar-item-delete"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(convo.id)
                }}
                title="Delete conversation"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Sidebar
