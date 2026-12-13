import { useState } from 'react'
import { usePuesto } from '../hooks/usePuesto'
import { solicitar } from '../services/api'
import { entero } from '../services/formato'
import { exportarCsv, crearListaPdf } from '../services/archivos'
import { useAccion } from '../hooks/useAccion'
import BuscadorProductos from '../components/BuscadorProductos'
import Receta from '../components/Receta'
import { Aviso, Campo, Stock } from '../components/Controles'

export default function Productos() {
  const puesto = usePuesto()
  const [producto, setProducto] = useState(null)
  const [revision, setRevision] = useState(0)
  const archivos = useAccion()

  function actualizado(datos) {
    setProducto(datos)
    setRevision((valor) => valor + 1)
    puesto.actualizar()
  }

  async function importar(evento) {
    const archivo = evento.target.files[0]
    evento.target.value = ''
    if (!archivo) return
    archivos.ejecutar(async () => {
      const resultado = await solicitar('/producto/importar', {
        metodo: 'POST',
        csv: true,
        datos: await archivo.text()
      })
      puesto.actualizar()
      return `Importación confirmada: ${resultado.creados} productos creados.`
    })
  }

  return (
    <div className="dos-columnas">
      <div>
        <BuscadorProductos
          catalogo
          version={puesto.version}
          seleccionado={producto?.id}
          seleccionar={(datos) => {
            setProducto(datos)
            setRevision((valor) => valor + 1)
          }}
        />
        <div className="panel herramientas">
          <h3>Archivos del catálogo</h3>
          <div className="acciones">
            <label className="boton-archivo">
              Importar CSV
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={
                  !puesto.admin || !puesto.comercial || archivos.ocupado
                }
                onChange={importar}
              />
            </label>
            <button
              disabled={archivos.ocupado}
              onClick={() => archivos.ejecutar(exportarCsv)}
            >
              Exportar CSV
            </button>
            <button
              disabled={archivos.ocupado}
              onClick={() => archivos.ejecutar(crearListaPdf)}
            >
              Crear lista de productos
            </button>
          </div>
          <p className="nota">
            La lista PDF incluye todos los productos activos, ordenados por
            nombre. Podés guardarla o imprimirla.
          </p>
          <Aviso>{archivos.error}</Aviso>
          <Aviso tipo="exito">{archivos.mensaje}</Aviso>
        </div>
      </div>
      <div>
        <div className="acciones arriba">
          <button
            className="primario"
            disabled={!puesto.admin || !puesto.comercial}
            onClick={() => actualizado(null)}
          >
            Nuevo producto
          </button>
        </div>
        <FichaProducto
          key={`${producto?.id || 'nuevo'}:${revision}`}
          producto={producto}
          actualizado={actualizado}
        />
        {producto?.tipo === 'combo' && (
          <Receta key={producto.id} producto={producto} />
        )}
      </div>
    </div>
  )
}

