import { solicitar } from './api'

// Ampliaciones previstas: ver CONTRATO_FRONTEND.md.
export function usuariosAcceso(signal) {
  return solicitar('/usuario/acceso', { signal })
}

export function fondoInicial(id, monto) {
  return solicitar(`/caja/${id}/fondo-inicial`, {
    metodo: 'PUT',
    datos: { monto_inicial_efectivo: monto }
  })
}

export function datosCierre(caja, monto) {
  return { id_caja_cierre: caja?.id ?? null, monto_final_efectivo: monto }
}
