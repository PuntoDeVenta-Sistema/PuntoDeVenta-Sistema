import { useState } from 'react'
import { dinero, entero } from '../services/formato'
import { Aviso, Campo, Modal } from './Controles'

export default function ConteoCierre({
  caja,
  continuar,
  cancelar,
  ocupado,
  error
}) {
  const [monto, setMonto] = useState('')
  const [validacion, setValidacion] = useState('')
  const esperado = caja.carteras?.find(
    (cartera) => cartera.nombre === 'efectivo'
  )?.saldo_actual
  return (
    <Modal
      titulo={`Cerrar caja #${caja.id}`}
      cerrar={() => {
        if (!ocupado) cancelar()
      }}
    >
      <p>
        Esta acción cierra la caja actual. Contá el efectivo antes de continuar.
      </p>
      <p>
        Efectivo esperado: <strong>{dinero(esperado)}</strong>
      </p>
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          try {
            continuar(entero(monto))
          } catch (fallo) {
            setValidacion(fallo.message)
          }
        }}
      >
        <Campo
          label="Efectivo contado ($)"
          autoFocus
          required
          type="number"
          min="0"
          step="1"
          value={monto}
          disabled={ocupado}
          onChange={(evento) => setMonto(evento.target.value)}
        />
        <p className="nota">
          Cero es un conteo válido. Omitir registra «Monto final no cargado».
        </p>
        <Aviso>{error || validacion}</Aviso>
        <div className="acciones">
          <button type="button" disabled={ocupado} onClick={cancelar}>
            Cancelar
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => continuar(null)}
          >
            Omitir
          </button>
          <button className="primario" disabled={ocupado}>
            Continuar con monto
          </button>
        </div>
      </form>
    </Modal>
  )
}
