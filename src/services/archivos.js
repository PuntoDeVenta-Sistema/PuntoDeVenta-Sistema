import { listarTodo, solicitar } from './api'
import { dinero } from './formato'

export function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportarCsv() {
  const { blob, nombre } = await solicitar('/producto/exportar', {
    filtros: { estado: 1 },
    archivo: true
  })
  descargar(blob, nombre)
}

export async function crearListaPdf() {
  const productos = await listarTodo('/producto', { estado: 1 })
  productos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF()
  let y = 35
  function encabezado() {
    pdf.setFontSize(20)
    pdf.text('Lista de productos', 16, 20)
    pdf.setFontSize(10)
    pdf.text(
      `Precios de catálogo · ${new Date().toLocaleDateString('es-AR')}`,
      16,
      27
    )
  }
  encabezado()
  for (const producto of productos) {
    const nombre = pdf.splitTextToSize(producto.nombre, 115)
    const alto = Math.max(10, nombre.length * 5 + 4)
    if (y + alto > 280) {
      pdf.addPage()
      encabezado()
      y = 35
    }
    pdf.setFontSize(11)
    pdf.text(nombre, 16, y)
    pdf.text(
      `${dinero(producto.precio)} / ${producto.tipo === 'kg' ? 'kg' : 'u.'}`,
      194,
      y,
      { align: 'right' }
    )
    y += alto
  }
  pdf.save('lista-de-productos.pdf')
}
