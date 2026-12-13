import { useEffect, useRef, useState } from 'react'

export function useAccion() {
  const bloqueo = useRef(false)
  const montado = useRef(true)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])

  async function ejecutar(accion) {
    if (bloqueo.current) return
    bloqueo.current = true
    window.dispatchEvent(new CustomEvent('accion-pendiente', { detail: 1 }))
    setOcupado(true)
    setError('')
    setMensaje('')
    try {
      const resultado = await accion()
      if (montado.current && typeof resultado === 'string')
        setMensaje(resultado)
    } catch (fallo) {
      if (montado.current && fallo.name !== 'AbortError')
        setError(fallo.message)
    } finally {
      bloqueo.current = false
      window.dispatchEvent(new CustomEvent('accion-pendiente', { detail: -1 }))
      if (montado.current) setOcupado(false)
    }
  }
  return { ocupado, mensaje, error, ejecutar }
}
