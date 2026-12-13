import { useEffect, useState } from 'react'

// Se comparte para cancelar consultas de pantallas desmontadas y filtros anteriores.
export function useConsulta(
  cargar,
  dependencias,
  conservarDuranteCarga = false
) {
  const [estado, setEstado] = useState({
    datos: null,
    error: '',
    cargando: true
  })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const control = new AbortController()
    setEstado((anterior) => ({
      datos: conservarDuranteCarga ? anterior.datos : null,
      error: '',
      cargando: true
    }))
    Promise.resolve()
      .then(() => cargar(control.signal))
      .then((datos) => {
        if (!control.signal.aborted)
          setEstado({ datos, error: '', cargando: false })
      })
      .catch((error) => {
        if (!control.signal.aborted && error.name !== 'AbortError')
          setEstado({ datos: null, error: error.message, cargando: false })
      })
    return () => control.abort()
  }, [...dependencias, version])
  return { ...estado, recargar: () => setVersion((valor) => valor + 1) }
}
