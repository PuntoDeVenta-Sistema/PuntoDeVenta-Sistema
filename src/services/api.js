import { obtenerRevision, obtenerSesion, obtenerTerminal } from './sesion'

/*
 * API MOCK LOCAL
 * - Reemplaza las llamadas HTTP por operaciones en memoria.
 * - Conserva los contratos de rutas, cuerpos y respuestas del backend.
 * - Los datos se reinician al recargar la aplicación.
 * - Usuario inicial de demostración: ana / 1234
 */

export class ErrorApi extends Error {
  constructor(mensaje, estado = 0, codigo = '', incierto = false) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
    this.codigo = codigo
    this.incierto = incierto
  }
}

const ahora = () => new Date().toISOString()
const clonar = (valor) => structuredClone(valor)
const numero = (valor) => Number.isSafeInteger(Number(valor))
const positivo = (valor) => numero(valor) && Number(valor) > 0
const enteroNoNegativo = (valor) => numero(valor) && Number(valor) >= 0
const terminalActual = () => obtenerTerminal() || 'terminal-demo'
const normalizar = (valor) => String(valor ?? '').trim().toLowerCase()
const respuesta = (valor) => clonar(valor)

let ids = {
  usuario: 2, producto: 2, sesion: 2, caja: 2, cartera: 4,
  venta: 2, detalleVenta: 2, devolucion: 2, detalleDevolucion: 2,
  movimiento: 2, movimientoStock: 2
}

