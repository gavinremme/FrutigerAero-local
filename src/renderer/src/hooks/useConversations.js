import { useReducer, useEffect, useCallback, useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'

const initialState = { conversations: [], activeId: null }

function reducer(state, action) {
  switch (action.type) {
    case 'LOADED':
      return {
        ...state,
        conversations: action.payload,
        activeId: action.payload[0]?.id || null
      }

    case 'CREATE': {
      const newConvo = {
        id: uuidv4(),
        title: 'New conversation',
        createdAt: new Date().toISOString(),
        messages: []
      }
      return {
        ...state,
        conversations: [newConvo, ...state.conversations],
        activeId: newConvo.id
      }
    }

    case 'SWITCH':
      return { ...state, activeId: action.payload }

    case 'SEND_AND_PREPARE': {
      // Atomically: add user message + empty assistant message in one dispatch
      const { content } = action.payload
      return {
        ...state,
        conversations: state.conversations.map(c => {
          if (c.id !== state.activeId) return c
          const title = c.messages.length === 0
            ? content.slice(0, 50) + (content.length > 50 ? '...' : '')
            : c.title
          return {
            ...c,
            title,
            messages: [
              ...c.messages,
              { role: 'user', content },
              { role: 'assistant', content: '' }
            ]
          }
        })
      }
    }

    case 'APPEND_TOKEN': {
      return {
        ...state,
        conversations: state.conversations.map(c => {
          if (c.id !== state.activeId) return c
          const msgs = [...c.messages]
          const last = msgs[msgs.length - 1]
          if (last && last.role === 'assistant') {
            msgs[msgs.length - 1] = { ...last, content: last.content + action.payload }
          }
          return { ...c, messages: msgs }
        })
      }
    }

    case 'DELETE': {
      const remaining = state.conversations.filter(c => c.id !== action.payload)
      return {
        ...state,
        conversations: remaining,
        activeId: state.activeId === action.payload
          ? (remaining[0]?.id || null)
          : state.activeId
      }
    }

    default:
      return state
  }
}

export function useConversations() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const saveTimerRef = useRef(null)

  // Load conversations on mount
  useEffect(() => {
    window.electronAPI.loadConversations().then(convos => {
      dispatch({ type: 'LOADED', payload: convos })
    })
  }, [])

  const activeConversation = state.conversations.find(c => c.id === state.activeId) || null

  const createConversation = useCallback(() => {
    dispatch({ type: 'CREATE' })
  }, [])

  // Auto-save active conversation whenever it changes (debounced for streaming)
  useEffect(() => {
    if (!activeConversation) return
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      window.electronAPI.saveConversation(activeConversation)
    }, 500)
    return () => clearTimeout(saveTimerRef.current)
  }, [activeConversation])

  const switchConversation = useCallback((id) => {
    dispatch({ type: 'SWITCH', payload: id })
  }, [])

  const sendAndPrepare = useCallback((content) => {
    dispatch({ type: 'SEND_AND_PREPARE', payload: { content } })
  }, [])

  const appendToken = useCallback((token) => {
    dispatch({ type: 'APPEND_TOKEN', payload: token })
  }, [])

  const deleteConversation = useCallback((id) => {
    dispatch({ type: 'DELETE', payload: id })
    window.electronAPI.deleteConversation(id)
  }, [])

  return {
    conversations: state.conversations,
    activeConversation,
    activeId: state.activeId,
    createConversation,
    switchConversation,
    sendAndPrepare,
    appendToken,
    deleteConversation
  }
}
