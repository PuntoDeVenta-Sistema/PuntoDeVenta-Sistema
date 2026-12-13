import { useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { listarTodo, solicitar } from '../services/api'
import { datosCierre, fondoInicial, usuariosAcceso } from '../services/cajas'
import { guardarSesion } from '../services/sesion'
import { dinero, entero, fecha } from '../services/formato'
import { useConsulta } from '../hooks/useConsulta'
import { useAccion } from '../hooks/useAccion'
import {
  Aviso,
  Campo,
  EstadoConsulta,
  MedioPago
} from '../components/Controles'
import ConteoCierre from '../components/ConteoCierre'
import Usuarios from '../components/Usuarios'

export default function CajaUsuarios() {
  const puesto = usePuesto()
  const accion = useAccion()
  const fondo = useAccion()
  const [pendiente, setPendiente] = useState(null)
  const [nombre, setNombre] = useState('')
  const [password, setPassword] = useState('')
  const [montoInicial, setMontoInicial] = useState('')
  const [fondoMonto, setFondoMonto] = useState('')
  const usuarios = useConsulta(usuariosAcceso, [puesto.version])
  const ventas = useConsulta(
    (signal) =>
      puesto.caja
        ? solicitar('/venta', {
            filtros: { id_caja: puesto.caja.id, limite: 1 },
            signal
          })
        : Promise.resolve([]),
    [puesto.caja?.id, puesto.version]
  )

  async function preparar(tipo, datos = {}) {
    accion.ejecutar(async () => {
      const cajas = await solicitar('/caja', {
        filtros: {
          estado: 'abierta',
          terminal_id: puesto.terminal,
          limite: 200
        }
      })
      const caja = cajas[0] || null
      if (tipo === 'cerrar' && !caja) {
        puesto.actualizar()
        throw new Error('La caja ya no está abierta.')
      }
      const intencion = { tipo, datos, caja }
      if (caja) {
        setPendiente(intencion)
        return
      }
      await completar(intencion, null)
    })
  }

  async function completar(intencion, contado) {
    const { tipo, datos, caja } = intencion
    const cierre = datosCierre(caja, contado)
    try {
      if (tipo === 'login') {
        const resultado = await solicitar('/sesion/login', {
          metodo: 'POST',
          datos: { ...datos, ...cierre }
        })
        guardarSesion(resultado)
      } else if (tipo === 'logout') {
        await solicitar('/sesion/logout', { metodo: 'POST', datos: cierre })
        guardarSesion(null)
      } else if (tipo === 'abrir') {
        await solicitar('/caja', {
          metodo: 'POST',
          datos: { ...datos, ...cierre }
        })
      } else {
        await solicitar(`/caja/${caja.id}/cerrar`, {
          metodo: 'POST',
          datos: cierre
        })
      }
      setPendiente(null)
      setPassword('')
      puesto.actualizar()
      return 'Operación de caja confirmada.'
    } catch (error) {
      puesto.actualizar()
      if (error.estado === 409) setPendiente(null)
      throw error
    }
  }

  return (
    <>
      <div className="dos-columnas caja-usuarios">
        <div>
          <section className="panel">
            <div className="cabecera-panel">
              <h2>
                {puesto.caja
                  ? `Caja #${puesto.caja.id}`
                  : 'Caja de la terminal'}
              </h2>
              <button onClick={puesto.actualizar}>Actualizar</button>
            </div>
            <EstadoConsulta consulta={puesto.cajaConsulta} />
            {puesto.caja ? (
              <>
                <p className="nota">
                  Abierta el {fecha(puesto.caja.fecha_hora_i)}
                </p>
                <div className="saldos">
                  {puesto.caja.carteras?.map((cartera) => (
                    <div className="saldo" key={cartera.id}>
                      <span>{cartera.nombre}</span>
                      <strong>{dinero(cartera.saldo_actual)}</strong>
                      <small>Inicial: {dinero(cartera.saldo_inicial)}</small>
                    </div>
                  ))}
                </div>
                <button
                  disabled={accion.ocupado}
                  onClick={() => preparar('cerrar')}
                >
                  Cerrar caja
                </button>
              </>
            ) : (
              !puesto.cajaConsulta.cargando &&
              !puesto.cajaConsulta.error && (
                <p className="vacio">
                  Esta terminal no tiene una caja abierta.
                </p>
              )
            )}
            <form
              className="separador"
              onSubmit={(evento) => {
                evento.preventDefault()
                try {
                  preparar('abrir', {
                    monto_inicial_efectivo: entero(montoInicial)
                  })
                } catch (error) {
                  accion.ejecutar(() => {
                    throw error
                  })
                }
              }}
            >
              <h3>{puesto.caja ? 'Abrir otra caja' : 'Abrir caja'}</h3>
              <fieldset disabled={!puesto.comercial || accion.ocupado}>
                <Campo
                  label="Efectivo inicial ($)"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={montoInicial}
                  onChange={(evento) => setMontoInicial(evento.target.value)}
                />
                <button>Abrir caja</button>
              </fieldset>
            </form>
            {puesto.caja &&
              puesto.sesion &&
              !ventas.cargando &&
              !ventas.error &&
              ventas.datos?.length === 0 && (
                <form
                  className="separador"
                  onSubmit={(evento) => {
                    evento.preventDefault()
                    fondo.ejecutar(async () => {
                      await fondoInicial(puesto.caja.id, entero(fondoMonto))
                      puesto.actualizar()
                      setFondoMonto('')
                      return 'Fondo inicial confirmado.'
                    })
                  }}
                >
                  <h3>Cargar fondo inicial</h3>
                  <p className="nota">
                    Disponible antes de la primera venta de esta caja. Conserva
                    los movimientos ya registrados.
                  </p>
                  <fieldset disabled={!puesto.comercial || fondo.ocupado}>
                    <Campo
                      label="Saldo inicial de efectivo ($)"
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={fondoMonto}
                      onChange={(evento) => setFondoMonto(evento.target.value)}
                    />
                    <button>Cargar fondo inicial</button>
                  </fieldset>
                  <Aviso>{fondo.error}</Aviso>
                  <Aviso tipo="exito">{fondo.mensaje}</Aviso>
                </form>
              )}
            <Aviso>{accion.error}</Aviso>
            <Aviso tipo="exito">{accion.mensaje}</Aviso>
          </section>
          <Movimientos />
        </div>
        <div>
          <section className="panel">
            <h2>{puesto.sesion ? 'Cambiar de cuenta' : 'Iniciar sesión'}</h2>
            <p className="nota">
              {puesto.sesion
                ? `Usuario actual: ${puesto.sesion.usuario.nombre}`
                : 'Podés vender de forma anónima o identificarte.'}
            </p>
            <EstadoConsulta consulta={usuarios} />
            <form
              onSubmit={(evento) => {
                evento.preventDefault()
                preparar('login', { nombre_usuario: nombre, password })
              }}
            >
              <fieldset disabled={accion.ocupado}>
                <Campo label="Usuario">
                  <select
                    required
                    value={nombre}
                    onChange={(evento) => setNombre(evento.target.value)}
                  >
                    <option value="">Seleccionar usuario</option>
                    {usuarios.datos?.map((usuario) => (
                      <option
                        key={usuario.nombre_usuario}
                        value={usuario.nombre_usuario}
                      >
                        {usuario.nombre_usuario}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo
                  label="Contraseña"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(evento) => setPassword(evento.target.value)}
                />
                <div className="acciones">
                  <button className="primario">
                    {puesto.sesion ? 'Cambiar cuenta' : 'Ingresar'}
                  </button>
                  {puesto.sesion && (
                    <button type="button" onClick={() => preparar('logout')}>
                      Cerrar sesión
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          </section>
          <Usuarios />
        </div>
      </div>
      {pendiente && (
        <ConteoCierre
          caja={pendiente.caja}
          ocupado={accion.ocupado}
          error={accion.error}
          cancelar={() => setPendiente(null)}
          continuar={(contado) =>
            accion.ejecutar(() => completar(pendiente, contado))
          }
        />
      )}
    </>
  )
}

function Movimientos() {
  const puesto = usePuesto()
  const accion = useAccion()
  const [medio, setMedio] = useState('efectivo')
  const [tipo, setTipo] = useState('ingreso')
  const [monto, setMonto] = useState('')
  const [motivo, setMotivo] = useState('')
  const consulta = useConsulta(
    (signal) =>
      puesto.caja
        ? listarTodo('/movimiento', { id_caja: puesto.caja.id }, signal)
        : Promise.resolve([]),
    [puesto.caja?.id, puesto.version]
  )
  return (
    <section className="panel separador">
      <h2>Movimientos manuales</h2>
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          accion.ejecutar(async () => {
            await solicitar('/movimiento', {
              metodo: 'POST',
              datos: {
                medio_pago: medio,
                monto: entero(monto, 1) * (tipo === 'retiro' ? -1 : 1),
                motivo: motivo.trim(),
                ...(puesto.caja ? { id_caja: puesto.caja.id } : {})
              }
            })
            puesto.actualizar()
            setMonto('')
            setMotivo('')
            return 'Movimiento confirmado.'
          })
        }}
      >
        <fieldset disabled={!puesto.comercial || accion.ocupado}>
          <div className="fila">
            <MedioPago value={medio} onChange={setMedio} />
            <Campo label="Movimiento">
              <select
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value)}
              >
                <option value="ingreso">Ingreso</option>
                <option value="retiro">Retiro</option>
              </select>
            </Campo>
          </div>
          <Campo
            label="Monto ($)"
            type="number"
            required
            min="1"
            step="1"
            value={monto}
            onChange={(evento) => setMonto(evento.target.value)}
          />
          <Campo
            label="Motivo"
            required
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
          />
          <button>Registrar movimiento</button>
        </fieldset>
      </form>
      <Aviso>{accion.error}</Aviso>
      <Aviso tipo="exito">{accion.mensaje}</Aviso>
      <EstadoConsulta
        consulta={consulta}
        vacio="Sin movimientos manuales en esta caja."
      />
      {consulta.datos?.map((item) => (
        <div className="fila registro" key={item.id}>
          <div className="crecer">
            <strong>{item.motivo}</strong>
            <small>
              {fecha(item.fecha_hora)} · {item.medio_pago}
            </small>
          </div>
          <strong>{dinero(item.monto)}</strong>
        </div>
      ))}
    </section>
  )
}