const db = {
  usuarios: [
    { id: 1, nombre: 'Ana Martínez', nombre_usuario: 'ana', tipo: 'admin', estado: 1, password: '1234' }
  ],
  productos: [
    { id: 1, nombre: 'Yerba Mate 1 kg', codigo_barras: '000123', tipo: 'unidad', precio: 3000, stock: 10, stock_minimo: 2, estado: 1 },
    { id: 2, nombre: 'Azúcar 1 kg', codigo_barras: '000124', tipo: 'unidad', precio: 1500, stock: 20, stock_minimo: 5, estado: 1 },
    { id: 3, nombre: 'Leche Entera 1 L', codigo_barras: '000125', tipo: 'unidad', precio: 1800, stock: 15, stock_minimo: 5, estado: 1 },
    { id: 4, nombre: 'Arroz 1 kg', codigo_barras: '000126', tipo: 'unidad', precio: 2000, stock: 12, stock_minimo: 3, estado: 1 },
    { id: 5, nombre: 'Gaseosa 2.25 L', codigo_barras: '000127', tipo: 'unidad', precio: 3500, stock: 8, stock_minimo: 2, estado: 1 },
    { id: 6, nombre: 'Pan rallado 500 g', codigo_barras: '000128', tipo: 'unidad', precio: 1200, stock: 25, stock_minimo: 5, estado: 1 },
    { id: 7, nombre: 'Queso cremoso', codigo_barras: '000129', tipo: 'kg', precio: 8500, stock: 5000, stock_minimo: 1000, estado: 1 },
    { id: 8, nombre: 'Combo desayuno', codigo_barras: '000130', tipo: 'combo', precio: 5000, stock: 5, stock_minimo: 1, estado: 1 },
  ],

  recetas: [
    { id_combo: 8, id_componente: 1, cantidad: 1, estado: 1 },
    { id_combo: 8, id_componente: 2, cantidad: 1, estado: 1 },
  ],

  sesiones: [
    { id: 1, id_us: 1, terminal_id: 'TERMINAL-001', fecha_hora_i: '2026-12-20T08:00:00.000Z', fecha_hora_f: null },
    { id: 2, id_us: null, terminal_id: 'TERMINAL-002', fecha_hora_i: '2026-12-20T09:00:00.000Z', fecha_hora_f: null },
  ],

  cajas: [
    { id: 1, id_sesion: 1, id_apertura: 1, fecha_hora_i: '2026-12-20T08:00:00.000Z', id_cierre: null, fecha_hora_f: null, monto_final_efectivo: null },
    { id: 2, id_sesion: 2, id_apertura: null, fecha_hora_i: '2026-12-20T09:00:00.000Z', id_cierre: null, fecha_hora_f: null, monto_final_efectivo: null },
  ],

  carteras: [
    { id: 1, id_caja: 1, nombre: 'efectivo', saldo_inicial: 20000, saldo_actual: 29000, estado: 0 },
    { id: 2, id_caja: 1, nombre: 'transferencia', saldo_inicial: 0, saldo_actual: 5000, estado: 0 },
    { id: 3, id_caja: 1, nombre: 'tarjeta', saldo_inicial: 0, saldo_actual: 3500, estado: 0 },
  ],

  ventas: [
    { id: 1, id_caja: 1, medio_pago: 'efectivo', monto: 12000, fecha_hora: '2026-12-20T09:00:00.000Z' },
    { id: 2, id_caja: 1, medio_pago: 'transferencia', monto: 5000, fecha_hora: '2026-12-20T09:30:00.000Z' },
    { id: 3, id_caja: 1, medio_pago: 'tarjeta', monto: 3500, fecha_hora: '2026-12-20T10:00:00.000Z' },
    { id: 4, id_caja: 1, medio_pago: 'efectivo', monto: 5000, fecha_hora: '2026-12-20T10:30:00.000Z' },
    { id: 5, id_caja: 2, medio_pago: 'efectivo', monto: 3000, fecha_hora: '2026-12-20T11:00:00.000Z' },
  ],

  detallesVenta: [
    { id: 1, id_venta: 1, id_producto: 1, cantidad: 2, gramos_por_unidad: null, precio_unitario: 3000, subtotal: 6000 },
    { id: 2, id_venta: 1, id_producto: 2, cantidad: 2, gramos_por_unidad: null, precio_unitario: 1500, subtotal: 3000 },
    { id: 3, id_venta: 1, id_producto: 1, cantidad: 1, gramos_por_unidad: null, precio_unitario: 3000, subtotal: 3000 },

    { id: 4, id_venta: 2, id_producto: 3, cantidad: 1, gramos_por_unidad: null, precio_unitario: 1800, subtotal: 1800 },
    { id: 5, id_venta: 2, id_producto: 4, cantidad: 1, gramos_por_unidad: null, precio_unitario: 2000, subtotal: 2000 },
    { id: 6, id_venta: 2, id_producto: 2, cantidad: 1, gramos_por_unidad: null, precio_unitario: 1200, subtotal: 1200 },

    { id: 7, id_venta: 3, id_producto: 5, cantidad: 1, gramos_por_unidad: null, precio_unitario: 3500, subtotal: 3500 },

    { id: 8, id_venta: 4, id_producto: 7, cantidad: 1, gramos_por_unidad: 500, precio_unitario: 8500, subtotal: 4250 },
    { id: 9, id_venta: 4, id_producto: 6, cantidad: 1, gramos_por_unidad: null, precio_unitario: 750, subtotal: 750 },

    { id: 10, id_venta: 5, id_producto: 1, cantidad: 1, gramos_por_unidad: null, precio_unitario: 3000, subtotal: 3000 },
  ],

  devoluciones: [
    { id: 1, id_venta: 1, id_caja: 1, medio_pago: 'efectivo', monto: 3000, fecha_hora: '2026-12-20T11:00:00.000Z', motivo: 'El cliente devolvió una unidad de yerba.' },
  ],

  detallesDevolucion: [
    { id: 1, id_devolucion: 1, id_detalle_venta: 1, id_producto: 1, cantidad: 1, subtotal: 3000, retorna_stock: 1 },
  ],

  movimientos: [
    { id: 1, id_caja: 1, medio_pago: 'efectivo', monto: 10000, fecha_hora: '2026-12-20T08:30:00.000Z', motivo: 'Ingreso de efectivo a caja.' },
    { id: 2, id_caja: 1, medio_pago: 'efectivo', monto: -5000, fecha_hora: '2026-12-20T10:15:00.000Z', motivo: 'Retiro de efectivo para gastos.' },
    { id: 3, id_caja: 1, medio_pago: 'transferencia', monto: 5000, fecha_hora: '2026-12-20T10:45:00.000Z', motivo: 'Ingreso manual por transferencia.' },
  ],

  movimientosStock: [
    { id: 1, id_producto: 1, cantidad: -3, tipo: 'venta', motivo: 'Venta #1', fecha_hora: '2026-12-20T09:00:00.000Z', id_venta: 1, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 2, id_producto: 2, cantidad: -2, tipo: 'venta', motivo: 'Venta #1', fecha_hora: '2026-12-20T09:00:00.000Z', id_venta: 1, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 3, id_producto: 3, cantidad: -1, tipo: 'venta', motivo: 'Venta #2', fecha_hora: '2026-12-20T09:30:00.000Z', id_venta: 2, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 4, id_producto: 4, cantidad: -1, tipo: 'venta', motivo: 'Venta #2', fecha_hora: '2026-12-20T09:30:00.000Z', id_venta: 2, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 5, id_producto: 2, cantidad: -1, tipo: 'venta', motivo: 'Venta #2', fecha_hora: '2026-12-20T09:30:00.000Z', id_venta: 2, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 6, id_producto: 5, cantidad: -1, tipo: 'venta', motivo: 'Venta #3', fecha_hora: '2026-12-20T10:00:00.000Z', id_venta: 3, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 7, id_producto: 7, cantidad: -500, tipo: 'venta', motivo: 'Venta #4 (500 gramos)', fecha_hora: '2026-12-20T10:30:00.000Z', id_venta: 4, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 8, id_producto: 6, cantidad: -1, tipo: 'venta', motivo: 'Venta #4', fecha_hora: '2026-12-20T10:30:00.000Z', id_venta: 4, id_devolucion: null, terminal_id: 'TERMINAL-001' },
    { id: 9, id_producto: 1, cantidad: -1, tipo: 'venta', motivo: 'Venta #5', fecha_hora: '2026-12-20T11:00:00.000Z', id_venta: 5, id_devolucion: null, terminal_id: 'TERMINAL-002' },
    { id: 10, id_producto: 1, cantidad: 1, tipo: 'devolucion', motivo: 'Devolución de venta #1', fecha_hora: '2026-12-20T11:00:00.000Z', id_venta: null, id_devolucion: 1, terminal_id: 'TERMINAL-001' },
    { id: 11, id_producto: 3, cantidad: 5, tipo: 'ajuste', motivo: 'Reposición de mercadería.', fecha_hora: '2026-12-20T12:00:00.000Z', id_venta: null, id_devolucion: null, terminal_id: 'TERMINAL-001' },
  ],
  tokens: new Map()
}

