import { useState, useEffect, useCallback, useRef } from 'react'

export function useOllama(appendToken) {
  const [models, setModels] = useState([])
  const [selectedModel, setSelectedModel] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [connectionError, setConnectionError] = useState(null)

  // Use refs so IPC listeners always see the latest callback
  const appendTokenRef = useRef(appendToken)
  appendTokenRef.current = appendToken

  const isGeneratingRef = useRef(false)

  // Fetch available models on mount
  useEffect(() => {
    loadModels()
  }, [])

  // Set up persistent IPC listeners (once, on mount)
  useEffect(() => {
    const cleanupToken = window.electronAPI.onToken((token) => {
      if (appendTokenRef.current) {
        appendTokenRef.current(token)
      }
    })

    const cleanupDone = window.electronAPI.onDone(() => {
      isGeneratingRef.current = false
      setIsGenerating(false)
    })

    const cleanupError = window.electronAPI.onError((error) => {
      isGeneratingRef.current = false
      setIsGenerating(false)
      setConnectionError(error)
    })

    return () => {
      cleanupToken()
      cleanupDone()
      cleanupError()
    }
  }, [])

  const loadModels = useCallback(async () => {
    try {
      const result = await window.electronAPI.listModels()
      if (result.error) {
        setConnectionError(result.error)
        return
      }
      setModels(result)
      setConnectionError(null)
      if (result.length > 0 && !selectedModel) {
        setSelectedModel(result[0].name)
      }
    } catch (err) {
      setConnectionError('Cannot connect to Ollama. Is it running?')
    }
  }, [selectedModel])

  const sendMessage = useCallback((messages) => {
    if (isGeneratingRef.current) return
    isGeneratingRef.current = true
    setIsGenerating(true)
    setConnectionError(null)
    window.electronAPI.startChat(selectedModel, messages)
  }, [selectedModel])

  const stopGeneration = useCallback(() => {
    window.electronAPI.stopGeneration()
    isGeneratingRef.current = false
    setIsGenerating(false)
  }, [])

  return {
    models,
    selectedModel,
    setSelectedModel,
    isGenerating,
    connectionError,
    sendMessage,
    stopGeneration,
    loadModels
  }
}
