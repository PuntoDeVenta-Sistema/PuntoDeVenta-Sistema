import { useState } from 'react'
import { agruparLineas, subtotalEstimado } from '../services/carrito'

export function useCarrito() {
  const [lineas, setLineas] = useState([])
  function agregar(producto, cantidad, gramos) {
    setLineas((actuales) =>
      agruparLineas([
        ...actuales,
        { producto, cantidad, gramos_por_unidad: gramos }
      ])
    )
  }
  function corregir(clave, cantidad, gramos) {
    setLineas((actuales) =>
      agruparLineas(
        actuales.map((linea) =>
          linea.clave === clave
            ? { ...linea, cantidad, gramos_por_unidad: gramos }
            : linea
        )
      )
    )
  }
  return {
    lineas,
    agregar,
    corregir,
    total: lineas.reduce((total, linea) => total + subtotalEstimado(linea), 0),
    quitar: (clave) =>
      setLineas((actuales) =>
        actuales.filter((linea) => linea.clave !== clave)
      ),
    vaciar: () => setLineas([])
  }
}
