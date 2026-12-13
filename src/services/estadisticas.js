import { listarTodo, solicitar } from './api'

export function resumirLineas(operaciones, originales = new Map()) {
  const productos = new Map()
  for (const operacion of operaciones) {
    for (const linea of operacion.detalle) {
      const original = linea.id_detalle_venta
        ? originales.get(linea.id_detalle_venta)
        : linea
      const gramos = original?.gramos_por_unidad
      const acumulado = productos.get(linea.id_producto) || {
        id_producto: linea.id_producto,
        unidades: 0,
        porciones: 0,
        gramos: 0,
        monto: 0
      }
      if (gramos) {
        acumulado.porciones += linea.cantidad
        acumulado.gramos += linea.cantidad * gramos
      } else acumulado.unidades += linea.cantidad
      acumulado.monto += linea.subtotal
      productos.set(linea.id_producto, acumulado)
    }
  }
  return [...productos.values()]
}

export async function cargarEstadisticas(filtros, signal) {
  // Solo se publica el resultado cuando todas las páginas y detalles terminan.
  const cajas = await listarTodo('/caja', filtros, signal)
  const ventas = await listarTodo('/venta', filtros, signal)
  const devoluciones = await listarTodo('/devolucion', filtros, signal)
  const ventasCompletas = []
  const devolucionesCompletas = []
  const originales = new Map()
  const ventasPorId = new Map()
  const nombres = new Map()
  for (const venta of ventas) {
    const completa = await solicitar(`/venta/${venta.id}`, { signal })
    ventasCompletas.push(completa)
    ventasPorId.set(completa.id, completa)
  }
  for (const devolucion of devoluciones) {
    const completa = await solicitar(`/devolucion/${devolucion.id}`, { signal })
    devolucionesCompletas.push(completa)
    if (!ventasPorId.has(completa.id_venta))
      ventasPorId.set(
        completa.id_venta,
        await solicitar(`/venta/${completa.id_venta}`, { signal })
      )
  }
  for (const venta of ventasPorId.values()) {
    for (const linea of venta.detalle) {
      originales.set(linea.id, linea)
      if (!nombres.has(linea.id_producto))
        nombres.set(
          linea.id_producto,
          await solicitar(`/producto/${linea.id_producto}`, { signal })
        )
    }
  }
  return {
    cajas,
    nombres,
    originales,
    ventas: ventasCompletas,
    devoluciones: devolucionesCompletas,
    productosVendidos: resumirLineas(ventasCompletas),
    productosDevueltos: resumirLineas(devolucionesCompletas, originales),
    totalVentas: ventas.reduce((suma, venta) => suma + venta.monto, 0),
    totalDevoluciones: devoluciones.reduce(
      (suma, devolucion) => suma + devolucion.monto,
      0
    )
  }
}
