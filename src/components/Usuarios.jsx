import { usePuesto } from '../hooks/usePuesto'
import { listarTodo, solicitar } from '../services/api'
import { useConsulta } from '../hooks/useConsulta'
import { useAccion } from '../hooks/useAccion'
import { Aviso, Campo, EstadoConsulta } from './Controles'

export default function Usuarios() {
  const puesto = usePuesto()
  const propia = useAccion()
  const alta = useAccion()
  const administrativa = useAccion()
  const usuarios = useConsulta(
    async (signal) => {
      if (!puesto.admin) return []
      const activos = await listarTodo('/usuario', { estado: 1 }, signal)
      const inactivos = await listarTodo('/usuario', { estado: 0 }, signal)
      return [...activos, ...inactivos]
    },
    [puesto.admin, puesto.version]
  )

  if (!puesto.sesion) return null
  return (
    <section className="panel separador">
      <h2>Usuarios y contraseñas</h2>
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          const formulario = evento.currentTarget
          const datos = Object.fromEntries(new FormData(formulario))
          propia.ejecutar(async () => {
            await solicitar(`/usuario/${puesto.sesion.usuario.id}/password`, {
              metodo: 'PUT',
              datos
            })
            formulario.reset()
            return 'Tu contraseña fue actualizada.'
          })
        }}
      >
        <h3>Cambiar mi contraseña</h3>
        <fieldset disabled={propia.ocupado}>
          <Campo
            label="Contraseña actual"
            name="password_actual"
            type="password"
            autoComplete="current-password"
          />
          <Campo
            label="Contraseña nueva"
            name="password_nueva"
            type="password"
            autoComplete="new-password"
          />
          <button>Actualizar contraseña</button>
        </fieldset>
        <Aviso>{propia.error}</Aviso>
        <Aviso tipo="exito">{propia.mensaje}</Aviso>
      </form>
      {puesto.admin && (
        <>
          <form
            className="separador"
            onSubmit={(evento) => {
              evento.preventDefault()
              const formulario = evento.currentTarget
              const datos = Object.fromEntries(new FormData(formulario))
              alta.ejecutar(async () => {
                await solicitar('/usuario', {
                  metodo: 'POST',
                  datos: { ...datos, estado: 1 }
                })
                formulario.reset()
                puesto.actualizar()
                return 'Usuario creado.'
              })
            }}
          >
            <h3>Crear usuario</h3>
            <fieldset disabled={alta.ocupado}>
              <Campo label="Nombre" name="nombre" required />
              <Campo
                label="Nombre de usuario"
                name="nombre_usuario"
                autoComplete="off"
                required
              />
              <Campo label="Tipo">
                <select name="tipo">
                  <option value="empleado">Empleado</option>
                  <option value="admin">Administrador</option>
                </select>
              </Campo>
              <Campo
                label="Contraseña inicial"
                name="password"
                type="password"
                autoComplete="new-password"
              />
              <button>Crear usuario</button>
            </fieldset>
            <Aviso>{alta.error}</Aviso>
            <Aviso tipo="exito">{alta.mensaje}</Aviso>
          </form>
          <form
            className="separador"
            onSubmit={(evento) => {
              evento.preventDefault()
              const formulario = evento.currentTarget
              const datos = new FormData(formulario)
              administrativa.ejecutar(async () => {
                await solicitar(`/usuario/${datos.get('id')}/password-admin`, {
                  metodo: 'PUT',
                  datos: { password_nueva: datos.get('password_nueva') }
                })
                formulario.reset()
                return 'Contraseña de la cuenta actualizada.'
              })
            }}
          >
            <h3>Cambiar contraseña de otra cuenta</h3>
            <EstadoConsulta consulta={usuarios} />
            <fieldset disabled={administrativa.ocupado}>
              <Campo label="Cuenta">
                <select name="id" required defaultValue="">
                  <option value="">Seleccionar cuenta</option>
                  {usuarios.datos?.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nombre} · {usuario.nombre_usuario}
                      {!usuario.estado ? ' (inactivo)' : ''}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo
                label="Nueva contraseña de la cuenta"
                name="password_nueva"
                type="password"
                autoComplete="new-password"
              />
              <button>Cambiar contraseña de la cuenta</button>
            </fieldset>
            <Aviso>{administrativa.error}</Aviso>
            <Aviso tipo="exito">{administrativa.mensaje}</Aviso>
          </form>
        </>
      )}
    </section>
  )
}
