import { useEffect, useRef, useState } from 'react'
import { useConsulta } from './useConsulta'
import { solicitar } from '../services/api'

const LIMITE = 20

export function useProductosPaginados(criterio) {
  const sentinela = useRef(null)
  const bloqueoCarga = useRef(false)
  const controlCarga = useRef(null)

  const [productosExtra, setProductosExtra] = useState([])
  const [hayMas, setHayMas] = useState(false)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [errorMas, setErrorMas] = useState('')

  const consulta = useConsulta(
    async (signal) => {
      await new Promise((resolve) =>
        setTimeout(resolve, criterio.texto ? 180 : 0)
      )

      if (signal.aborted) return null

      const productos = await solicitar('/producto', {
        filtros: {
          estado: criterio.estado,
          limite: LIMITE,
          offset: 0,
          ...(criterio.texto
            ? { [criterio.modo]: criterio.texto }
            : {})
        },
        signal
      })

      if (!Array.isArray(productos)) {
        throw new ErrorApi(
          'El servidor no devolvió una lista válida.'
        )
      }

      return {
        criterio,
        productos
      }
    },
    [criterio]
  )

  // Identifica cada búsqueda para evitar mezclar resultados.
  const claveCriterio = JSON.stringify({
    estado: criterio.estado,
    texto: criterio.texto,
    modo: criterio.modo
  })

  // Reiniciar la paginación al cambiar los criterios
  // o al terminar de cargar una nueva primera página.
  useEffect(() => {
    controlCarga.current?.abort()
    controlCarga.current = null

    bloqueoCarga.current = false

    setProductosExtra([])
    setCargandoMas(false)
    setErrorMas('')

    setHayMas(
      consulta.datos?.productos?.length === LIMITE
    )
  }, [claveCriterio, consulta.datos])

  // Cancelar la carga adicional si cambia el criterio.
  useEffect(() => {
    return () => {
      controlCarga.current?.abort()
    }
  }, [claveCriterio])

  // Detectar cuándo se llega al final de la lista.
  useEffect(() => {
    const elemento = sentinela.current
    const productos = consulta.datos?.productos

    if (!elemento || !productos || !hayMas) return

    const observer = new IntersectionObserver(
      async ([entrada]) => {
        if (
          !entrada.isIntersecting ||
          bloqueoCarga.current
        ) {
          return
        }

        bloqueoCarga.current = true

        const control = new AbortController()
        controlCarga.current = control

        setCargandoMas(true)
        setErrorMas('')

        const offset = productos.length + productosExtra.length

        try {
          const pagina = await solicitar('/producto', {
            filtros: {
              estado: criterio.estado,
              limite: LIMITE,
              offset,
              ...(criterio.texto
                ? { [criterio.modo]: criterio.texto }
                : {})
            },
            signal: control.signal
          })

          if (!Array.isArray(pagina)) {
            throw new ErrorApi(
              'El servidor no devolvió una lista válida.'
            )
          }

          if (control.signal.aborted) return

          setProductosExtra((actuales) => [
            ...actuales,
            ...pagina
          ])

          setHayMas(pagina.length === LIMITE)
        } catch (error) {
          if (error.name !== 'AbortError') {
            setErrorMas(error.message)
          }
        } finally {
          if (controlCarga.current === control) {
            controlCarga.current = null
            bloqueoCarga.current = false
            setCargandoMas(false)
          }
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0
      }
    )

    observer.observe(elemento)

    return () => observer.disconnect()
  }, [
    consulta.datos,
    claveCriterio,
    productosExtra.length,
    hayMas
  ])

  const productos = [
    ...(consulta.datos?.productos ?? []),
    ...productosExtra
  ]

  return {
    ...consulta,
    datos: consulta.datos,
    productos,
    sentinela,
    cargandoMas,
    hayMas,
    errorMas
  }
}