const error = (mensaje, estado = 400, codigo = 'DATOS_INVALIDOS') => {
  throw new ErrorApi(mensaje, estado, codigo)
}
const requerido = (obj, campos) => {
  for (const campo of campos) {
    if (obj?.[campo] === undefined) error(`Falta el campo obligatorio: ${campo}.`)
  }
}
const buscar = (lista, id, nombre = 'Recurso') => {
  const item = lista.find((x) => x.id === Number(id))
  if (!item) error(`${nombre} inexistente.`, 404, 'NO_ENCONTRADO')
  return item
}
const usuarioActual = () => {
  const token = obtenerSesion()?.token
  return token ? db.tokens.get(token) || null : null
}
const esAdmin = () => usuarioActual()?.tipo === 'admin'
const exigirAdmin = () => {
  if (!esAdmin()) error('Se requiere permiso de administrador.', 403, 'PERMISO_INSUFICIENTE')
}
const sesionDeTerminal = () => db.sesiones.find((s) => s.terminal_id === terminalActual() && !s.fecha_hora_f)
const cajaAbierta = () => {
  const sesion = sesionDeTerminal()
  return sesion ? db.cajas.find((c) => c.id_sesion === sesion.id && !c.fecha_hora_f) || null : null
}
const cajaConRelaciones = (caja) => ({
  ...caja,
  sesion: db.sesiones.find((s) => s.id === caja.id_sesion) || null,
  carteras: db.carteras.filter((c) => c.id_caja === caja.id)
})
const usuarioPublico = (u) => {
  const { password, ...publico } = u
  return publico
}
const crearSesionYCaja = (usuarioId, montoInicial = 0) => {
  const terminal_id = terminalActual()
  const previa = cajaAbierta()
  if (previa) cerrarCajaInterna(previa, null)
  const sesion = {
    id: ids.sesion++, id_us: usuarioId, id_caja: ids.caja,
    terminal_id, fecha_hora_i: ahora(), fecha_hora_f: null
  }
  db.sesiones.push(sesion)
  const caja = {
    id: ids.caja++, id_sesion: sesion.id, id_apertura: usuarioId,
    id_cierre: null, terminal_id, fecha_hora_i: ahora(),
    fecha_hora_f: null, monto_final_efectivo: null
  }
  sesion.id_caja = caja.id
  db.cajas.push(caja)
  for (const nombre of ['efectivo', 'transferencia', 'tarjeta']) {
    db.carteras.push({
      id: ids.cartera++, id_caja: caja.id, nombre,
      saldo_inicial: nombre === 'efectivo' ? montoInicial : 0,
      saldo_actual: nombre === 'efectivo' ? montoInicial : 0, estado: 1
    })
  }
  return caja
}
const cerrarCajaInterna = (caja, montoFinal, usuarioId = usuarioActual()?.id ?? null) => {
  caja.fecha_hora_f = ahora()
  caja.id_cierre = usuarioId
  caja.monto_final_efectivo = montoFinal
  const sesion = db.sesiones.find((s) => s.id === caja.id_sesion)
  if (sesion) sesion.fecha_hora_f = caja.fecha_hora_f
}
const asegurarCaja = (idCaja) => {
  if (idCaja !== undefined && idCaja !== null) {
    const caja = buscar(db.cajas, idCaja, 'Caja')
    if (caja.id !== cajaAbierta()?.id) error('La caja no está abierta en este frontend.', 403, 'CAJA_AJENA')
    return caja
  }
  return cajaAbierta() || crearSesionYCaja(usuarioActual()?.id ?? null, 0)
}
const carteraDe = (idCaja, medio) => {
  const c = db.carteras.find((x) => x.id_caja === idCaja && x.nombre === medio)
  if (!c) error('Medio de pago inválido.', 400, 'MEDIO_PAGO_INVALIDO')
  return c
}
const moverSaldo = (idCaja, medio, monto) => {
  carteraDe(idCaja, medio).saldo_actual += monto
}
const registrarStock = (idProducto, cantidad, tipo = 'ajuste', motivo = 'Ajuste', idVenta = null, idDevolucion = null) => {
  const p = buscar(db.productos, idProducto, 'Producto')
  if (p.tipo === 'combo') return
  p.stock += cantidad
  db.movimientosStock.push({
    id: ids.movimientoStock++, id_producto: p.id, cantidad, tipo, motivo,
    fecha_hora: ahora(), id_venta: idVenta, id_devolucion: idDevolucion,
    terminal_id: terminalActual()
  })
}
const filtrar = (lista, filtros = {}) => {
  const desde = filtros.desde ? String(filtros.desde) : null
  const hasta = filtros.hasta ? String(filtros.hasta) : null
  return lista.filter((item) => Object.entries(filtros).every(([k, v]) => {
    if (v === '' || v === null || v === undefined || k === 'limite' || k === 'offset') return true
    if (k === 'nombre') return normalizar(item.nombre).includes(normalizar(v))
    if (k === 'codigo_barras') return String(item.codigo_barras ?? '') === String(v)
    if (k === 'desde' || k === 'hasta') {
      const fecha = item.fecha_hora_i || item.fecha_hora
      if (!fecha) return true
      return k === 'desde' ? fecha >= desde : fecha <= hasta
    }
    if (k === 'estado' && (item.fecha_hora_f !== undefined || item.fecha_hora_i !== undefined)) {
      if (v === 'abierta') return !item.fecha_hora_f
      if (v === 'cerrada') return Boolean(item.fecha_hora_f)
    }
    if (k === 'terminal_id' && !esAdmin()) return item.terminal_id === terminalActual() && String(v) === terminalActual()
    return String(item[k] ?? '') === String(v)
  }))
}
const paginar = (lista, filtros = {}) => {
  const offset = Math.max(0, Number(filtros.offset) || 0)
  const limite = Math.min(200, Math.max(1, Number(filtros.limite) || 50))
  return lista.slice(offset, offset + limite)
}
const lista = (datos, filtros) => respuesta(paginar(filtrar(datos, filtros), filtros))
const validarConteoCierre = (body, caja) => {
  requerido(body, ['id_caja_cierre', 'monto_final_efectivo'])
  const esperado = caja?.id ?? null
  if (body.id_caja_cierre !== esperado) error('La caja abierta cambió. Actualizá la pantalla e intentá nuevamente.', 409, 'CAJA_CAMBIADA')
  if (esperado === null && body.monto_final_efectivo !== null) error('El conteo debe ser null si no hay caja abierta.')
  if (body.monto_final_efectivo !== null && !enteroNoNegativo(body.monto_final_efectivo)) error('El conteo debe ser un entero no negativo.')
}
const detalleVentaDe = (venta) => db.detallesVenta.filter((d) => d.id_venta === venta.id)
const ventaConDetalle = (venta) => ({ ...venta, detalle: respuesta(detalleVentaDe(venta)), caja: cajaConRelaciones(buscar(db.cajas, venta.id_caja, 'Caja')) })
const devolucionConDetalle = (dev) => ({
  ...dev, detalle: respuesta(db.detallesDevolucion.filter((d) => d.id_devolucion === dev.id)),
  caja: cajaConRelaciones(buscar(db.cajas, dev.id_caja, 'Caja'))
})
const importeLinea = (producto, cantidad, gramos) => producto.tipo === 'kg'
  ? Math.floor((producto.precio * cantidad * gramos / 1000) + 0.5)
  : producto.precio * cantidad
