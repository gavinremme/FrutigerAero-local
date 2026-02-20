import { useState, useEffect, useRef } from 'react'

export function useMetrics() {
  const [metrics, setMetrics] = useState({
    cpu: 0,
    ramUsed: 0,
    ramTotal: 0,
    gpuUsage: null,
    gpuName: null,
    tokensPerSec: 0
  })

  // Persist last non-zero tps so it shows after generation ends
  const lastTpsRef = useRef(0)

  useEffect(() => {
    const cleanup = window.electronAPI.onMetrics((data) => {
      if (data.tokensPerSec > 0) {
        lastTpsRef.current = data.tokensPerSec
      }
      setMetrics({
        ...data,
        tokensPerSec: data.tokensPerSec > 0 ? data.tokensPerSec : lastTpsRef.current
      })
    })
    return cleanup
  }, [])

  return metrics
}
