export function dinero(valor) {
  if (valor === null || valor === undefined) return '—'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(valor)
}

export function fecha(valor) {
  return valor
    ? new Date(valor).toLocaleString('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    : '—'
}

export function entero(valor, minimo = 0) {
  const numero = Number(valor)
  if (
    String(valor).trim() === '' ||
    !Number.isSafeInteger(numero) ||
    numero < minimo
  ) {
    throw new Error(`Ingresá un número entero mayor o igual a ${minimo}.`)
  }
  return numero
}

export function mesActual() {
  const ahora = new Date()
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`
}

export function rangoMes(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes))
    throw new Error('Seleccioná un mes válido.')
  const [anio, numero] = mes.split('-').map(Number)
  return {
    desde: new Date(anio, numero - 1, 1).toISOString(),
    hasta: new Date(new Date(anio, numero, 1).getTime() - 1).toISOString()
  }
}

export function estadoConteo(caja) {
  if (!caja.fecha_hora_f) return 'Caja abierta'
  if (caja.monto_final_efectivo == null) return 'Monto final no cargado'
  const esperado = caja.carteras.find(
    (cartera) => cartera.nombre === 'efectivo'
  )?.saldo_actual
  if (esperado == null) return 'Saldo esperado no disponible'
  return caja.monto_final_efectivo === esperado
    ? 'Coincidente'
    : 'Con diferencia'
}