const stockDisponibleCombo = (comboId, cantidad) => {
  const componentes = db.recetas.filter((r) => r.id_combo === comboId && r.estado === 1)
  for (const r of componentes) {
    const p = buscar(db.productos, r.id_componente, 'Componente')
    if (p.tipo === 'combo') error('No se permiten combos anidados.')
    if (p.stock < r.cantidad * cantidad) error(`Stock insuficiente de ${p.nombre}.`, 409, 'STOCK_INSUFICIENTE')
  }
}
const descontarCombo = (comboId, cantidad, ventaId) => {
  for (const r of db.recetas.filter((x) => x.id_combo === comboId && x.estado === 1)) {
    registrarStock(r.id_componente, -(r.cantidad * cantidad), 'venta', 'Venta de combo', ventaId)
  }
}
const rutas = (ruta) => decodeURIComponent(ruta).split('?')[0].replace(/\/+$/, '') || '/'
const segmentos = (ruta) => rutas(ruta).split('/').filter(Boolean)

async function ejecutar(ruta, opciones) {
  const metodo = String(opciones.metodo || 'GET').toUpperCase()
  const body = opciones.datos || {}
  const filtros = opciones.filtros || {}
  const partes = segmentos(ruta)
  if (partes[0] === 'api') partes.shift()
  const recurso = partes[0]
  const id = partes[1] === undefined ? null : Number(partes[1])

  // Sesión y autenticación
  if (recurso === 'sesion' && partes[1] === 'login' && metodo === 'POST') {
    requerido(body, ['nombre_usuario', 'password', 'id_caja_cierre', 'monto_final_efectivo'])
    const u = db.usuarios.find((x) => x.nombre_usuario === normalizar(body.nombre_usuario) && x.password === body.password)
    if (!u || u.estado !== 1) error('Usuario o contraseña incorrectos.', 401, 'LOGIN_INVALIDO')
    const abierta = cajaAbierta()
    validarConteoCierre(body, abierta)
    if (abierta) cerrarCajaInterna(abierta, body.monto_final_efectivo, u.id)
    const caja = crearSesionYCaja(u.id, 0)
    const token = `mock-token-${u.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`
    db.tokens.set(token, u)
    return { status: 201, data: { token, usuario: usuarioPublico(u), sesion: db.sesiones.at(-1), caja: cajaConRelaciones(caja) } }
  }
  if (recurso === 'sesion' && partes[1] === 'logout' && metodo === 'POST') {
    requerido(body, ['id_caja_cierre', 'monto_final_efectivo'])
    const abierta = cajaAbierta()
    validarConteoCierre(body, abierta)
    if (abierta) cerrarCajaInterna(abierta, body.monto_final_efectivo)
    const token = obtenerSesion()?.token
    if (token) db.tokens.delete(token)
    return { status: 200, data: { cerrada: true } }
  }
  if (recurso === 'sesion' && metodo === 'GET') {
    let datos = db.sesiones
    if (!esAdmin()) datos = datos.filter((s) => s.terminal_id === terminalActual())
    return { status: 200, data: lista(datos.map((s) => ({ ...s, caja: db.cajas.find((c) => c.id === s.id_caja) })), filtros) }
  }

  // Productos
  if (recurso === 'producto') {
    if (partes[1] === 'exportar' && metodo === 'GET') {
      const estado = filtros.estado ?? 1
      const filas = filtrar(db.productos, { estado }).map((p) =>
        [p.nombre, p.codigo_barras ?? '', p.tipo, p.precio, p.stock ?? '', p.stock_minimo ?? ''])
      const csv = ['nombre,codigo_barras,tipo,precio,stock,stock_minimo', ...filas.map((f) => f.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(','))].join('\r\n')
      return { status: 200, data: { blob: new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), nombre: 'productos.csv' } }
    }
    if (partes[1] === 'importar' && metodo === 'POST') {
      exigirAdmin()
      const texto = String(body.__csv ?? '')
      const lineas = texto.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
      const encabezados = lineas.shift()?.split(',').map((x) => x.trim()) || []
      const requeridos = ['nombre', 'codigo_barras', 'tipo', 'precio', 'stock', 'stock_minimo']
      if (!requeridos.every((x) => encabezados.includes(x))) error('Encabezados CSV inválidos.')
      const creados = []
      for (const linea of lineas) {
        const valores = linea.split(',')
        const fila = Object.fromEntries(encabezados.map((h, i) => [h, valores[i]?.replace(/^"|"$/g, '') ?? '']))
        if (!fila.nombre || !positivo(fila.precio) || !['unidad', 'kg', 'combo'].includes(fila.tipo)) error('Fila CSV inválida.')
        if (fila.codigo_barras && db.productos.some((p) => p.estado === 1 && p.codigo_barras === fila.codigo_barras)) error('Código de barras duplicado.', 409, 'DUPLICADO')
        const p = { id: ids.producto++, nombre: fila.nombre, codigo_barras: fila.codigo_barras || null, tipo: fila.tipo, precio: Number(fila.precio), stock: fila.tipo === 'combo' ? null : Number(fila.stock || 0), stock_minimo: fila.tipo === 'combo' ? null : Number(fila.stock_minimo || 0), estado: 1 }
        db.productos.push(p); creados.push(p.id)
      }
      return { status: 201, data: { creados: creados.length, ids: creados } }
    }
    if (partes.length === 1 && metodo === 'GET') {
      const estado = filtros.estado ?? 1
      return { status: 200, data: lista(db.productos, { ...filtros, estado }) }
    }
    if (partes.length === 1 && metodo === 'POST') {
      exigirAdmin(); requerido(body, ['nombre', 'tipo', 'precio'])
      if (!['unidad', 'kg', 'combo'].includes(body.tipo) || !enteroNoNegativo(body.precio)) error('Datos de producto inválidos.')
      if (body.codigo_barras && db.productos.some((p) => p.estado === 1 && p.codigo_barras === String(body.codigo_barras))) error('Código de barras duplicado.', 409, 'DUPLICADO')
      const p = { id: ids.producto++, nombre: String(body.nombre), codigo_barras: body.codigo_barras || null, tipo: body.tipo, precio: Number(body.precio), stock: body.tipo === 'combo' ? null : Number(body.stock ?? 0), stock_minimo: body.tipo === 'combo' ? null : Number(body.stock_minimo ?? 0), estado: body.estado ?? 1 }
      db.productos.push(p)
      if (p.tipo !== 'combo' && p.stock !== 0) registrarStock(p.id, p.stock, 'ajuste', 'Stock inicial')
      return { status: 201, data: p }
    }
    if (partes.length === 2 && metodo === 'GET') return { status: 200, data: buscar(db.productos, id, 'Producto') }
    if (partes.length === 2 && metodo === 'PUT') {
      exigirAdmin(); const p = buscar(db.productos, id, 'Producto')
      requerido(body, ['nombre', 'tipo', 'precio'])
      if (!['unidad', 'kg', 'combo'].includes(body.tipo) || !enteroNoNegativo(body.precio)) error('Datos de producto inválidos.')
      if (body.codigo_barras && db.productos.some((x) => x.id !== p.id && x.estado === 1 && x.codigo_barras === String(body.codigo_barras))) error('Código de barras duplicado.', 409, 'DUPLICADO')
      if (body.tipo !== p.tipo && (db.detallesVenta.some((d) => d.id_producto === p.id) || db.recetas.some((r) => r.id_combo === p.id || r.id_componente === p.id))) error('No se puede cambiar el tipo de un producto con historial o recetas.', 409, 'TIPO_EN_USO')
      Object.assign(p, { nombre: String(body.nombre), codigo_barras: body.codigo_barras || null, tipo: body.tipo, precio: Number(body.precio), stock_minimo: body.tipo === 'combo' ? null : Number(body.stock_minimo ?? 0), estado: body.estado ?? p.estado })
      return { status: 200, data: p }
    }
    if (partes.length === 2 && metodo === 'DELETE') {
      exigirAdmin(); buscar(db.productos, id, 'Producto').estado = 0
      return { status: 200, data: { mensaje: 'Producto desactivado correctamente.' } }
    }
  }

  // Recetas de combos
  if (recurso === 'productoxcombo') {
    if (partes.length === 1 && metodo === 'GET') return { status: 200, data: lista(db.recetas, { estado: filtros.estado ?? 1, ...filtros }) }
    if (partes.length === 2 && metodo === 'GET') {
      const combo = buscar(db.productos, id, 'Combo')
      return { status: 200, data: respuesta(db.recetas.filter((r) => r.id_combo === combo.id).map((r) => ({ ...r, producto: db.productos.find((p) => p.id === r.id_componente) }))) }
    }
    if (partes.length === 1 && metodo === 'POST') {
      exigirAdmin(); requerido(body, ['id_combo', 'id_componente', 'cantidad'])
      const combo = buscar(db.productos, body.id_combo, 'Combo')
      const componente = buscar(db.productos, body.id_componente, 'Componente')
      if (combo.tipo !== 'combo' || componente.tipo === 'combo' || !positivo(body.cantidad)) error('Composición de combo inválida.')
      if (db.recetas.some((r) => r.id_combo === combo.id && r.id_componente === componente.id)) error('El componente ya existe.', 409, 'DUPLICADO')
      const r = { id_combo: combo.id, id_componente: componente.id, cantidad: Number(body.cantidad), estado: 1 }
      db.recetas.push(r); return { status: 201, data: r }
    }
    if (partes.length === 3 && metodo === 'PUT') {
      exigirAdmin()
      const r = db.recetas.find((x) => x.id_combo === Number(partes[1]) && x.id_componente === Number(partes[2]))
      if (!r) error('Receta inexistente.', 404, 'NO_ENCONTRADO')
      if (db.ventas.some((v) => v.detalle?.some((d) => d.id_producto === r.id_combo))) error('La receta ya fue vendida.', 409, 'RECETA_VENDIDA')
      requerido(body, ['cantidad', 'estado'])
      if (!positivo(body.cantidad)) error('Cantidad inválida.')
      Object.assign(r, { cantidad: Number(body.cantidad), estado: body.estado })
      return { status: 200, data: r }
    }
    if (partes.length === 3 && metodo === 'DELETE') {
      exigirAdmin()
      const r = db.recetas.find((x) => x.id_combo === Number(partes[1]) && x.id_componente === Number(partes[2]))
      if (!r) error('Receta inexistente.', 404, 'NO_ENCONTRADO')
      r.estado = 0; return { status: 200, data: { mensaje: 'Componente desactivado correctamente.' } }
    }
  }

  // Usuarios
    if (recurso === 'usuario') {

      // Compatibilidad con el selector de login del frontend.
      // Devuelve usuarios activos sin exponer sus contraseñas.
      if (partes[1] === 'acceso' && partes.length === 2 && metodo === 'GET') {
        return {
          status: 200,
          data: lista(
            db.usuarios
              .filter((u) => u.estado === 1)
              .map(usuarioPublico),
            filtros
          )
        }
      }

    if (partes.length === 1 && metodo === 'GET') { exigirAdmin(); return { status: 200, data: lista(db.usuarios.filter((u) => u.estado === Number(filtros.estado ?? 1)).map(usuarioPublico), filtros) } }
    if (partes.length === 1 && metodo === 'POST') {
      exigirAdmin(); requerido(body, ['nombre', 'nombre_usuario', 'tipo', 'password'])
      if (!['admin', 'empleado'].includes(body.tipo)) error('Tipo de usuario inválido.')
      const nombre_usuario = normalizar(body.nombre_usuario)
      if (db.usuarios.some((u) => u.nombre_usuario === nombre_usuario)) error('El usuario ya existe.', 409, 'DUPLICADO')
      const u = { id: ids.usuario++, nombre: body.nombre, nombre_usuario, tipo: body.tipo, password: body.password, estado: body.estado ?? 1 }
      db.usuarios.push(u); return { status: 201, data: usuarioPublico(u) }
    }
    if (partes.length === 2 && metodo === 'GET') { exigirAdmin(); return { status: 200, data: usuarioPublico(buscar(db.usuarios, id, 'Usuario')) } }
    if (partes.length === 2 && metodo === 'PUT') {
      exigirAdmin(); const u = buscar(db.usuarios, id, 'Usuario')
      requerido(body, ['nombre', 'nombre_usuario', 'tipo'])
      const nombre_usuario = normalizar(body.nombre_usuario)
      if (db.usuarios.some((x) => x.id !== id && x.nombre_usuario === nombre_usuario)) error('El usuario ya existe.', 409, 'DUPLICADO')
      Object.assign(u, { nombre: body.nombre, nombre_usuario, tipo: body.tipo, estado: body.estado ?? u.estado })
      return { status: 200, data: usuarioPublico(u) }
    }
    if (partes.length === 2 && metodo === 'DELETE') { exigirAdmin(); buscar(db.usuarios, id, 'Usuario').estado = 0; return { status: 200, data: { mensaje: 'Usuario desactivado correctamente.' } } }
    if (partes[2] === 'password' && metodo === 'PUT') {
      const u = buscar(db.usuarios, id, 'Usuario')
      requerido(body, ['password_actual', 'password_nueva'])
      if (usuarioActual()?.id !== u.id || u.password !== body.password_actual) error('Contraseña actual incorrecta.', 401, 'PASSWORD_INVALIDA')
      u.password = body.password_nueva; return { status: 200, data: { mensaje: 'Contraseña actualizada correctamente.' } }
    }
    if (partes[2] === 'password-admin' && metodo === 'PUT') {
      exigirAdmin(); const u = buscar(db.usuarios, id, 'Usuario')
      requerido(body, ['password_nueva']); u.password = body.password_nueva
      return { status: 200, data: { mensaje: 'Contraseña actualizada correctamente.' } }
    }
  }

  // Caja y carteras
  if (recurso === 'caja') {
    if (partes.length === 1 && metodo === 'GET') {
      let datos = db.cajas
      if (!esAdmin()) datos = datos.filter((c) => c.terminal_id === terminalActual())
      return { status: 200, data: lista(datos.map(cajaConRelaciones), filtros) }
    }
    if (partes.length === 1 && metodo === 'POST') {
      requerido(body, ['monto_inicial_efectivo', 'id_caja_cierre', 'monto_final_efectivo'])
      if (!enteroNoNegativo(body.monto_inicial_efectivo)) error('Monto inicial inválido.')
      const abierta = cajaAbierta(); validarConteoCierre(body, abierta)
      if (abierta) cerrarCajaInterna(abierta, body.monto_final_efectivo)
      const caja = crearSesionYCaja(usuarioActual()?.id ?? null, Number(body.monto_inicial_efectivo))
      return { status: 201, data: cajaConRelaciones(caja) }
    }
    if (partes.length === 2 && metodo === 'GET') return { status: 200, data: cajaConRelaciones(buscar(db.cajas, id, 'Caja')) }
    if (partes[2] === 'cerrar' && metodo === 'POST') {
      const caja = buscar(db.cajas, id, 'Caja')
      requerido(body, ['id_caja_cierre', 'monto_final_efectivo'])
      if (caja.id !== cajaAbierta()?.id) error('La caja no está abierta.', 409, 'CAJA_CAMBIADA')
      validarConteoCierre(body, caja); cerrarCajaInterna(caja, body.monto_final_efectivo)
      return { status: 200, data: { cerrada: true } }
    }
  }
  if (recurso === 'cartera' && metodo === 'GET') {
    requerido(filtros, ['id_caja'])
    return { status: 200, data: respuesta(db.carteras.filter((c) => c.id_caja === Number(filtros.id_caja))) }
  }

  // Ventas
  if (recurso === 'venta') {
    if(db.ventas.length >= 20) return
    if (partes.length === 1 && metodo === 'GET') {
      let datos = db.ventas
      if (!esAdmin()) datos = datos.filter((v) => db.cajas.find((c) => c.id === v.id_caja)?.terminal_id === terminalActual())
      return { status: 200, data: lista(datos, filtros) }
    }
    if (partes.length === 2 && metodo === 'GET') {
      const v = buscar(db.ventas, id, 'Venta')
      if (!esAdmin() && db.cajas.find((c) => c.id === v.id_caja)?.terminal_id !== terminalActual()) error('Venta no disponible.', 404, 'NO_ENCONTRADO')
      return { status: 200, data: ventaConDetalle(v) }
    }
    if (partes.length === 1 && metodo === 'POST') {
      requerido(body, ['medio_pago', 'detalle'])
      if (!['efectivo', 'transferencia', 'tarjeta'].includes(body.medio_pago) || !Array.isArray(body.detalle) || !body.detalle.length) error('Datos de venta inválidos.')
      const caja = asegurarCaja(body.id_caja)
      const lineas = body.detalle.map((d) => {
        requerido(d, ['id_producto', 'cantidad', 'gramos_por_unidad'])
        const p = buscar(db.productos, d.id_producto, 'Producto')
        if (p.estado !== 1 || !positivo(d.cantidad)) error('Producto o cantidad inválidos.')
        if (p.tipo === 'kg' ? !positivo(d.gramos_por_unidad) : d.gramos_por_unidad !== null) error('Peso inválido para el tipo de producto.')
        if (p.tipo === 'combo') stockDisponibleCombo(p.id, Number(d.cantidad))
        else if (p.stock < (p.tipo === 'kg' ? Number(d.cantidad) * Number(d.gramos_por_unidad) : Number(d.cantidad))) error(`Stock insuficiente de ${p.nombre}.`, 409, 'STOCK_INSUFICIENTE')
        return { producto: p, cantidad: Number(d.cantidad), gramos: d.gramos_por_unidad, subtotal: importeLinea(p, Number(d.cantidad), d.gramos_por_unidad) }
      })
      const venta = { id: ids.venta++, id_caja: caja.id, medio_pago: body.medio_pago, monto: lineas.reduce((s, x) => s + x.subtotal, 0), fecha_hora: ahora() }
      db.ventas.push(venta)
      for (const l of lineas) {
        const d = { id: ids.detalleVenta++, id_venta: venta.id, id_producto: l.producto.id, cantidad: l.cantidad, gramos_por_unidad: l.producto.tipo === 'kg' ? l.gramos : null, precio_unitario: l.producto.precio, subtotal: l.subtotal }
        db.detallesVenta.push(d)
        if (l.producto.tipo === 'combo') descontarCombo(l.producto.id, l.cantidad, venta.id)
        else registrarStock(l.producto.id, -(l.producto.tipo === 'kg' ? l.cantidad * l.gramos : l.cantidad), 'venta', 'Venta', venta.id)
      }
      moverSaldo(caja.id, venta.medio_pago, venta.monto)
      return { status: 201, data: ventaConDetalle(venta) }
    }
  }

  // Devoluciones
  if (recurso === 'devolucion') {
    if (partes.length === 1 && metodo === 'GET') return { status: 200, data: lista(db.devoluciones, filtros) }
    if (partes.length === 2 && metodo === 'GET') return { status: 200, data: devolucionConDetalle(buscar(db.devoluciones, id, 'Devolución')) }
    if (partes.length === 1 && metodo === 'POST') {
      requerido(body, ['id_venta', 'medio_pago', 'motivo', 'detalle'])
      const venta = buscar(db.ventas, body.id_venta, 'Venta')
      if (!body.motivo || !Array.isArray(body.detalle) || !body.detalle.length) error('Datos de devolución inválidos.')
      const caja = asegurarCaja(body.id_caja)
      const lineas = body.detalle.map((d) => {
        requerido(d, ['id_detalle_venta', 'cantidad', 'retorna_stock'])
        if (typeof d.retorna_stock !== 'boolean' || !positivo(d.cantidad)) error('Detalle de devolución inválido.')
        const original = buscar(db.detallesVenta, d.id_detalle_venta, 'Detalle de venta')
        if (original.id_venta !== venta.id) error('El detalle no pertenece a la venta.')
        const yaDevuelto = db.detallesDevolucion.filter((x) => x.id_detalle_venta === original.id).reduce((s, x) => s + x.cantidad, 0)
        if (yaDevuelto + Number(d.cantidad) > original.cantidad) error('La cantidad supera lo vendido o pendiente.', 409, 'DEVOLUCION_EXCEDIDA')
        const p = buscar(db.productos, original.id_producto, 'Producto')
        const importeTotal = Math.floor(original.subtotal * (yaDevuelto + Number(d.cantidad)) / original.cantidad + 0.5)
        const importeAnterior = Math.floor(original.subtotal * yaDevuelto / original.cantidad + 0.5)
        return { original, producto: p, cantidad: Number(d.cantidad), retorna: d.retorna_stock, subtotal: importeTotal - importeAnterior }
      })
      const dev = { id: ids.devolucion++, id_venta: venta.id, id_caja: caja.id, medio_pago: body.medio_pago, monto: lineas.reduce((s, x) => s + x.subtotal, 0), motivo: body.motivo, fecha_hora: ahora() }
      db.devoluciones.push(dev)
      for (const l of lineas) {
        const d = { id: ids.detalleDevolucion++, id_devolucion: dev.id, id_detalle_venta: l.original.id, id_producto: l.producto.id, cantidad: l.cantidad, subtotal: l.subtotal, retorna_stock: l.retorna ? 1 : 0 }
        db.detallesDevolucion.push(d)
        if (l.retorna) {
          const original = l.original
          const cantidadStock = l.producto.tipo === 'kg' ? l.cantidad * original.gramos_por_unidad : l.cantidad
          if (l.producto.tipo === 'combo') {
            for (const r of db.recetas.filter((x) => x.id_combo === l.producto.id)) registrarStock(r.id_componente, r.cantidad * l.cantidad, 'devolucion', 'Devolución de combo', null, dev.id)
          } else registrarStock(l.producto.id, cantidadStock, 'devolucion', 'Devolución', null, dev.id)
        }
      }
      moverSaldo(caja.id, dev.medio_pago, -dev.monto)
      return { status: 201, data: devolucionConDetalle(dev) }
    }
  }

  // Movimientos de dinero
  if (recurso === 'movimiento') {
    if (partes.length === 1 && metodo === 'GET') return { status: 200, data: lista(db.movimientos, filtros) }
    if (partes.length === 1 && metodo === 'POST') {
      requerido(body, ['medio_pago', 'monto', 'motivo'])
      if (!['efectivo', 'transferencia', 'tarjeta'].includes(body.medio_pago) || !numero(body.monto) || Number(body.monto) === 0 || !body.motivo) error('Movimiento inválido.')
      const caja = asegurarCaja(body.id_caja)
      const m = { id: ids.movimiento++, id_caja: caja.id, medio_pago: body.medio_pago, monto: Number(body.monto), motivo: body.motivo, fecha_hora: ahora() }
      db.movimientos.push(m); moverSaldo(caja.id, m.medio_pago, m.monto)
      return { status: 201, data: m }
    }
  }

  // Movimientos de stock
  if (recurso === 'movimiento-stock') {
    if (partes.length === 1 && metodo === 'GET') {
      let datos = db.movimientosStock
      if (!esAdmin()) datos = datos.filter((m) => m.terminal_id === terminalActual())
      return { status: 200, data: lista(datos, filtros) }
    }
    if (partes.length === 1 && metodo === 'POST') {
      requerido(body, ['id_producto', 'cantidad', 'motivo'])
      const p = buscar(db.productos, body.id_producto, 'Producto')
      if (p.tipo === 'combo' || !numero(body.cantidad) || Number(body.cantidad) === 0 || !body.motivo) error('Ajuste de stock inválido.')
      registrarStock(p.id, Number(body.cantidad), 'ajuste', body.motivo)
      return { status: 201, data: db.movimientosStock.at(-1) }
    }
  }

  // Detalles históricos
  if (recurso === 'detalle-venta' && metodo === 'GET') {
    let datos = db.detallesVenta
    if (filtros.id_venta) datos = datos.filter((d) => d.id_venta === Number(filtros.id_venta))
    return { status: 200, data: lista(datos.map((d) => ({ ...d, venta: db.ventas.find((v) => v.id === d.id_venta) })), filtros) }
  }
  if (recurso === 'detalle-devolucion' && metodo === 'GET') {
    let datos = db.detallesDevolucion
    if (filtros.id_devolucion) datos = datos.filter((d) => d.id_devolucion === Number(filtros.id_devolucion))
    return { status: 200, data: lista(datos.map((d) => ({ ...d, devolucion: db.devoluciones.find((v) => v.id === d.id_devolucion) })), filtros) }
  }

  // Licencias: deliberadamente simuladas, sin bloqueo comercial.
  if (recurso === 'licencia' && partes[1] === 'estado' && metodo === 'GET') {
    return { status: 200, data: { estado: 'vigente', motivo: null, issued_at_utc: null, valid_until_utc: null, gracia_desde_utc: null, grace_until_utc: null, ventas: 0, max_ventas: null, ahora_utc: ahora(), segundos_gracia_restantes: null, advertencia: null } }
  }
  if (recurso === 'licencia' && ['reintentar', 'importar'].includes(partes[1]) && metodo === 'POST') {
    return { status: 200, data: { estado: 'vigente', motivo: null, ahora_utc: ahora(), advertencia: null } }
  }

  error(`Ruta no implementada en el mock: ${metodo} ${ruta}`, 404, 'RUTA_NO_IMPLEMENTADA')
}

