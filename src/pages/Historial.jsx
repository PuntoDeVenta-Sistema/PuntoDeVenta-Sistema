import { useEffect, useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { listarTodo, solicitar, mensajeOperacion } from '../services/api'
import {
  cargarVenta,
  cantidadesDevueltas,
  recientes
} from '../services/historial'
import { dinero, entero, fecha, mesActual, rangoMes } from '../services/formato'
import { useConsulta } from '../hooks/useConsulta'
import { useAccion } from '../hooks/useAccion'
import {
  Aviso,
  Campo,
  EstadoConsulta,
  MedioPago,
  Modal
} from '../components/Controles'

export default function Historial({ ventaInicial }) {
  const puesto = usePuesto()
  const [idVenta, setIdVenta] = useState(ventaInicial)
  const [historico, setHistorico] = useState(Boolean(ventaInicial))
  const [mes, setMes] = useState(mesActual())
  useEffect(() => {
    setIdVenta(ventaInicial)
    setHistorico(Boolean(ventaInicial))
  }, [ventaInicial])
  const consulta = useConsulta(
    async (signal) => {
      if (!historico && !puesto.caja) return []
      const filtros = historico ? rangoMes(mes) : { id_caja: puesto.caja.id }
      return recientes(await listarTodo('/venta', filtros, signal))
    },
    [historico, mes, puesto.caja?.id, puesto.version]
  )

  return (
    <div className="dos-columnas">
      <section className="panel">
        <div className="cabecera-panel">
          <h2>Ventas registradas</h2>
          <button
            onClick={() => {
              consulta.recargar()
              puesto.actualizar()
            }}
          >
            Actualizar
          </button>
        </div>
        <Campo label="Consultar">
          <select
            value={historico ? 'historial' : 'actual'}
            onChange={(evento) => {
              setHistorico(evento.target.value === 'historial')
              setIdVenta(null)
            }}
          >
            <option value="actual">Caja abierta de esta terminal</option>
            <option value="historial">Historial por mes</option>
          </select>
        </Campo>
        {historico && (
          <>
            <Campo
              label="Mes de la operación"
              type="month"
              required
              value={mes}
              onChange={(evento) => {
                setMes(evento.target.value)
                setIdVenta(null)
              }}
            />
            <p className="nota">
              {puesto.admin
                ? 'Historial de todas las terminales.'
                : 'Historial de esta terminal.'}
            </p>
          </>
        )}
        <EstadoConsulta
          consulta={consulta}
          vacio={
            !historico && !puesto.caja
              ? 'Esta terminal no tiene caja abierta.'
              : 'No hay ventas en este período o caja.'
          }
        />
        <div className="lista-operaciones">
          {consulta.datos?.map((venta) => (
            <button
              className={`registro venta-registro ${idVenta === venta.id ? 'seleccionado' : ''}`}
              key={venta.id}
              onClick={() => setIdVenta(venta.id)}
            >
              <div>
                <strong>Venta #{venta.id}</strong>
                <small>
                  {fecha(venta.fecha_hora)} · Caja #{venta.id_caja}
                </small>
                <span className="etiqueta">{venta.medio_pago}</span>
              </div>
              <strong>{dinero(venta.monto)}</strong>
            </button>
          ))}
        </div>
      </section>
      <div>
        {idVenta ? (
          <DetalleVenta key={idVenta} id={idVenta} />
        ) : (
          <section className="panel vacio">
            <h2>Detalle de la venta</h2>
            <p>
              Seleccioná una operación para ver sus productos y devoluciones.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}

function DetalleVenta({ id }) {
  const puesto = usePuesto()
  const [devolver, setDevolver] = useState(false)
  const [confirmada, setConfirmada] = useState(null)
  const [errorOperacion, setErrorOperacion] = useState('')
  const consulta = useConsulta(
    (signal) => cargarVenta(id, signal),
    [id, puesto.version]
  )
  const datos = consulta.datos
  const venta = datos?.venta
  const mismaCaja = Boolean(
    puesto.caja &&
      venta?.id_caja === puesto.caja.id &&
      !puesto.caja.fecha_hora_f
  )
  const devueltas = cantidadesDevueltas(datos?.devoluciones || [])

  useEffect(() => {
    if (!puesto.caja || (venta && !mismaCaja)) setDevolver(false)
  }, [puesto.caja?.id, puesto.caja?.fecha_hora_f, venta, mismaCaja])

  return (
    <section className="panel">
      <div className="cabecera-panel">
        <h2>Venta #{id}</h2>
        <button onClick={consulta.recargar}>Actualizar detalle</button>
      </div>
      <EstadoConsulta consulta={consulta} />
      <Aviso>{errorOperacion}</Aviso>
      {datos && (
        <>
          <p>
            {fecha(venta.fecha_hora)} · Caja #{venta.id_caja} ·{' '}
            {venta.medio_pago}
          </p>
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Precio histórico</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {venta.detalle.map((linea) => (
                  <tr key={linea.id}>
                    <td>
                      {datos.productos.get(linea.id_producto)?.nombre}
                      <small>Nombre actual · ID {linea.id_producto}</small>
                    </td>
                    <td>
                      {linea.cantidad}{' '}
                      {linea.gramos_por_unidad
                        ? `porciones de ${linea.gramos_por_unidad} g`
                        : 'u.'}
                      <small>
                        Devueltas: {devueltas.get(linea.id) || 0} · Restantes:{' '}
                        {linea.cantidad - (devueltas.get(linea.id) || 0)}
                      </small>
                    </td>
                    <td>
                      {dinero(linea.precio_unitario)}
                      {linea.gramos_por_unidad ? '/kg' : '/u.'}
                    </td>
                    <td>{dinero(linea.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="total">
            <span>Total confirmado</span>
            <strong>{dinero(venta.monto)}</strong>
          </div>
          {mismaCaja && puesto.comercial ? (
            <button className="primario" onClick={() => setDevolver(!devolver)}>
              {devolver ? 'Ocultar devolución' : 'Realizar devolución'}
            </button>
          ) : (
            <p className="nota">
              Las devoluciones requieren licencia habilitada y la misma caja
              abierta de esta terminal.
            </p>
          )}
          {devolver && mismaCaja && puesto.comercial && (
            <FormularioDevolucion
              datos={datos}
              devueltas={devueltas}
              confirmado={(resultado) => {
                setErrorOperacion('')
                setConfirmada(resultado)
                setDevolver(false)
                puesto.actualizar()
              }}
              refrescar={(mensaje) => {
                setErrorOperacion(mensaje)
                setDevolver(false)
                consulta.recargar()
                puesto.actualizar()
              }}
            />
          )}
          <div className="separador">
            <h3>Devoluciones de esta venta</h3>
            {!datos.devoluciones.length && (
              <p className="nota">Todavía no hay devoluciones.</p>
            )}
            {recientes(datos.devoluciones).map((item) => (
              <article className="registro" key={item.id}>
                <div className="fila">
                  <strong>Devolución #{item.id}</strong>
                  <strong>{dinero(item.monto)}</strong>
                </div>
                <p>{item.motivo}</p>
                <small>
                  {fecha(item.fecha_hora)} · {item.medio_pago}
                </small>
                {item.detalle.map((linea) => (
                  <p key={linea.id}>
                    {datos.productos.get(linea.id_producto)?.nombre} ·{' '}
                    {linea.cantidad}{' '}
                    {venta.detalle.find(
                      (original) => original.id === linea.id_detalle_venta
                    )?.gramos_por_unidad
                      ? 'porciones'
                      : 'unidades'}{' '}
                    · {dinero(linea.subtotal)} ·{' '}
                    {linea.retorna_stock ? 'Repone stock' : 'Sin reposición'}
                  </p>
                ))}
              </article>
            ))}
          </div>
        </>
      )}
      {confirmada && (
        <Modal
          titulo="Devolución confirmada"
          cerrar={() => setConfirmada(null)}
        >
          <p>Devolución #{confirmada.id}</p>
          <p className="importe-grande">{dinero(confirmada.monto)}</p>
          <button
            className="primario"
            autoFocus
            onClick={() => setConfirmada(null)}
          >
            Continuar
          </button>
        </Modal>
      )}
    </section>
  )
}

function FormularioDevolucion({ datos, devueltas, confirmado, refrescar }) {
  const puesto = usePuesto()
  const accion = useAccion()
  const [medio, setMedio] = useState(datos.venta.medio_pago)
  const [motivo, setMotivo] = useState('')
  const [lineas, setLineas] = useState({})
  function cambiar(id, campo, valor) {
    setLineas((actual) => ({
      ...actual,
      [id]: { ...actual[id], [campo]: valor }
    }))
  }

  return (
    <form
      className="separador"
      onSubmit={(evento) => {
        evento.preventDefault()
        accion.ejecutar(async () => {
          const detalle = datos.venta.detalle
            .filter((linea) => lineas[linea.id]?.elegida)
            .map((linea) => {
              const cantidad = entero(lineas[linea.id].cantidad, 1)
              if (cantidad > linea.cantidad - (devueltas.get(linea.id) || 0))
                throw new Error(
                  'La cantidad supera lo pendiente de devolución.'
                )
              return {
                id_detalle_venta: linea.id,
                cantidad,
                retorna_stock: Boolean(lineas[linea.id].retorna_stock)
              }
            })
          if (!detalle.length)
            throw new Error('Seleccioná al menos una línea para devolver.')
          try {
            confirmado(
              await solicitar('/devolucion', {
                metodo: 'POST',
                comercial: true,
                datos: {
                  id_venta: datos.venta.id,
                  id_caja: puesto.caja.id,
                  medio_pago: medio,
                  motivo: motivo.trim(),
                  detalle
                }
              })
            )
          } catch (error) {
            if (error.name === 'AbortError') throw error
            // Un conflicto requiere volver a leer el saldo real y la caja.
            if (error.estado === 409) {
              refrescar(mensajeOperacion(error, 'devolucion'))
              return
            }
            throw new Error(mensajeOperacion(error, 'devolucion'))
          }
        })
      }}
    >
      <h3>Registrar devolución</h3>
      <fieldset disabled={accion.ocupado}>
        <Campo
          label="Motivo de la devolución"
          required
          value={motivo}
          onChange={(evento) => setMotivo(evento.target.value)}
        />
        <MedioPago value={medio} onChange={setMedio} />
        {datos.venta.detalle.map((linea) => {
          const restantes = linea.cantidad - (devueltas.get(linea.id) || 0)
          const elegida = Boolean(lineas[linea.id]?.elegida)
          return (
            <div className="devolucion-linea" key={linea.id}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={elegida}
                  disabled={!restantes}
                  onChange={(evento) =>
                    cambiar(linea.id, 'elegida', evento.target.checked)
                  }
                />
                {datos.productos.get(linea.id_producto)?.nombre}
              </label>
              <small>
                Restantes: {restantes}
                {linea.gramos_por_unidad
                  ? ` porciones indivisibles de ${linea.gramos_por_unidad} g`
                  : ' unidades'}
              </small>
              {elegida && (
                <>
                  <Campo
                    label={
                      linea.gramos_por_unidad
                        ? 'Porciones completas a devolver'
                        : 'Unidades a devolver'
                    }
                    type="number"
                    min="1"
                    max={restantes}
                    step="1"
                    required
                    value={lineas[linea.id]?.cantidad ?? ''}
                    onChange={(evento) =>
                      cambiar(linea.id, 'cantidad', evento.target.value)
                    }
                  />
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={Boolean(lineas[linea.id]?.retorna_stock)}
                      onChange={(evento) =>
                        cambiar(
                          linea.id,
                          'retorna_stock',
                          evento.target.checked
                        )
                      }
                    />
                    Reponer stock
                  </label>
                </>
              )}
            </div>
          )
        })}
        <p className="nota">
          El servidor calcula el reintegro con el precio y subtotal históricos.
        </p>
        <button className="primario">
          {accion.ocupado ? 'Confirmando…' : 'Confirmar devolución'}
        </button>
      </fieldset>
      <Aviso>{accion.error}</Aviso>
    </form>
  )
}
