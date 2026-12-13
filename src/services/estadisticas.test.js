import { afterEach, expect, it, vi } from 'vitest'
import { cargarEstadisticas, resumirLineas } from './estadisticas'
import { guardarSesion } from './sesion'
import { rangoMes } from './formato'

afterEach(() => vi.unstubAllGlobals())

it('incluye devoluciones del mes con el peso histórico de una venta de otro mes', async () => {
  guardarSesion(null)
  const original = {
    id: 301,
    id_caja: 7,
    fecha_hora: '2026-10-31T12:00:00Z',
    detalle: [
      {
        id: 702,
        id_producto: 14,
        cantidad: 3,
        gramos_por_unidad: 250,
        precio_unitario: 1003,
        subtotal: 752
      }
    ]
  }
  const devolucion = {
    id: 9,
    id_venta: 301,
    id_caja: 7,
    monto: 251,
    medio_pago: 'efectivo',
    fecha_hora: '2026-11-01T12:00:00Z',
    detalle: [
      {
        id: 10,
        id_detalle_venta: 702,
        id_producto: 14,
        cantidad: 1,
        subtotal: 251
      }
    ]
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (direccion) => {
      const ruta = new URL(direccion, 'http://localhost').pathname.replace(
        '/api',
        ''
      )
      const datos = {
        '/caja': [],
        '/venta': [],
        '/devolucion': [devolucion],
        '/devolucion/9': devolucion,
        '/venta/301': original,
        '/producto/14': {
          id: 14,
          nombre: 'Nombre actual distinto',
          precio: 5000,
          tipo: 'kg'
        }
      }
      if (!(ruta in datos)) throw new Error(`Ruta inesperada ${ruta}`)
      return new Response(JSON.stringify(datos[ruta]), {
        headers: { 'Content-Type': 'application/json' }
      })
    })
  )
  const datos = await cargarEstadisticas(rangoMes('2026-11'))
  expect(datos.totalVentas).toBe(0)
  expect(datos.totalDevoluciones).toBe(251)
  expect(datos.productosDevueltos).toEqual([
    { id_producto: 14, unidades: 0, porciones: 1, gramos: 250, monto: 251 }
  ])
  expect(
    resumirLineas(
      datos.devoluciones.filter((item) => item.id_caja === 7),
      datos.originales
    )
  ).toEqual(datos.productosDevueltos)
  expect(fetch.mock.calls.some(([url]) => url.includes('/venta/301?'))).toBe(
    false
  )
})
