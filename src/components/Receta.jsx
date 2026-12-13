import { useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { listarTodo, solicitar } from '../services/api'
import { entero } from '../services/formato'
import { useConsulta } from '../hooks/useConsulta'
import { useAccion } from '../hooks/useAccion'
import { Aviso, Campo, EstadoConsulta } from './Controles'

export default function Receta({ producto }) {
  const puesto = usePuesto()
  const accion = useAccion()
  const [componente, setComponente] = useState('')
  const [cantidad, setCantidad] = useState('')
  const consulta = useConsulta(
    async (signal) => {
      const receta = await solicitar(`/productoxcombo/${producto.id}`, {
        signal
      })
      const activos = await listarTodo('/producto', { estado: 1 }, signal)
      const nombres = new Map(activos.map((item) => [item.id, item]))
      for (const linea of receta) {
        if (!nombres.has(linea.id_componente))
          nombres.set(
            linea.id_componente,
            await solicitar(`/producto/${linea.id_componente}`, { signal })
          )
      }
      return {
        receta,
        activos: activos.filter((item) => item.tipo !== 'combo'),
        nombres
      }
    },
    [producto.id, puesto.version]
  )
  const editable = puesto.admin && puesto.comercial && !accion.ocupado

  return (
    <section className="panel separador">
      <h2>Receta del combo</h2>
      <p className="nota">
        Las cantidades se expresan en unidades o gramos. Después de la primera
        venta, la receta queda fija.
      </p>
      <EstadoConsulta consulta={consulta} />
      {consulta.datos?.receta.map((linea) => (
        <form
          className="fila receta-linea"
          key={linea.id_componente}
          onSubmit={(evento) => {
            evento.preventDefault()
            const formulario = new FormData(evento.currentTarget)
            accion.ejecutar(async () => {
              await solicitar(
                `/productoxcombo/${producto.id}/${linea.id_componente}`,
                {
                  metodo: 'PUT',
                  datos: {
                    cantidad: entero(formulario.get('cantidad'), 1),
                    estado: Number(formulario.get('estado'))
                  }
                }
              )
              consulta.recargar()
              return 'Receta actualizada.'
            })
          }}
        >
          <div className="crecer">
            <strong>
              {consulta.datos.nombres.get(linea.id_componente)?.nombre}
            </strong>
            <small>
              {consulta.datos.nombres.get(linea.id_componente)?.tipo === 'kg'
                ? 'Gramos'
                : 'Unidades'}
            </small>
          </div>
          <Campo
            label="Cantidad"
            name="cantidad"
            type="number"
            min="1"
            step="1"
            required
            defaultValue={linea.cantidad}
            disabled={!editable}
          />
          <Campo label="Estado">
            <select
              name="estado"
              defaultValue={linea.estado}
              disabled={!editable}
            >
              <option value="1">Activo</option>
              <option value="0">Inactivo</option>
            </select>
          </Campo>
          <button disabled={!editable}>Guardar</button>
          <button
            type="button"
            disabled={!editable || !linea.estado}
            onClick={() =>
              accion.ejecutar(async () => {
                await solicitar(
                  `/productoxcombo/${producto.id}/${linea.id_componente}`,
                  { metodo: 'DELETE' }
                )
                consulta.recargar()
                return 'Componente desactivado.'
              })
            }
          >
            Quitar
          </button>
        </form>
      ))}
      <form
        className="separador"
        onSubmit={(evento) => {
          evento.preventDefault()
          accion.ejecutar(async () => {
            await solicitar('/productoxcombo', {
              metodo: 'POST',
              datos: {
                id_combo: producto.id,
                id_componente: entero(componente, 1),
                cantidad: entero(cantidad, 1)
              }
            })
            setComponente('')
            setCantidad('')
            consulta.recargar()
            return 'Componente agregado.'
          })
        }}
      >
        <fieldset disabled={!editable}>
          <Campo label="Componente">
            <select
              required
              value={componente}
              onChange={(evento) => setComponente(evento.target.value)}
            >
              <option value="">Seleccionar producto</option>
              {consulta.datos?.activos.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.nombre} ({item.tipo === 'kg' ? 'g' : 'u.'})
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            label="Cantidad del componente"
            required
            type="number"
            min="1"
            step="1"
            value={cantidad}
            onChange={(evento) => setCantidad(evento.target.value)}
          />
          <button>Agregar componente</button>
        </fieldset>
      </form>
      <Aviso>{accion.error}</Aviso>
      <Aviso tipo="exito">{accion.mensaje}</Aviso>
    </section>
  )
}
