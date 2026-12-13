export function agruparLineas(lineas) {
  const agrupadas = new Map()
  for (const linea of lineas) {
    const clave = `${linea.producto.id}:${linea.gramos_por_unidad ?? ''}`
    const anterior = agrupadas.get(clave)
    agrupadas.set(clave, {
      ...linea,
      clave,
      cantidad: linea.cantidad + (anterior?.cantidad || 0)
    })
  }
  return [...agrupadas.values()]
}

export function subtotalEstimado(linea) {
  return Math.round(
    (linea.producto.precio *
      linea.cantidad *
      (linea.gramos_por_unidad ?? 1000)) /
      1000
  )
}

export function detalleSolicitud(lineas) {
  return lineas.map((linea) => ({
    id_producto: linea.producto.id,
    cantidad: linea.cantidad,
    gramos_por_unidad:
      linea.producto.tipo === 'kg' ? linea.gramos_por_unidad : null
  }))
}
