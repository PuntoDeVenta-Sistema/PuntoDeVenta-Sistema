import { useEffect, useRef } from 'react'

export function Campo({ label, children, ...props }) {
  return (
    <label className="campo">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  )
}

export function MedioPago({ value, onChange, disabled }) {
  return (
    <Campo label="Medio de pago">
      <select
        value={value}
        onChange={(evento) => onChange(evento.target.value)}
        disabled={disabled}
      >
        <option value="efectivo">Efectivo</option>
        <option value="transferencia">Transferencia</option>
        <option value="tarjeta">Tarjeta</option>
      </select>
    </Campo>
  )
}

export function Aviso({ children, tipo = 'error' }) {
  return children ? (
    <div
      className={`aviso ${tipo}`}
      role={tipo === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  ) : null
}

export function EstadoConsulta({
  consulta,
  vacio = 'No hay registros para mostrar.'
}) {
  if (consulta.cargando)
    return (
      <p className="vacio" role="status">
        Cargando…
      </p>
    )
  if (consulta.error)
    return (
      <Aviso tipo="alert">
        {consulta.error}{' '}
        <button className='peligro' onClick={consulta.recargar}>Volver a consultar</button>
      </Aviso>
    )
  if (Array.isArray(consulta.datos) && !consulta.datos.length)
    return <p className="vacio">{vacio}</p>
  return null
}

export function Modal({ titulo, children, cerrar }) {
  const dialogo = useRef(null)
  useEffect(() => {
    const anterior = document.activeElement
    dialogo.current.showModal()
    return () => {
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])
  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-dialogo"
      onCancel={(evento) => {
        evento.preventDefault()
        cerrar()
      }}
    >
      <div className="cabecera-panel">
        <h2 id="titulo-dialogo">{titulo}</h2>
        <button type="button" aria-label="Cerrar diálogo" onClick={cerrar}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Stock({ producto }) {
  if (producto.tipo === 'combo')
    return <span className="stock">Según receta</span>
  const bajo = producto.stock < producto.stock_minimo
  return (
    <span className={`stock ${bajo ? 'bajo' : ''}`}>
      {producto.stock} {producto.tipo === 'kg' ? 'g' : 'u.'}
      {bajo ? ' · Bajo mínimo' : ''}
    </span>
  )
}