export async function solicitar(ruta, opciones = {}) {
  const revision = obtenerRevision()
  if (opciones.signal?.aborted) throw new DOMException('Consulta descartada', 'AbortError')
  try {
    // Simula latencia de red sin realizar solicitudes HTTP.
    await Promise.resolve()
    if (revision !== obtenerRevision() || opciones.signal?.aborted) {
      throw new DOMException('Consulta descartada', 'AbortError')
    }
    const { status, data } = await ejecutar(ruta, opciones)
    if (revision !== obtenerRevision() || opciones.signal?.aborted) {
      throw new DOMException('Consulta descartada', 'AbortError')
    }
    if (opciones.archivo) return data
    if (status < 200 || status >= 300) throw new ErrorApi('La operación no pudo completarse.', status)
    if (opciones.comercial && (status !== 201 || !Number.isSafeInteger(data?.id) || !Number.isSafeInteger(data?.monto))) {
      throw new ErrorApi('La respuesta del mock no permite confirmar la operación.', status, '', true)
    }
    return respuesta(data)
  } catch (e) {
    if (e instanceof ErrorApi || e?.name === 'AbortError') throw e
    throw new ErrorApi(e?.message || 'Error inesperado en el mock.', 0, '', Boolean(opciones.comercial))
  }
}

export async function listarTodo(ruta, filtros = {}, signal) {
  const resultado = []
  for (let offset = 0; ; offset += 200) {
    const pagina = await solicitar(ruta, { filtros: { ...filtros, limite: 200, offset }, signal })
    if (!Array.isArray(pagina)) throw new ErrorApi('El mock no devolvió una lista válida.')
    resultado.push(...pagina)
    if (pagina.length < 200) return resultado
  }
}

export function mensajeOperacion(error, tipo = 'venta') {
  if (error?.incierto) {
    return `No se pudo confirmar el resultado. Revisá las últimas ${tipo === 'venta' ? 'ventas antes de cobrar' : 'devoluciones antes de devolver'} de nuevo.`
  }
  return `${tipo === 'venta' ? 'La venta falló' : 'Devolución rechazada'}: ${error?.message || 'Error desconocido.'}`
}
