import { useEffect, useRef, useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { useAccion } from '../hooks/useAccion'
import { solicitar, mensajeOperacion } from '../services/api'
import { detalleSolicitud, subtotalEstimado } from '../services/carrito'
import { dinero, entero } from '../services/formato'
import BuscadorProductos from '../components/BuscadorProductos'
import { Aviso, Campo, MedioPago, Modal } from '../components/Controles'

export default function Ventas() {
  const puesto = usePuesto()
  const carrito = puesto.carrito
  const accion = useAccion()
  const buscador = useRef(null)

  const [medio, setMedio] = useState('transferencia')
  const [seleccion, setSeleccion] = useState(null)
  const [confirmada, setConfirmada] = useState(null)


  const bloqueado = Boolean(
    accion.ocupado || confirmada 
  )

  function enfocarBuscador() {
    buscador.current?.focus()
  }

  function elegir(producto) {
    if (bloqueado) return

    if (producto.tipo === 'kg') {
      setSeleccion({
        producto,
        cantidad: 1,
        gramos_por_unidad: ''
      })
    } else {
      carrito.agregar(producto, 1, null)
      enfocarBuscador()
    }
  }

  function cerrarEditor() {
    setSeleccion(null)
  }

  function guardarLinea(cantidad, gramos) {
    if (!seleccion) return

    if (seleccion.clave) {
      carrito.corregir(
        seleccion.clave,
        cantidad,
        gramos
      )
    } else {
      carrito.agregar(
        seleccion.producto,
        cantidad,
        gramos
      )
    }

    cerrarEditor()
  }

  function cerrarConfirmacion() {
    setConfirmada(null)
  }

  async function cobrar() {
    if (
      !puesto.comercial ||
      !carrito.lineas.length ||
      bloqueado
    ) {
      return
    }

    await accion.ejecutar(async () => {
      try {
        const venta = await solicitar('/venta', {
          metodo: 'POST',
          comercial: true,
          datos: {
            medio_pago: medio,
            ...(puesto.caja
              ? { id_caja: puesto.caja.id }
              : {}),
            detalle: detalleSolicitud(carrito.lineas)
          }
        })

        setConfirmada(venta)
        carrito.vaciar()
        puesto.actualizar()
      } catch (error) {
        if (error.name === 'AbortError') throw error

        puesto.actualizar()
        throw new Error(mensajeOperacion(error))
      }
    })
  }

  // Recupera el foco después de cerrar un modal
  // o finalizar una operación.
  useEffect(() => {
    if (!bloqueado) {
      buscador.current?.focus()
    }
  }, [bloqueado])

  // Atajos globales de la pantalla de ventas.
  useEffect(() => {
    function teclado(evento) {
      if (evento.repeat || bloqueado) return

      if (evento.key === 'F2') {
        evento.preventDefault()
        enfocarBuscador()
        return
      }

      if (evento.ctrlKey && evento.code === 'Space') {
        evento.preventDefault()
        cobrar()
        return
      }

      if (
        evento.key === 'ArrowUp' ||
        evento.key === 'ArrowDown'
      ) {
        evento.preventDefault()
        evento.stopPropagation()

        const medios = [
          'efectivo',
          'transferencia',
          'tarjeta'
        ]

        const desplazamiento =
          evento.key === 'ArrowDown' ? 1 : -1

        setMedio(actual =>
          medios[
            (
              medios.indexOf(actual) +
              desplazamiento +
              medios.length
            ) % medios.length
          ]
        )
      }
    }

    window.addEventListener('keydown', teclado, true)

    return () =>
      window.removeEventListener('keydown', teclado, true)
  })

  return (
    <>
      <div
        className="dos-columnas ventas"
        inert={Boolean(seleccion || confirmada)}
      >
        <div>
          <BuscadorProductos
            seleccionar={elegir}
            referencia={buscador}
            version={puesto.version}
          />

          <div className="atajos">
            <span>
              <kbd>F2</kbd> Buscar producto
            </span>

            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> Medio de pago
            </span>

            <span>
              <kbd>Ctrl</kbd> + <kbd>Espacio</kbd> Cobrar
            </span>
          </div>
        </div>

        <section className="panel carrito">
          <div className="cabecera-panel">
            <h2>Venta actual</h2>

            <span className="etiqueta">
              {carrito.lineas.length} líneas
            </span>
          </div>

          {!carrito.lineas.length && (
            <div className="vacio carrito-vacio">
              <span aria-hidden="true">▦</span>

              <h3>Empezá una venta</h3>

              <p>Buscá un producto y agregalo al carrito.</p>
            </div>
          )}

          {carrito.lineas.map((linea) => (
            <div
              className="linea-carrito"
              key={linea.clave}
            >
              <strong>{linea.producto.nombre}</strong>

              <small>
                {linea.cantidad}{' '}
                {linea.gramos_por_unidad
                  ? `porciones de ${linea.gramos_por_unidad} g`
                  : 'unidades'}{' '}
                · {dinero(linea.producto.precio)}
                {linea.gramos_por_unidad ? '/kg' : '/u.'}
              </small>

              <div className="fila">
                <span>
                  {dinero(subtotalEstimado(linea))}{' '}
                </span>

                <button
                  disabled={bloqueado}
                  onClick={() => setSeleccion(linea)}
                  aria-label={`Corregir ${linea.producto.nombre}`}
                >
                  Editar
                </button>

                <button
                  disabled={bloqueado}
                  onClick={() => carrito.quitar(linea.clave)}
                  aria-label={`Quitar ${linea.producto.nombre}`}
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}

          <div className="cobro">
            <div className="total">
              <span>Total</span>
              <strong>{dinero(carrito.total)}</strong>
            </div>

            <MedioPago
              value={medio}
              onChange={setMedio}
              disabled={bloqueado}
            />

            <Aviso>{accion.error}</Aviso>
 
            {!puesto.comercial && (
              <Aviso tipo="advertencia">
                Se necesita una licencia vigente o en gracia
                para cobrar.
              </Aviso>
            )}

            <button
              className="primario cobrar"
              disabled={
                !puesto.comercial ||
                !carrito.lineas.length ||
                bloqueado
              }
              onClick={cobrar}
            >
              {accion.ocupado
                ? 'Confirmando venta…'
                : 'Cobrar venta'}
            </button>

            {accion.error && (
              <button onClick={() => puesto.verVenta(null)}>
                Revisar últimas ventas
              </button>
            )}
          </div>
        </section>
      </div>

      {seleccion && (
        <EditorLinea
          linea={seleccion}
          cerrar={cerrarEditor}
          guardar={guardarLinea}
        />
      )}

      {confirmada && (
        <ConfirmacionVenta
          confirmada={confirmada}
          cerrar={cerrarConfirmacion}
        />
      )}
    </>
  )
}

function EditorLinea({ linea, cerrar, guardar }) {
  const [cantidad, setCantidad] = useState(linea.cantidad)

  const [gramos, setGramos] = useState(
    linea.gramos_por_unidad ?? ''
  )

  const [error, setError] = useState('')

  const formulario = useRef(null)

  const porPeso = linea.producto.tipo === 'kg'

  // Enfocar el primer input al abrir el editor.
  useEffect(() => {
    formulario.current?.querySelector('input')?.focus()
  }, [])

  function manejarTeclado(evento) {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      evento.stopPropagation()
      cerrar()
    }
  }

  function confirmar(evento) {
    evento.preventDefault()
    setError('')

    try {
      const cantidadValidada = entero(cantidad, 1)

      const gramosValidados = porPeso
        ? entero(gramos, 1)
        : null

      guardar(cantidadValidada, gramosValidados)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  return (
    <Modal
      titulo={linea.producto.nombre}
      cerrar={cerrar}
    >
      <form
        ref={formulario}
        onSubmit={confirmar}
        onKeyDown={manejarTeclado}
      >
        <p>
          {dinero(linea.producto.precio)}{' '}
          {porPeso ? 'por kg' : 'por unidad'}
        </p>

        {porPeso && (
          <Campo
            label="Gramos por porción"
            type="number"
            min="1"
            step="1"
            required
            autoFocus
            value={gramos}
            onChange={(evento) => {
              setGramos(evento.target.value)
              setError('')
            }}
          />
        )}

        <Campo
          label={
            porPeso
              ? 'Cantidad de porciones iguales'
              : 'Cantidad de unidades'
          }
          type="number"
          min="1"
          step="1"
          required
          autoFocus={!porPeso}
          value={cantidad}
          onChange={(evento) => {
            setCantidad(evento.target.value)
            setError('')
          }}
        />

        <Aviso>{error}</Aviso>

        <div className="acciones">
          <button
            type="button"
            onClick={cerrar}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="primario"
          >
            Guardar línea
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ConfirmacionVenta({ confirmada, cerrar }) {
  const [montoRecibido, setMontoRecibido] = useState('')
  const [error, setError] = useState('')

  const formulario = useRef(null)

  const efectivo = confirmada.medio_pago === 'efectivo'

  const vuelto = montoRecibido !== ''
    ? Number(montoRecibido) - Number(confirmada.monto)
    : 0

  // Enfocar el primer input al abrir el modal.
  useEffect(() => {
    formulario.current?.querySelector('input')?.focus()
  }, [])

  function manejarTeclado(evento) {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      evento.stopPropagation()
      cerrar()
    }
  }

  function confirmar(evento) {
    evento.preventDefault()
    setError('')

    if (efectivo) {
      const recibido = Number(montoRecibido)

      if (
        montoRecibido === '' ||
        !Number.isFinite(recibido) ||
        recibido < Number(confirmada.monto)
      ) {
        setError('El monto recibido es insuficiente.')
        return
      }
    }

    cerrar()
  }

  return (
    <Modal
      titulo="Venta confirmada"
      cerrar={cerrar}
    >
      <form
        ref={formulario}
        onSubmit={confirmar}
        onKeyDown={manejarTeclado}
      >
        <div className="confirmacion">
          <span>✓</span>

          <p>
            Venta #{confirmada.id} · Caja #{confirmada.id_caja}
          </p>

          <strong>{dinero(confirmada.monto)}</strong>

          <p>{confirmada.medio_pago}</p>

          {efectivo && (
            <div className="pago-efectivo">
              <Campo
                label="Monto recibido"
                type="number"
                min="0"
                step="0.01"
                required
                autoFocus
                value={montoRecibido}
                onChange={(evento) => {
                  setMontoRecibido(evento.target.value)
                  setError('')
                }}
              />

              <div className="vuelto">
                <span>Vuelto</span>

                <strong>
                  {dinero(vuelto)}
                </strong>
              </div>

              {montoRecibido !== '' && vuelto < 0 && (
                <Aviso>
                  El monto recibido es insuficiente.
                </Aviso>
              )}
            </div>
          )}
        </div>

        <Aviso>{error}</Aviso>

        <div className="acciones">
          <button
            type="submit"
            className="primario"
            disabled={
              efectivo &&
              (
                montoRecibido === '' ||
                !Number.isFinite(Number(montoRecibido)) ||
                vuelto < 0
              )
            }
            autoFocus={!efectivo}
          >
            Continuar vendiendo
          </button>
        </div>
      </form>
    </Modal>
  )
}