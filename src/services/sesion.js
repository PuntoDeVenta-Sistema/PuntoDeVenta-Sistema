const claveSesion = 'mostrador.sesion'
const claveTerminal = 'mostrador.terminal'
const oyentes = new Set()
let revision = 0

function leerSesion() {
  try {
    const datos = JSON.parse(localStorage.getItem(claveSesion))
    return datos?.token && datos?.usuario ? datos : null
  } catch {
    return null
  }
}

let sesion = leerSesion()

export function obtenerTerminal() {
  let terminal = localStorage.getItem(claveTerminal)
  if (!terminal) {
    // getRandomValues también funciona en una LAN HTTP sin randomUUID.
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 15) | 64
    bytes[8] = (bytes[8] & 63) | 128
    const hex = Array.from(bytes, (valor) =>
      valor.toString(16).padStart(2, '0')
    ).join('')
    terminal = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    localStorage.setItem(claveTerminal, terminal)
  }
  return terminal
}

export function obtenerSesion() {
  return sesion
}
export function obtenerRevision() {
  return revision
}
export function suscribirSesion(oyente) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

export function guardarSesion(datos) {
  sesion = datos ? { token: datos.token, usuario: datos.usuario } : null
  if (sesion) localStorage.setItem(claveSesion, JSON.stringify(sesion))
  else localStorage.removeItem(claveSesion)
  revision += 1
  oyentes.forEach((oyente) => oyente())
}

window.addEventListener('storage', (evento) => {
  if (evento.key === claveSesion || evento.key === null) {
    sesion = leerSesion()
    revision += 1
    oyentes.forEach((oyente) => oyente())
  }
})
