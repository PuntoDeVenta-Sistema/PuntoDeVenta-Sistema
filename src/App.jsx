import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  obtenerRevision,
  obtenerSesion,
  obtenerTerminal,
  suscribirSesion
} from './services/sesion'
import { solicitar } from './services/api'
import { useConsulta } from './hooks/useConsulta'
import { useCarrito } from './hooks/useCarrito'
import { ContextoPuesto } from './hooks/usePuesto'
import Licencia from './components/Licencia'
import Ventas from './pages/Ventas'
import Productos from './pages/Productos'
import CajaUsuarios from './pages/CajaUsuarios'
import Historial from './pages/Historial'
import Estadisticas from './pages/Estadisticas'

const vistas = [
  'Ventas',
  'Productos',
  'Caja y usuarios',
  'Ventas y devoluciones',
  'Estadísticas'
]
const descripciones = [
  'Todo listo para la próxima venta.',
  'Tu catálogo, precios y existencias.',
  'El movimiento de tu jornada.',
  'Cada operación, en detalle.',
  'Una mirada a los números de tu comercio.'
]
const iconos = ['☰', '▤', '▣', '↺', '▥']

export default function App() {
  const revision = useSyncExternalStore(suscribirSesion, obtenerRevision)
  return <Puesto key={revision} sesion={obtenerSesion()} />
}

function Puesto({ sesion }) {
  const carrito = useCarrito()
  const [vista, setVista] = useState(0)
  const [expandido, setExpandido] = useState(true)
  const [version, setVersion] = useState(0)
  const [revisionCaja, setRevisionCaja] = useState(0)
  const [accionesPendientes, setAccionesPendientes] = useState(0)
  const [licencia, setLicencia] = useState(null)
  const [errorLicencia, setErrorLicencia] = useState('')
  const [ventaHistorica, setVentaHistorica] = useState(null)
  const terminal = obtenerTerminal()
  const cajaConsulta = useConsulta(
    (signal) =>
      solicitar('/caja', {
        filtros: { terminal_id: terminal, estado: 'abierta', limite: 200 },
        signal
      }).then((cajas) => cajas[0] || null),
    [version, revisionCaja],
    true
  )

  useEffect(() => {
    function contar(evento) {
      setAccionesPendientes((valor) => Math.max(0, valor + evento.detail))
    }
    window.addEventListener('accion-pendiente', contar)
    return () => window.removeEventListener('accion-pendiente', contar)
  }, [])

  useEffect(() => {
    const control = new AbortController()
    async function consultarLicencia() {
      try {
        const datos = await solicitar('/licencia/estado', {
          signal: control.signal
        })
        if (!control.signal.aborted) {
          setLicencia(datos)
          setErrorLicencia('')
        }
      } catch (error) {
        if (!control.signal.aborted && error.name !== 'AbortError')
          setErrorLicencia(error.message)
      }
    }
    function cabeceras(evento) {
      setLicencia((anterior) => ({ ...anterior, ...evento.detail }))
      consultarLicencia()
    }
    consultarLicencia()
    const intervalo = setInterval(consultarLicencia, 30000)
    window.addEventListener('licencia-actualizada', cabeceras)
    return () => {
      control.abort()
      clearInterval(intervalo)
      window.removeEventListener('licencia-actualizada', cabeceras)
    }
  }, [])

  useEffect(() => {
    function refrescar() {
      setRevisionCaja((valor) => valor + 1)
    }
    window.addEventListener('focus', refrescar)
    const intervalo = setInterval(refrescar, 15000)
    return () => {
      window.removeEventListener('focus', refrescar)
      clearInterval(intervalo)
    }
  }, [])

  function actualizar() {
    setVersion((valor) => valor + 1)
  }
  function verVenta(id) {
    setVentaHistorica(id)
    setVista(3)
  }
  const contexto = {
    sesion,
    terminal,
    caja: cajaConsulta.datos,
    cajaConsulta,
    version,
    actualizar,
    verVenta,
    carrito,
    admin: sesion?.usuario.tipo === 'admin',
    comercial: licencia?.estado === 'vigente' || licencia?.estado === 'gracia'
  }
  const paginas = [
    <Ventas />,
    <Productos />,
    <CajaUsuarios />,
    <Historial ventaInicial={ventaHistorica} />,
    <Estadisticas />
  ]

  return (
    <ContextoPuesto.Provider value={contexto}>
      <div className={`aplicacion ${expandido ? '' : 'menu-compacto'}`}>
        <aside className="lateral">
          <button
            type="button"
            className="marca"
            aria-label={expandido ? 'Contraer menú' : 'Expandir menú'}
            aria-expanded={expandido}
            onClick={() => setExpandido(!expandido)}
            title={expandido ? 'Contraer menú' : 'Expandir menú'}
          >
            <span className="isotipo">
              TMM<span className="isotipo-guion">_</span>
            </span>
            {expandido && (
              <span className="marca-texto">
                mostrador<small>GESTIÓN DEL COMERCIO</small>
              </span>
            )}
          </button>
          <nav aria-label="Secciones">
            {vistas.map((nombre, indice) => (
              <button
                key={nombre}
                disabled={accionesPendientes > 0}
                className={vista === indice ? 'activo' : ''}
                aria-current={vista === indice ? 'page' : undefined}
                title={nombre}
                onClick={() => {
                  setVista(indice)
                  if (indice === 3) setVentaHistorica(null)
                }}
              >
                <span aria-hidden="true">{iconos[indice]}</span>
                {expandido && nombre}
              </button>
            ))}
          </nav>
          <div className="usuario-lateral">
            <span className="avatar">
              {sesion?.usuario.nombre?.slice(0, 1) || 'A'}
            </span>
            {expandido && (
              <div>
                <strong>{sesion?.usuario.nombre || 'Anónimo'}</strong>
                <small>{sesion?.usuario.tipo || 'Terminal de ventas'}</small>
              </div>
            )}
          </div>
        </aside>

        <main id="contenido">

          {paginas[vista]}

          <Licencia
            licencia={licencia}
            error={errorLicencia}
            admin={contexto.admin}
            actualizar={setLicencia}
          />          
        </main>
      </div>
    </ContextoPuesto.Provider>
  )
}

/* 
        <main id="contenido">
          <header className="encabezado">
            <div>
              <h1>{vistas[vista]}</h1>
              <p>{descripciones[vista]}</p>
            </div>
            <div className="contexto-terminal">
              <strong>
                {cajaConsulta.cargando
                  ? 'Consultando caja…'
                  : cajaConsulta.error
                    ? 'Caja no disponible'
                    : contexto.caja
                      ? `Caja abierta`
                      : 'Sin caja abierta'}
              </strong>
            </div>
          </header>
          */