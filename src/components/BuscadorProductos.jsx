import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { listarTodo } from '../services/api'
import { dinero } from '../services/formato'
import { useConsulta } from '../hooks/useConsulta'
import { Campo, EstadoConsulta, Stock } from './Controles'

export default function BuscadorProductos({
  seleccionar,
  referencia,
  version,
  catalogo = false,
  seleccionado,
}) {
  const [texto, setTexto] = useState('')
  const [modo, setModo] = useState('codigo_barras')
  const [estado, setEstado] = useState('1')

  const enterPendiente = useRef(null)


  const criterio = useMemo(
    () => ({
      texto: texto.trim(),
      modo,
      estado,
      version
    }),
    [texto, modo, estado, version]
  )

  const consulta = useConsulta(
    async (signal) => {
      await new Promise((resolve) =>
        setTimeout(resolve, criterio.texto ? 180 : 0)
      )

      if (signal.aborted) return null

      const productos = await listarTodo(
        '/producto',
        {
          estado: criterio.estado,
          ...(criterio.texto
            ? { [criterio.modo]: criterio.texto }
            : {})
        },
        signal
      )

      return { criterio, productos }
    },
    [criterio]
  )

  // Solo utilizar resultados correspondientes a la búsqueda actual.
  const resultadoActual =
    consulta.datos?.criterio === criterio
      ? consulta.datos
      : null

  const productos = resultadoActual?.productos

  // Centralizar la selección y limpieza del buscador.
  const elegirProducto = useCallback(
    (producto) => {
      seleccionar(producto)
    },
    [seleccionar]
  )

  // Selección automática por código exacto
  // o mediante un Enter pendiente.
  useEffect(() => {
    if (!criterio.texto || !productos) return

    if (modo === 'codigo_barras') {
      const coincidenciasExactas = productos.filter(
        (producto) =>
          String(producto.codigo_barras) === criterio.texto
      )

      if (coincidenciasExactas.length === 1) {
        elegirProducto(coincidenciasExactas[0])
        return
      }
    }

    if (enterPendiente.current === criterio) {
      enterPendiente.current = null

      if (productos.length === 1) {
        elegirProducto(productos[0])
      }
    }
  }, [productos, criterio, modo, elegirProducto])

  function manejarTeclado(evento) {
    if (evento.key !== 'Enter') return

    evento.preventDefault()

    if (!criterio.texto || evento.repeat) return

    // Si la consulta todavía no terminó,
    // guardar la intención de seleccionar.
    if (!resultadoActual) {
      enterPendiente.current = criterio
      return
    }

    if (productos.length === 1) {
      elegirProducto(productos[0])
    }
  }

  return (
    <section className="panel buscador">
      <div className="cabecera-panel">
        <h2>{catalogo ? 'Catálogo' : 'Buscar productos'}</h2>

        <span className="etiqueta">
          {productos?.length ?? '—'} productos
        </span>
      </div>

      <div className="fila">
        <Campo label="Buscar por">
          <select
            value={modo}
            onChange={(evento) => setModo(evento.target.value)}
          >
            <option value="codigo_barras">Código de barras</option>
            <option value="nombre">Nombre</option>
          </select>
        </Campo>

        <label className="campo crecer">
          <span>
            {modo === 'nombre'
              ? 'Nombre del producto'
              : 'Código de barras'}
          </span>

          <input
            ref={referencia}
            type="search"
            value={texto}
            onChange={(evento) => {
              enterPendiente.current = null
              setTexto(evento.target.value)
            }}
            onKeyDown={manejarTeclado}
            placeholder={
              modo === 'nombre'
                ? 'Escribí para buscar…'
                : 'Escaneá o escribí el código…'
            }
          />
        </label>
      </div>

      {catalogo && (
        <Campo label="Estado">
          <select
            value={estado}
            onChange={(evento) => setEstado(evento.target.value)}
          >
            <option value="1">Activos</option>
            <option value="0">Inactivos</option>
          </select>
        </Campo>
      )}

      <EstadoConsulta
        consulta={{
          ...consulta,
          datos: productos
        }}
        vacio="No se encontraron productos."
      />

      <div className="lista-productos">
        {productos?.map((producto) => (
          <button
            type="button"
            key={producto.id}
            className={`producto ${
              seleccionado === producto.id ? 'seleccionado' : ''
            }`}
            onClick={() => elegirProducto(producto)}
          >
            <span className={`tipo-producto ${producto.tipo}`}>
              {producto.tipo === 'kg'
                ? 'kg'
                : producto.tipo === 'combo'
                  ? '×'
                  : 'u'}
            </span>

            <span className="producto-nombre">
              <strong>{producto.nombre}</strong>

              <small>
                {producto.codigo_barras || 'Sin código'} · {producto.tipo}
              </small>

              <Stock producto={producto} />

              {catalogo && producto.tipo !== 'combo' && (
                <small>
                  Mínimo: {producto.stock_minimo}{' '}
                  {producto.tipo === 'kg' ? 'g' : 'u.'}
                </small>
              )}
            </span>

            <span className="precio">
              {dinero(producto.precio)}

              <small>
                {producto.tipo === 'kg' ? 'por kg' : 'por unidad'}
              </small>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}