function FichaProducto({ producto, actualizado }) {
  const puesto = usePuesto()
  const accion = useAccion()
  const ajuste = useAccion()
  const [datos, setDatos] = useState(
    producto || {
      nombre: '',
      codigo_barras: '',
      tipo: 'unidad',
      precio: '',
      stock: '',
      stock_minimo: '',
      estado: 1
    }
  )
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const editable = puesto.admin && puesto.comercial
  function cambiar(campo, valor) {
    setDatos((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardar(evento) {
    evento.preventDefault()
    accion.ejecutar(async () => {
      const cuerpo = {
        nombre: datos.nombre.trim(),
        codigo_barras: datos.codigo_barras?.trim() || null,
        tipo: datos.tipo,
        precio: entero(datos.precio),
        estado: Number(datos.estado),
        stock_minimo: datos.tipo === 'combo' ? null : entero(datos.stock_minimo)
      }
      if (!producto)
        cuerpo.stock =
          datos.tipo === 'combo'
            ? null
            : entero(datos.stock, Number.MIN_SAFE_INTEGER)
      const guardado = await solicitar(
        producto ? `/producto/${producto.id}` : '/producto',
        { metodo: producto ? 'PUT' : 'POST', datos: cuerpo }
      )
      actualizado(guardado)
    })
  }

  return (
    <section className="panel">
      <div className="cabecera-panel">
        <h2>{producto ? 'Ficha del producto' : 'Alta de producto'}</h2>
        {producto && <span className="etiqueta">#{producto.id}</span>}
      </div>
      {!puesto.admin && (
        <p className="nota">
          La edición de catálogo requiere un administrador.
        </p>
      )}
      <form onSubmit={guardar}>
        <fieldset disabled={!editable || accion.ocupado}>
          <Campo
            label="Nombre"
            required
            value={datos.nombre}
            onChange={(evento) => cambiar('nombre', evento.target.value)}
          />
          <Campo
            label="Código de barras"
            type="text"
            value={datos.codigo_barras || ''}
            onChange={(evento) => cambiar('codigo_barras', evento.target.value)}
          />
          <div className="fila">
            <Campo label="Tipo">
              <select
                value={datos.tipo}
                onChange={(evento) => cambiar('tipo', evento.target.value)}
              >
                <option value="unidad">Unidad</option>
                <option value="kg">Por peso (kg)</option>
                <option value="combo">Combo</option>
              </select>
            </Campo>
            <Campo
              label={
                datos.tipo === 'kg'
                  ? 'Precio por kg ($)'
                  : 'Precio por unidad ($)'
              }
              type="number"
              min="0"
              step="1"
              required
              value={datos.precio}
              onChange={(evento) => cambiar('precio', evento.target.value)}
            />
          </div>
          {datos.tipo !== 'combo' && (
            <div className="fila">
              {!producto && (
                <Campo
                  label={`Stock inicial (${datos.tipo === 'kg' ? 'g' : 'unidades'})`}
                  type="number"
                  step="1"
                  required
                  value={datos.stock}
                  onChange={(evento) => cambiar('stock', evento.target.value)}
                />
              )}
              <Campo
                label={`Stock mínimo (${datos.tipo === 'kg' ? 'g' : 'unidades'})`}
                type="number"
                min="0"
                step="1"
                required
                value={datos.stock_minimo ?? ''}
                onChange={(evento) =>
                  cambiar('stock_minimo', evento.target.value)
                }
              />
            </div>
          )}
          <Campo label="Estado">
            <select
              value={datos.estado}
              onChange={(evento) => cambiar('estado', evento.target.value)}
            >
              <option value="1">Activo</option>
              <option value="0">Inactivo</option>
            </select>
          </Campo>
          <button className="primario">
            {accion.ocupado ? 'Guardando…' : 'Guardar producto'}
          </button>
          {producto?.estado === 1 && (
            <button
              className="peligro"
              type="button"
              onClick={() =>
                accion.ejecutar(async () => {
                  await solicitar(`/producto/${producto.id}`, {
                    metodo: 'DELETE'
                  })
                  actualizado(await solicitar(`/producto/${producto.id}`))
                })
              }
            >
              Desactivar producto
            </button>
          )}
        </fieldset>
        <Aviso>{accion.error}</Aviso>
      </form>
      {producto && (
        <div className="separador">
          <h3>Existencias actuales</h3>
          <Stock producto={producto} />
        </div>
      )}
      {producto && producto.tipo !== 'combo' && (
        <form
          className="separador"
          onSubmit={(evento) => {
            evento.preventDefault()
            ajuste.ejecutar(async () => {
              const valor = entero(cantidad, Number.MIN_SAFE_INTEGER)
              if (!valor) throw new Error('El ajuste no puede ser cero.')
              await solicitar('/movimiento-stock', {
                metodo: 'POST',
                datos: {
                  id_producto: producto.id,
                  cantidad: valor,
                  motivo: motivo.trim()
                }
              })
              actualizado(await solicitar(`/producto/${producto.id}`))
            })
          }}
        >
          <h3>Ajustar stock</h3>
          <fieldset disabled={!puesto.comercial || ajuste.ocupado}>
            <Campo
              label={`Cantidad con signo (${producto.tipo === 'kg' ? 'gramos' : 'unidades'})`}
              type="number"
              step="1"
              required
              value={cantidad}
              onChange={(evento) => setCantidad(evento.target.value)}
            />
            <Campo
              label="Motivo del ajuste"
              required
              value={motivo}
              onChange={(evento) => setMotivo(evento.target.value)}
            />
            <button>Registrar ajuste</button>
          </fieldset>
          <Aviso>{ajuste.error}</Aviso>
        </form>
      )}
    </section>
  )
}
