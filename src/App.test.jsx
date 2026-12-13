import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { guardarSesion, obtenerSesion } from './services/sesion'

const producto = {
  id: 14,
  nombre: 'Queso de prueba',
  codigo_barras: '00014',
  tipo: 'kg',
  precio: 1003,
  stock: 1000,
  stock_minimo: 300,
  estado: 1
}
const usuario = {
  id: 1,
  nombre: 'Ana',
  nombre_usuario: 'ana',
  tipo: 'admin',
  estado: 1
}
const respuesta = (datos, status = 200) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
let caja
let ventas
let devoluciones
let interceptar
let estadoLicencia

beforeEach(() => {
  guardarSesion(null)
  caja = {
    id: 7,
    fecha_hora_i: '2026-11-23T12:00:00Z',
    fecha_hora_f: null,
    sesion: { id_us: null },
    carteras: ['efectivo', 'transferencia', 'tarjeta'].map((nombre, id) => ({
      id,
      nombre,
      saldo_actual: 0,
      saldo_inicial: 0
    }))
  }
  ventas = []
  devoluciones = []
  interceptar = null
  estadoLicencia = 'vigente'
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (direccion, opciones) => {
      const url = new URL(direccion, 'http://localhost')
      const ruta = url.pathname.replace('/api', '')
      const especial = interceptar?.(ruta, opciones, url)
      if (especial) return especial
      if (ruta === '/licencia/estado')
        return respuesta({
          estado: estadoLicencia,
          advertencia:
            estadoLicencia === 'gracia' ? 'Renová la licencia.' : null,
          segundos_gracia_restantes: 80000
        })
      if (ruta === '/caja') return respuesta(caja ? [caja] : [])
      if (ruta === '/producto')
        return respuesta(
          url.searchParams.get('estado') === '0' ? [] : [producto]
        )
      if (ruta === '/producto/14') return respuesta(producto)
      if (ruta === '/usuario/acceso')
        return respuesta([{ nombre_usuario: 'ana' }])
      if (ruta === '/usuario')
        return respuesta(
          url.searchParams.get('estado') === '0' ? [] : [usuario]
        )
      if (ruta === '/venta') return respuesta(ventas)
      if (/^\/venta\/\d+$/.test(ruta))
        return respuesta(
          ventas.find((venta) => venta.id === Number(ruta.split('/')[2]))
        )
      if (ruta === '/devolucion') return respuesta(devoluciones)
      if (/^\/devolucion\/\d+$/.test(ruta))
        return respuesta(
          devoluciones.find((item) => item.id === Number(ruta.split('/')[2]))
        )
      if (ruta === '/movimiento') return respuesta([])
      throw new Error(`Petición no cubierta: ${opciones.method} ${ruta}`)
    })
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  guardarSesion(null)
})

async function agregarPorciones(user) {
  const boton = await screen.findByRole('button', { name: /Queso de prueba/ })
  boton.focus()
  await user.keyboard('{Enter}')
  const dialogo = screen.getByRole('dialog')
  await user.type(within(dialogo).getByLabelText('Gramos por porción'), '250')
  const cantidad = within(dialogo).getByLabelText(
    'Cantidad de porciones iguales'
  )
  await user.clear(cantidad)
  await user.type(cantidad, '3')
  await user.keyboard('{Enter}')
}

