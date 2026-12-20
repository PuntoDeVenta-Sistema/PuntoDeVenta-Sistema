import { solicitar } from '../services/api'
import { fecha } from '../services/formato'
import { useAccion } from '../hooks/useAccion'
import { Aviso } from './Controles'

export default function Licencia({ licencia, error, admin, actualizar }) {
  const accion = useAccion()
  async function importar(evento) {
    const archivo = evento.target.files[0]
    evento.target.value = ''
    if (!archivo) return
    await accion.ejecutar(async () => {
      const datos = JSON.parse(await archivo.text())
      actualizar(
        await solicitar('/licencia/importar', { metodo: 'POST', datos })
      )
      return 'Licencia importada.'
    })
  }
  const requiereAtencion = licencia && licencia.estado !== 'vigente'
  return (
    <section
      className={`licencia ${requiereAtencion ? 'atencion' : ''}`}
      aria-label="Licencia"
    >
      <div>
        <strong>Licencia {licencia?.estado || 'sin consultar'}</strong>
        {licencia?.advertencia && (
          <p>
            {licencia.advertencia.replace(
              'grace_until_utc',
              fecha(licencia.grace_until_utc)
            )}
          </p>
        )}
        {licencia?.segundos_gracia_restantes != null && (
          <p>
            Tiempo informado:{' '}
            {Math.ceil(licencia.segundos_gracia_restantes / 3600)} horas · Fin
            de gracia: {fecha(licencia.grace_until_utc)}
          </p>
        )}
      </div>
      {requiereAtencion &&(
        <div className="acciones">
          <button
            disabled={accion.ocupado}
            onClick={() =>
              accion.ejecutar(async () => {
                actualizar(
                  await solicitar('/licencia/reintentar', { metodo: 'POST' })
                )
                return 'Estado de licencia actualizado.'
              })
            }
          >
            Renovar online
          </button>
          <label className="boton-archivo">
            Importar licencia
            <input
              type="file"
              accept=".miposlic,application/json"
              disabled={accion.ocupado}
              onChange={importar}
            />
          </label>
        </div>
      )}
      <Aviso>{error || accion.error}</Aviso>
      <Aviso tipo="exito">{accion.mensaje}</Aviso>
    </section>
  )
}
