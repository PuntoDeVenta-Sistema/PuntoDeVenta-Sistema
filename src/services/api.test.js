import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi, listarTodo, mensajeOperacion, solicitar } from './api'
import { guardarSesion, obtenerSesion, obtenerTerminal } from './sesion'

const respuesta = (datos, status = 200) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })

beforeEach(() => {
  guardarSesion(null)
  vi.stubGlobal('fetch', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

describe('Cliente HTTP', () => {
  it('preserva código con ceros y envía UUID y token sin convertirlos en identidad de usuario', async () => {
    const terminal = obtenerTerminal()
    guardarSesion({ token: 'prueba', usuario: { id: 1, tipo: 'admin' } })
    fetch.mockResolvedValue(respuesta([]))
    await solicitar('/producto', { filtros: { codigo_barras: '000123' } })
    expect(fetch.mock.calls[0][0]).toContain('codigo_barras=000123')
    expect(fetch.mock.calls[0][1].headers).toMatchObject({
      'X-Terminal-Id': terminal,
      Authorization: 'Bearer prueba'
    })
    expect(obtenerTerminal()).toBe(terminal)
  })
  it('recorre todas las páginas y nunca presenta un agregado parcial ante fallo', async () => {
    fetch
      .mockResolvedValueOnce(
        respuesta(Array.from({ length: 200 }, (_, id) => ({ id })))
      )
      .mockResolvedValueOnce(respuesta([{ id: 200 }]))
    expect(await listarTodo('/venta')).toHaveLength(201)
    expect(fetch.mock.calls[1][0]).toContain('offset=200')
    expect(fetch.mock.calls[1][0]).toContain('limite=200')
    fetch
      .mockResolvedValueOnce(respuesta(Array(200).fill({ id: 1 })))
      .mockRejectedValueOnce(new TypeError('Red'))
    await expect(listarTodo('/venta')).rejects.toThrow()
  })
  it('no reintenta una venta de resultado incierto', async () => {
    fetch.mockRejectedValue(new TypeError('Respuesta perdida'))
    const error = await solicitar('/venta', {
      metodo: 'POST',
      datos: {},
      comercial: true
    }).catch((error) => error)
    expect(error.incierto).toBe(true)
    expect(mensajeOperacion(error)).toBe(
      'No se pudo confirmar el resultado. Revisá las últimas ventas antes de cobrar de nuevo.'
    )
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('diferencia rechazo explícito de respuesta 201 incompleta', async () => {
    fetch.mockResolvedValueOnce(
      respuesta(
        { error: 'CAJA_CERRADA', mensaje: 'La caja está cerrada.' },
        409
      )
    )
    await expect(
      solicitar('/venta', { metodo: 'POST', comercial: true })
    ).rejects.toMatchObject({ incierto: false, estado: 409 })
    fetch.mockResolvedValueOnce(respuesta({}, 201))
    await expect(
      solicitar('/venta', { metodo: 'POST', comercial: true })
    ).rejects.toMatchObject({ incierto: true })
  })
  it('una contraseña incorrecta conserva la sesión actual', async () => {
    guardarSesion({ token: 'anterior', usuario: { id: 1 } })
    fetch.mockResolvedValue(
      respuesta(
        { error: 'LOGIN_INVALIDO', mensaje: 'Contraseña incorrecta.' },
        401
      )
    )
    await expect(
      solicitar('/sesion/login', { metodo: 'POST' })
    ).rejects.toBeInstanceOf(ErrorApi)
    expect(obtenerSesion().token).toBe('anterior')
  })
  it('descarta respuestas de una sesión anterior cuando cambia otra pestaña', async () => {
    let completar
    fetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          completar = resolve
        })
    )
    const pendiente = solicitar('/venta')
    const terminal = obtenerTerminal()
    localStorage.setItem(
      'mostrador.sesion',
      JSON.stringify({ token: 'otra', usuario: { id: 2 } })
    )
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'mostrador.sesion' })
    )
    completar(respuesta([{ id: 1 }]))
    await expect(pendiente).rejects.toMatchObject({ name: 'AbortError' })
    expect(obtenerSesion().usuario.id).toBe(2)
    expect(obtenerTerminal()).toBe(terminal)
  })
})