it('vende porciones por teclado, bloquea repetición y muestra éxito solo al confirmar', async () => {
  const user = userEvent.setup()
  let completar
  let cuerpo
  interceptar = (ruta, opciones) => {
    if (ruta === '/venta' && opciones.method === 'POST') {
      cuerpo = JSON.parse(opciones.body)
      return new Promise((resolve) => {
        completar = resolve
      })
    }
  }
  render(<App />)
  await agregarPorciones(user)
  await user.keyboard('{F2}')
  expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  await user.keyboard('{Control>}[Space]{/Control}')
  fireEvent.keyDown(window, { code: 'Space', ctrlKey: true, repeat: true })
  await user.keyboard('{Control>}[Space]{/Control}')
  expect(screen.queryByText('Venta confirmada')).toBeNull()
  expect(
    fetch.mock.calls.filter(
      ([url, opciones]) => url.endsWith('/venta') && opciones.method === 'POST'
    )
  ).toHaveLength(1)
  expect(cuerpo).toEqual({
    id_caja: 7,
    medio_pago: 'transferencia',
    detalle: [{ id_producto: 14, cantidad: 3, gramos_por_unidad: 250 }]
  })
  await act(async () =>
    completar(
      respuesta(
        {
          id: 301,
          id_caja: 7,
          monto: 752,
          medio_pago: 'transferencia',
          detalle: []
        },
        201
      )
    )
  )
  expect(
    await screen.findByRole('dialog', { name: 'Venta confirmada' })
  ).toBeTruthy()
  await user.keyboard('{Enter}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('searchbox'))
})

it.each([
  [
    'rechazo',
    () =>
      respuesta(
        { error: 'CAJA_CERRADA', mensaje: 'La caja está cerrada.' },
        409
      ),
    /La venta falló/
  ],
  [
    'respuesta perdida',
    () => Promise.reject(new TypeError('Red')),
    /No se pudo confirmar el resultado/
  ]
])(
  'conserva el carrito ante %s y nunca reenvía el cobro',
  async (_, resultado, mensaje) => {
    const user = userEvent.setup()
    interceptar = (ruta, opciones) =>
      ruta === '/venta' && opciones.method === 'POST' ? resultado() : null
    render(<App />)
    await agregarPorciones(user)
    await user.click(screen.getByRole('button', { name: 'Cobrar venta' }))
    expect(await screen.findByText(mensaje)).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Corregir Queso de prueba' })
    ).toBeTruthy()
    expect(
      fetch.mock.calls.filter(
        ([url, opciones]) =>
          url.endsWith('/venta') && opciones.method === 'POST'
      )
    ).toHaveLength(1)
    await user.click(
      screen.getByRole('button', { name: 'Revisar últimas ventas' })
    )
    await user.click(
      screen.getByRole('button', { name: 'Ventas', exact: true })
    )
    expect(
      screen.getByRole('button', { name: 'Corregir Queso de prueba' })
    ).toBeTruthy()
  }
)

it('cancela cambio de cuenta sin cerrar caja y conserva sesión ante contraseña inválida', async () => {
  const user = userEvent.setup()
  guardarSesion({ token: 'anterior', usuario })
  interceptar = (ruta, opciones) =>
    ruta === '/sesion/login' && opciones.method === 'POST'
      ? respuesta(
          { error: 'LOGIN_INVALIDO', mensaje: 'Contraseña incorrecta.' },
          401
        )
      : null
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Caja y usuarios' }))
  await screen.findByRole('option', { name: 'ana', exact: true })
  await user.selectOptions(screen.getByLabelText('Usuario'), 'ana')
  await user.click(
    screen.getByRole('button', { name: 'Cambiar cuenta', exact: true })
  )
  await screen.findByRole('dialog')
  await user.click(
    screen.getByRole('button', { name: 'Cancelar', exact: true })
  )
  expect(
    fetch.mock.calls.filter(([url]) => url.endsWith('/sesion/login'))
  ).toHaveLength(0)
  await user.click(
    screen.getByRole('button', { name: 'Cambiar cuenta', exact: true })
  )
  await screen.findByRole('dialog')
  await user.type(screen.getByLabelText('Efectivo contado ($)'), '0')
  await user.click(screen.getByRole('button', { name: 'Continuar con monto' }))
  await waitFor(() =>
    expect(
      screen.getAllByText('Contraseña incorrecta.').length
    ).toBeGreaterThan(0)
  )
  const peticion = fetch.mock.calls.find(([url]) =>
    url.endsWith('/sesion/login')
  )
  expect(JSON.parse(peticion[1].body)).toMatchObject({
    id_caja_cierre: 7,
    monto_final_efectivo: 0
  })
  expect(obtenerSesion().token).toBe('anterior')
  expect(caja.id).toBe(7)
})

