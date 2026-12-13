import { useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { listarTodo } from '../services/api'
import { cargarEstadisticas, resumirLineas } from '../services/estadisticas'
import {
  dinero,
  estadoConteo,
  fecha,
  mesActual,
  rangoMes
} from '../services/formato'
import { useConsulta } from '../hooks/useConsulta'
import { Campo, EstadoConsulta, Stock } from '../components/Controles'

export default function Estadisticas() {
  const puesto = usePuesto()
  const [mes, setMes] = useState(mesActual())
  const [usuario, setUsuario] = useState('')
  const [cajaId, setCajaId] = useState('')
  const [conteo, setConteo] = useState('')
  const [filtros, setFiltros] = useState(() => rangoMes(mesActual()))
  const consulta = useConsulta(
    (signal) => cargarEstadisticas(filtros, signal),
    [filtros, puesto.version]
  )
  const stock = useConsulta(
    (signal) =>
      listarTodo('/producto', { estado: 1 }, signal).then((productos) =>
        productos.filter(
          (producto) =>
            producto.tipo !== 'combo' && producto.stock < producto.stock_minimo
        )
      ),
    [puesto.version]
  )
  const usuarios = useConsulta(
    async (signal) => {
      if (!puesto.admin) return []
      const activos = await listarTodo('/usuario', { estado: 1 }, signal)
      const inactivos = await listarTodo('/usuario', { estado: 0 }, signal)
      return [...activos, ...inactivos]
    },
    [puesto.admin]
  )
  const datos = consulta.datos
  const cajas =
    datos?.cajas.filter(
      (caja) =>
        (!cajaId || caja.id === Number(cajaId)) &&
        (!conteo || estadoConteo(caja) === conteo)
    ) || []
  const ventas =
    datos?.ventas.filter(
      (venta) => !cajaId || venta.id_caja === Number(cajaId)
    ) || []
  const devoluciones =
    datos?.devoluciones.filter(
      (devolucion) => !cajaId || devolucion.id_caja === Number(cajaId)
    ) || []

  return (
    <div className="estadisticas">
      <section className="panel">
        <form
          className="filtros"
          onSubmit={(evento) => {
            evento.preventDefault()
            setCajaId('')
            setFiltros({
              ...rangoMes(mes),
              ...(usuario ? { id_us: usuario } : {})
            })
          }}
        >
          <Campo
            label="Mes calendario"
            type="month"
            required
            value={mes}
            onChange={(evento) => setMes(evento.target.value)}
          />
          {puesto.admin && (
            <Campo label="Usuario">
              <select
                value={usuario}
                onChange={(evento) => setUsuario(evento.target.value)}
              >
                <option value="">Todos los usuarios y anónimos</option>
                {usuarios.datos?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre} · {item.nombre_usuario}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <button className="primario">Consultar período</button>
        </form>
        {puesto.admin && (
          <EstadoConsulta
            consulta={usuarios}
            vacio="No hay usuarios registrados."
          />
        )}
        <p className="nota">
          Cajas: fecha de apertura. Ventas y devoluciones: fecha de operación.
          Alcance:{' '}
          {puesto.admin
            ? 'historial autorizado de todas las terminales'
            : 'esta terminal'}
          . Se recorren todas las páginas del mes, hasta 200 registros por
          solicitud.
        </p>
        <p className="nota">
          Período consultado: {fecha(filtros.desde)} — {fecha(filtros.hasta)}
          {filtros.id_us ? ` · Usuario ID ${filtros.id_us}` : ''}
        </p>
      </section>
      <EstadoConsulta consulta={consulta} />
      {datos && (
        <>
          <div className="indicadores">
            <div className="panel">
              <span>Ventas confirmadas</span>
              <strong>{dinero(datos.totalVentas)}</strong>
              <small>
                {datos.ventas.length} operaciones · período completo
              </small>
            </div>
            <div className="panel">
              <span>Devoluciones confirmadas</span>
              <strong>{dinero(datos.totalDevoluciones)}</strong>
              <small>
                {datos.devoluciones.length} operaciones · período completo
              </small>
            </div>
            <div className="panel">
              <span>Cajas abiertas en el período</span>
              <strong>{datos.cajas.length}</strong>
              <small>Incluye cajas actualmente cerradas</small>
            </div>
          </div>
          <section className="panel">
            <h2>Cajas y carteras</h2>
            <div className="fila">
              <Campo label="Caja para los desgloses">
                <select
                  value={cajaId}
                  onChange={(evento) => setCajaId(evento.target.value)}
                >
                  <option value="">Todas las cajas</option>
                  {[
                    ...new Set([
                      ...datos.cajas.map((caja) => caja.id),
                      ...datos.ventas.map((venta) => venta.id_caja),
                      ...datos.devoluciones.map(
                        (devolucion) => devolucion.id_caja
                      )
                    ])
                  ].map((id) => (
                    <option key={id} value={id}>
                      Caja #{id}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Conteo de cierre (solo tabla de cajas)">
                <select
                  value={conteo}
                  onChange={(evento) => setConteo(evento.target.value)}
                >
                  <option value="">Todos</option>
                  {[
                    'Caja abierta',
                    'Con diferencia',
                    'Coincidente',
                    'Monto final no cargado'
                  ].map((estado) => (
                    <option key={estado}>{estado}</option>
                  ))}
                </select>
              </Campo>
            </div>
            <div className="tabla-contenedor">
              <table>
                <thead>
                  <tr>
                    <th>Caja / usuario</th>
                    <th>Apertura / cierre</th>
                    <th>Carteras: inicial / actual o final</th>
                    <th>Conteo de efectivo</th>
                  </tr>
                </thead>
                <tbody>
                  {cajas.map((caja) => {
                    const esperado = caja.carteras.find(
                      (cartera) => cartera.nombre === 'efectivo'
                    )?.saldo_actual
                    return (
                      <tr key={caja.id}>
                        <td>
                          #{caja.id}
                          <small>
                            {caja.sesion?.id_us
                              ? `Usuario #${caja.sesion.id_us}`
                              : 'Anónimo'}
                          </small>
                        </td>
                        <td>
                          {fecha(caja.fecha_hora_i)}
                          <small>
                            {caja.fecha_hora_f
                              ? fecha(caja.fecha_hora_f)
                              : 'Abierta'}
                          </small>
                        </td>
                        <td>
                          {caja.carteras.map((cartera) => (
                            <div key={cartera.id}>
                              {cartera.nombre}: {dinero(cartera.saldo_inicial)}{' '}
                              / {dinero(cartera.saldo_actual)}
                            </div>
                          ))}
                        </td>
                        <td>
                          {estadoConteo(caja)}
                          {caja.fecha_hora_f &&
                            caja.monto_final_efectivo != null && (
                              <>
                                <small>
                                  Esperado: {dinero(esperado)} · Contado:{' '}
                                  {dinero(caja.monto_final_efectivo)}
                                </small>
                                <small>
                                  Diferencia:{' '}
                                  {esperado == null
                                    ? '—'
                                    : dinero(
                                        caja.monto_final_efectivo - esperado
                                      )}
                                </small>
                              </>
                            )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!cajas.length && (
                <p className="vacio">Sin cajas para estos filtros.</p>
              )}
            </div>
          </section>
          <Desglose
            datos={datos}
            ventas={ventas}
            devoluciones={devoluciones}
            cajaId={cajaId}
          />
          <section className="panel">
            <h2>Operaciones del período {cajaId && `· Caja #${cajaId}`}</h2>
            <div className="tabla-contenedor">
              <table>
                <thead>
                  <tr>
                    <th>Venta</th>
                    <th>Fecha</th>
                    <th>Caja</th>
                    <th>Medio</th>
                    <th>Total</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((venta) => (
                    <tr key={venta.id}>
                      <td>#{venta.id}</td>
                      <td>{fecha(venta.fecha_hora)}</td>
                      <td>#{venta.id_caja}</td>
                      <td>{venta.medio_pago}</td>
                      <td>{dinero(venta.monto)}</td>
                      <td>
                        <button onClick={() => puesto.verVenta(venta.id)}>
                          Ver venta
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      <section className="panel">
        <h2>
          Stock bajo <span className="etiqueta">Catálogo actual</span>
        </h2>
        <p className="nota">
          No depende de los filtros históricos. Productos activos por debajo de
          su mínimo.
        </p>
        <EstadoConsulta
          consulta={stock}
          vacio="No hay productos por debajo del mínimo."
        />
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock actual</th>
                <th>Mínimo</th>
              </tr>
            </thead>
            <tbody>
              {stock.datos?.map((producto) => (
                <tr key={producto.id}>
                  <td>{producto.nombre}</td>
                  <td>
                    <Stock producto={producto} />
                  </td>
                  <td>
                    {producto.stock_minimo}{' '}
                    {producto.tipo === 'kg' ? 'g' : 'u.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Desglose({ datos, ventas, devoluciones, cajaId }) {
  // El filtro por caja opera sobre el conjunto completo ya descargado.
  const productosVenta = resumirLineas(ventas)
  const productosDevolucion = resumirLineas(devoluciones, datos.originales)
  return (
    <>
      <section className="panel">
        <h2>Ventas por producto {cajaId && `· Caja #${cajaId}`}</h2>
        <TablaProductos filas={productosVenta} nombres={datos.nombres} />
        <p>
          Total del desglose:{' '}
          <strong>
            {dinero(ventas.reduce((suma, venta) => suma + venta.monto, 0))}
          </strong>
        </p>
      </section>
      <section className="panel">
        <h2>Devoluciones {cajaId && `· Caja #${cajaId}`}</h2>
        <TablaProductos filas={productosDevolucion} nombres={datos.nombres} />
        <div className="saldos">
          {['efectivo', 'transferencia', 'tarjeta'].map((medio) => (
            <div className="saldo" key={medio}>
              <span>{medio}</span>
              <strong>
                {dinero(
                  devoluciones
                    .filter((item) => item.medio_pago === medio)
                    .reduce((suma, item) => suma + item.monto, 0)
                )}
              </strong>
            </div>
          ))}
        </div>
        <p className="nota">
          Las devoluciones se muestran por separado, sin descontarlas de las
          ventas.
        </p>
      </section>
    </>
  )
}

function TablaProductos({ filas, nombres }) {
  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Unidades / combos</th>
            <th>Porciones</th>
            <th>Peso total</th>
            <th>Importe histórico</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.id_producto}>
              <td>
                {nombres.get(fila.id_producto)?.nombre}
                <small>ID {fila.id_producto} · nombre actual</small>
              </td>
              <td>{fila.unidades} u.</td>
              <td>{fila.porciones}</td>
              <td>{fila.gramos} g</td>
              <td>{dinero(fila.monto)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filas.length && (
        <p className="vacio">Sin operaciones en este período.</p>
      )}
    </div>
  )
}
