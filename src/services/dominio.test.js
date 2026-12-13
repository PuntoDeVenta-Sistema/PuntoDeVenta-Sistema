import { describe, expect, it } from 'vitest'
import { agruparLineas, detalleSolicitud, subtotalEstimado } from './carrito'
import { datosCierre } from './cajas'
import { estadoConteo, rangoMes } from './formato'
import { resumirLineas } from './estadisticas'
import { cantidadesDevueltas } from './historial'

describe('Porciones y cantidades históricas', () => {
  const producto = { id: 14, tipo: 'kg', precio: 1003 }
  it('agrupa porciones iguales sin mezclar pesos y no envía importes estimados', () => {
    const lineas = agruparLineas([
      { producto, cantidad: 1, gramos_por_unidad: 250 },
      { producto, cantidad: 2, gramos_por_unidad: 250 },
      { producto, cantidad: 1, gramos_por_unidad: 300 }
    ])
    expect(detalleSolicitud(lineas)).toEqual([
      { id_producto: 14, cantidad: 3, gramos_por_unidad: 250 },
      { id_producto: 14, cantidad: 1, gramos_por_unidad: 300 }
    ])
    expect(subtotalEstimado(lineas[0])).toBe(752)
  })
  it('separa gramos de porciones y usa subtotales históricos', () => {
    const originales = new Map([[702, { gramos_por_unidad: 250 }]])
    const devoluciones = [
      {
        detalle: [
          { id_detalle_venta: 702, id_producto: 14, cantidad: 1, subtotal: 251 }
        ]
      },
      {
        detalle: [
          { id_detalle_venta: 702, id_producto: 14, cantidad: 2, subtotal: 501 }
        ]
      }
    ]
    expect(resumirLineas(devoluciones, originales)).toEqual([
      { id_producto: 14, unidades: 0, porciones: 3, gramos: 750, monto: 752 }
    ])
    expect(cantidadesDevueltas(devoluciones).get(702)).toBe(3)
  })
})

describe('Cierres y períodos', () => {
  const caja = {
    id: 8,
    fecha_hora_f: '2026-11-23T20:00:00Z',
    carteras: [{ nombre: 'efectivo', saldo_actual: 0 }]
  }
  it('distingue cero, omisión y caja abierta', () => {
    expect(datosCierre(caja, 0)).toEqual({
      id_caja_cierre: 8,
      monto_final_efectivo: 0
    })
    expect(datosCierre(caja, null).monto_final_efectivo).toBeNull()
    expect(estadoConteo({ ...caja, monto_final_efectivo: 0 })).toBe(
      'Coincidente'
    )
    expect(estadoConteo({ ...caja, monto_final_efectivo: null })).toBe(
      'Monto final no cargado'
    )
    expect(estadoConteo({ ...caja, fecha_hora_f: null })).toBe('Caja abierta')
  })
  it('convierte un mes local a límites UTC inclusivos, incluido febrero bisiesto', () => {
    const rango = rangoMes('2028-02')
    const desde = new Date(rango.desde)
    const hasta = new Date(rango.hasta)
    expect(desde.getDate()).toBe(1)
    expect(hasta.getDate()).toBe(29)
    expect(hasta.getMonth()).toBe(desde.getMonth())
    expect(hasta.getMilliseconds()).toBe(999)
    expect(() => rangoMes('2026-13')).toThrow()
    expect(() => rangoMes('')).toThrow()
  })
})