it('cerrar caja con omisión conserva el login', async () => {
  const user = userEvent.setup()
  guardarSesion({ token: 'anterior', usuario })
  interceptar = (ruta, opciones) => {
    if (ruta === '/caja/7/cerrar' && opciones.method === 'POST') {
      caja = null
      return respuesta({ cerrada: true })
    }
  }
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Caja y usuarios' }))
  await user.click(
    await screen.findByRole('button', { name: 'Cerrar caja', exact: true })
  )
  await screen.findByRole('dialog')
  await user.click(screen.getByRole('button', { name: 'Omitir' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(obtenerSesion().token).toBe('anterior')
  const peticion = fetch.mock.calls.find(([url]) =>
    url.endsWith('/caja/7/cerrar')
  )
  expect(JSON.parse(peticion[1].body)).toEqual({
    id_caja_cierre: 7,
    monto_final_efectivo: null
  })
})

it('devuelve una porción completa sin enviar gramos ni precios', async () => {
  const user = userEvent.setup()
  ventas = [
    {
      id: 301,
      id_caja: 7,
      monto: 752,
      medio_pago: 'transferencia',
      fecha_hora: '2026-11-23T12:00:00Z',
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
  ]
  interceptar = (ruta, opciones) => {
    if (ruta === '/devolucion' && opciones.method === 'POST') {
      const datos = JSON.parse(opciones.body)
      const resultado = {
        id: 9,
        ...datos,
        monto: 251,
        fecha_hora: '2026-11-23T13:00:00Z',
        detalle: [
          { id: 10, id_producto: 14, ...datos.detalle[0], subtotal: 251 }
        ]
      }
      devoluciones.push(resultado)
      return respuesta(resultado, 201)
    }
  }
  render(<App />)
  await user.click(
    screen.getByRole('button', { name: 'Ventas y devoluciones' })
  )
  await user.click(await screen.findByRole('button', { name: /Venta #301/ }))
  await user.click(
    await screen.findByRole('button', { name: 'Realizar devolución' })
  )
  await user.type(
    screen.getByLabelText('Motivo de la devolución'),
    'Error de pedido'
  )
  await user.click(screen.getByRole('checkbox', { name: 'Queso de prueba' }))
  await user.type(screen.getByLabelText('Porciones completas a devolver'), '1')
  await user.click(screen.getByLabelText('Reponer stock'))
  await user.click(screen.getByRole('button', { name: 'Confirmar devolución' }))
  expect(
    await screen.findByRole('dialog', { name: 'Devolución confirmada' })
  ).toBeTruthy()
  const peticion = fetch.mock.calls.find(
    ([url, opciones]) =>
      url.endsWith('/devolucion') && opciones.method === 'POST'
  )
  expect(JSON.parse(peticion[1].body).detalle).toEqual([
    { id_detalle_venta: 702, cantidad: 1, retorna_stock: true }
  ])
})

it('durante bloqueo conserva consultas y deshabilita cobros', async () => {
  estadoLicencia = 'bloqueada'
  const user = userEvent.setup()
  render(<App />)
  await agregarPorciones(user)
  expect(screen.getByRole('button', { name: 'Cobrar venta' }).disabled).toBe(
    true
  )
  await user.click(
    screen.getByRole('button', { name: 'Productos', exact: true })
  )
  expect(
    await screen.findByRole('button', { name: 'Exportar CSV' })
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Exportar CSV' }).disabled).toBe(
    false
  )
})

it('un fallo de renovación conserva el aviso y la gracia vigente', async () => {
  const user = userEvent.setup()
  estadoLicencia = 'gracia'
  guardarSesion({ token: 'admin', usuario })
  interceptar = (ruta) =>
    ruta === '/licencia/reintentar'
      ? respuesta(
          { error: 'PROVEEDOR_NO_DISPONIBLE', mensaje: 'No se pudo renovar.' },
          503
        )
      : null
  render(<App />)
  await screen.findByText('Licencia gracia')
  await user.click(screen.getByRole('button', { name: 'Renovar online' }))
  expect(await screen.findByText('No se pudo renovar.')).toBeTruthy()
  expect(screen.getByText('Licencia gracia')).toBeTruthy()
  expect(screen.getByText('Renová la licencia.')).toBeTruthy()
})

it('quita la devolución si la caja cerró desde otra pestaña', async () => {
  const user = userEvent.setup()
  ventas = [
    {
      id: 301,
      id_caja: 7,
      monto: 752,
      medio_pago: 'transferencia',
      fecha_hora: '2026-11-23T12:00:00Z',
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
  ]
  render(<App />)
  await user.click(
    screen.getByRole('button', { name: 'Ventas y devoluciones' })
  )
  await user.click(await screen.findByRole('button', { name: /Venta #301/ }))
  await user.click(
    await screen.findByRole('button', { name: 'Realizar devolución' })
  )
  expect(
    screen.getByRole('button', { name: 'Confirmar devolución' })
  ).toBeTruthy()
  caja = null
  act(() => window.dispatchEvent(new Event('focus')))
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Confirmar devolución' })
    ).toBeNull()
  )
  expect(
    screen.queryByRole('button', { name: 'Realizar devolución' })
  ).toBeNull()
})
