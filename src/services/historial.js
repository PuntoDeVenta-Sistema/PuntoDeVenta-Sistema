import { listarTodo, solicitar } from './api'

export function recientes(ventas) {
  return [...ventas].sort(
    (a, b) => Date.parse(b.fecha_hora) - Date.parse(a.fecha_hora) || b.id - a.id
  )
}

export async function cargarVenta(id, signal) {
  const venta = await solicitar(`/venta/${id}`, { signal })
  const cabeceras = await listarTodo('/devolucion', { id_venta: id }, signal)
  const devoluciones = []
  for (const cabecera of cabeceras)
    devoluciones.push(await solicitar(`/devolucion/${cabecera.id}`, { signal }))
  const productos = new Map()
  for (const linea of venta.detalle) {
    if (!productos.has(linea.id_producto))
      productos.set(
        linea.id_producto,
        await solicitar(`/producto/${linea.id_producto}`, { signal })
      )
  }
  return { venta, devoluciones, productos }
}

export function cantidadesDevueltas(devoluciones) {
  const cantidades = new Map()
  for (const devolucion of devoluciones) {
    for (const linea of devolucion.detalle) {
      cantidades.set(
        linea.id_detalle_venta,
        (cantidades.get(linea.id_detalle_venta) || 0) + linea.cantidad
      )
    }
  }
  return cantidades
}
