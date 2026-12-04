import { jsPDF } from 'jspdf'
import type { DataRow } from './dashboard-data'
import { dateLabel, text } from './dashboard-data'
import type { PuntoCalibracionMedido } from './metrology-engine'

type Color = [number, number, number]
const palette = {
  navy: [10, 37, 64] as Color, // #0A2540
  blue: [16, 137, 254] as Color, // #1089FE (Azul Oficial González Flórez)
  teal: [78, 228, 182] as Color, // #4EE4B6 (Menta Clínico)
  ink: [28, 27, 31] as Color, // #1C1B1F
  muted: [90, 104, 124] as Color,
  line: [195, 226, 248] as Color,
  pale: [235, 254, 255] as Color, // #EBFEFF (Superficie Aqua)
  softGray: [248, 248, 248] as Color, // #F8F8F8
}

export class BiomedicoPdf {
  readonly pdf = new jsPDF({ format: 'a4', unit: 'mm' })
  private readonly left = 15
  private readonly width = 180
  private readonly bottom = 274
  private y = 0
  private sectionNumber = 0
  private readonly title: string
  private readonly category: string
  private readonly reference: string

  constructor(title: string, category: string, reference: string) {
    this.title = title
    this.category = category
    this.reference = reference
    this.header()
  }

  private font(size: number, bold = false, color = palette.ink) {
    this.pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    this.pdf.setFontSize(size)
    this.pdf.setTextColor(...color)
  }

  private lines(val: string, width: number): string[] {
    return this.pdf.splitTextToSize((val || 'Sin registrar').replace(/\r\n?/g, '\n'), width)
  }

  private header() {
    const pdf = this.pdf
    pdf.setFillColor(...palette.pale)
    pdf.roundedRect(this.left, 9, this.width, 21, 3, 3, 'F')
    pdf.setFillColor(...palette.blue)
    pdf.roundedRect(this.left, 9, 3.5, 21, 1.5, 1.5, 'F')
    this.font(12, true, palette.blue)
    pdf.text('GONZÁLEZ FLÓREZ · RADIOLOGÍA ESPECIALIZADA', this.left + 6, 16)
    this.font(9.2, true, palette.navy)
    pdf.text(this.title, this.left + 6, 22.8)
    this.font(7.2, true, palette.navy)
    pdf.text(this.category.toUpperCase(), 191, 15.5, { align: 'right' })
    this.font(7.2, false, palette.muted)
    pdf.text(`INGENIERÍA BIOMÉDICA · REF: ${this.reference}`, 191, 22, { align: 'right' })
    this.y = 35
  }

  private nextPage() {
    this.pdf.addPage()
    this.header()
  }

  section(title: string) {
    if (this.y + 18 > this.bottom) this.nextPage()
    this.sectionNumber++
    this.pdf.setFillColor(...palette.blue)
    this.pdf.roundedRect(this.left, this.y, 6, 6, 1.5, 1.5, 'F')
    this.font(8, true, [255, 255, 255])
    this.pdf.text(String(this.sectionNumber).padStart(2, '0'), this.left + 3, this.y + 4.2, { align: 'center' })
    this.font(10, true, palette.navy)
    this.pdf.text(title, this.left + 9, this.y + 4.2)
    this.y += 8.5
  }

  keyValues(pairs: Array<[string, string]>) {
    const colWidth = (this.width - 4) / 2
    for (let i = 0; i < pairs.length; i += 2) {
      const leftPair = pairs[i]
      const rightPair = pairs[i + 1]
      const leftLines = this.lines(leftPair[1], colWidth - 6)
      const rightLines = rightPair ? this.lines(rightPair[1], colWidth - 6) : ['']
      const boxHeight = Math.max(leftLines.length, rightLines.length) * 4 + 8
      if (this.y + boxHeight > this.bottom) this.nextPage()

      this.pdf.setFillColor(...palette.pale)
      this.pdf.roundedRect(this.left, this.y, colWidth, boxHeight, 1.5, 1.5, 'F')
      this.font(7, true, palette.muted)
      this.pdf.text(leftPair[0].toUpperCase(), this.left + 3, this.y + 4.2)
      this.font(8.8, false, palette.ink)
      leftLines.forEach((line, idx) => {
        this.pdf.text(line, this.left + 3, this.y + 8.5 + idx * 4)
      })

      if (rightPair) {
        const rx = this.left + colWidth + 4
        this.pdf.setFillColor(...palette.pale)
        this.pdf.roundedRect(rx, this.y, colWidth, boxHeight, 1.5, 1.5, 'F')
        this.font(7, true, palette.muted)
        this.pdf.text(rightPair[0].toUpperCase(), rx + 3, this.y + 4.2)
        this.font(8.8, false, palette.ink)
        rightLines.forEach((line, idx) => {
          this.pdf.text(line, rx + 3, this.y + 8.5 + idx * 4)
        })
      }
      this.y += boxHeight + 2.5
    }
    this.y += 2
  }

  paragraph(label: string, body: string) {
    const lines = this.lines(body || 'No registra', this.width - 8)
    const height = lines.length * 4.1 + 10
    if (this.y + height > this.bottom) this.nextPage()
    this.pdf.setDrawColor(...palette.line)
    this.pdf.setFillColor(255, 255, 255)
    this.pdf.roundedRect(this.left, this.y, this.width, height, 2, 2, 'FD')
    this.font(7.5, true, palette.navy)
    this.pdf.text(label.toUpperCase(), this.left + 4, this.y + 5)
    this.font(8.5, false, palette.ink)
    lines.forEach((l, idx) => {
      this.pdf.text(l, this.left + 4, this.y + 9.5 + idx * 4.1)
    })
    this.y += height + 3.5
  }

  table(headers: string[], rows: string[][], proportions: number[]) {
    if (!rows.length) {
      this.paragraph('Registros', 'Sin registros asociados.')
      return
    }
    const widths = proportions.map(p => p * this.width)
    const headerHeight = 7
    if (this.y + headerHeight + 12 > this.bottom) this.nextPage()

    this.pdf.setFillColor(229, 235, 245)
    this.pdf.rect(this.left, this.y, this.width, headerHeight, 'F')
    this.font(7.5, true, palette.navy)
    let x = this.left
    headers.forEach((h, i) => {
      this.pdf.text(h, x + 2.5, this.y + 4.8)
      x += widths[i]
    })
    this.y += headerHeight

    rows.forEach((row, rIdx) => {
      const cellLines = row.map((cell, cIdx) => this.lines(cell, widths[cIdx] - 5))
      const maxLines = Math.max(1, ...cellLines.map(c => c.length))
      const rowH = maxLines * 4 + 3.5
      if (this.y + rowH > this.bottom) {
        this.nextPage()
        this.pdf.setFillColor(229, 235, 245)
        this.pdf.rect(this.left, this.y, this.width, headerHeight, 'F')
        this.font(7.5, true, palette.navy)
        let hx = this.left
        headers.forEach((h, i) => {
          this.pdf.text(h, hx + 2.5, this.y + 4.8)
          hx += widths[i]
        })
        this.y += headerHeight
      }
      this.pdf.setFillColor(...(rIdx % 2 === 0 ? palette.pale : ([255, 255, 255] as Color)))
      this.pdf.rect(this.left, this.y, this.width, rowH, 'F')
      this.font(8, false, palette.ink)
      let cx = this.left
      cellLines.forEach((lines, cIdx) => {
        lines.forEach((line, lIdx) => {
          this.pdf.text(line, cx + 2.5, this.y + 4.2 + lIdx * 4)
        })
        cx += widths[cIdx]
      })
      this.y += rowH
    })
    this.y += 4
  }

  signatures(
    leftTitle: string,
    leftName: string,
    leftSub: string,
    leftImg?: string,
    rightTitle?: string,
    rightName?: string,
    rightSub?: string,
    rightImg?: string,
  ) {
    if (this.y + 38 > this.bottom) this.nextPage()
    const boxW = (this.width - 8) / 2
    const top = this.y + 3

    const drawBox = (bx: number, title: string, name: string, sub: string, img?: string) => {
      this.pdf.setDrawColor(...palette.line)
      this.pdf.roundedRect(bx, top, boxW, 32, 2, 2, 'D')
      this.font(7, true, palette.muted)
      this.pdf.text(title.toUpperCase(), bx + 4, top + 5)
      if (img && img.startsWith('data:image/')) {
        try {
          this.pdf.addImage(img, 'PNG', bx + 18, top + 6.5, 45, 14)
        } catch {
          // ignore invalid image format
        }
      }
      this.pdf.line(bx + 6, top + 22, bx + boxW - 6, top + 22)
      this.font(8.5, true, palette.navy)
      this.pdf.text(name || 'Sin especificar', bx + 6, top + 26.5)
      this.font(7.5, false, palette.muted)
      this.pdf.text(sub || '', bx + 6, top + 30.2)
    }

    drawBox(this.left, leftTitle, leftName, leftSub, leftImg)
    if (rightTitle) {
      drawBox(this.left + boxW + 8, rightTitle, rightName || '', rightSub || '', rightImg)
    }
    this.y = top + 36
  }

  save(filename: string) {
    const pages = this.pdf.getNumberOfPages()
    for (let page = 1; page <= pages; page++) {
      this.pdf.setPage(page)
      this.pdf.setDrawColor(...palette.line)
      this.pdf.line(this.left, 282, this.left + this.width, 282)
      this.font(7, false, palette.muted)
      this.pdf.text(
        `González Flórez · Radiología Especializada · Ingeniería Biomédica (Metrum SAS) · ${this.reference}`,
        this.left,
        287,
      )
      this.pdf.text(`Página ${page} de ${pages}`, 195, 287, { align: 'right' })
    }
    this.pdf.save(filename)
  }
}

export function generarHojaVidaPdf(
  equipo: DataRow,
  reportes: DataRow[],
  calibraciones: DataRow[],
  anexos: DataRow[],
) {
  const codigo = text(equipo, 'codigo_interno') || text(equipo, 'codigo_inventario') || 'HV-EQUIPO'
  const doc = new BiomedicoPdf(
    `HOJA DE VIDA DE EQUIPO BIOMÉDICO · ${text(equipo, 'nombre')}`,
    'Hoja de Vida Tecnológica',
    codigo,
  )

  doc.section('Identificación y Ubicación del Equipo')
  doc.keyValues([
    ['Código Interno / QR', codigo],
    ['Código de Inventario', text(equipo, 'codigo_inventario')],
    ['Nombre del Equipo', text(equipo, 'nombre')],
    ['Marca / Fabricante', text(equipo, 'marca')],
    ['Modelo', text(equipo, 'modelo')],
    ['Número de Serie', text(equipo, 'serie')],
    ['Sede', text(equipo, 'sede')],
    ['Servicio / Área', `${text(equipo, 'servicio')}${text(equipo, 'localizacion') ? ` · ${text(equipo, 'localizacion')}` : ''}`],
    ['Clasificación de Riesgo', `Clase ${text(equipo, 'nivel_riesgo') || 'I'}`],
    ['Registro Sanitario INVIMA', text(equipo, 'registro_invima')],
    ['Tipo de Adquisición', text(equipo, 'tipo_adquisicion')],
    ['Fecha de Instalación / Vida Útil', `${dateLabel(text(equipo, 'fecha_instalacion'))} · ${text(equipo, 'vida_util') || '5'} años`],
  ])

  doc.section('Programación Técnica y Metrológica')
  doc.keyValues([
    ['Estado del Activo', `${text(equipo, 'estado')} (${text(equipo, 'estado_funcionamiento')})`],
    ['Semáforo de Cronograma', text(equipo, 'status_inventario') === 'Red' ? 'Vencido / Pendiente (Rojo)' : 'Al día (Verde)'],
    ['Frecuencia Mantenimiento', text(equipo, 'frecuencia_mantenimiento')],
    ['Meses Mantenimiento', text(equipo, 'meses_mantenimiento')],
    ['Último Mantenimiento', dateLabel(text(equipo, 'ultimo_mantenimiento'))],
    ['Próximo Mantenimiento', dateLabel(text(equipo, 'proximo_mantenimiento'))],
    ['Frecuencia Calibración', text(equipo, 'frecuencia_calibracion')],
    ['Parámetro Metrológico', text(equipo, 'parametro_medir')],
  ])

  doc.section('Generalidades, Accesorios y Protocolo de Uso')
  if (text(equipo, 'accesorios')) {
    doc.paragraph('Accesorios y Componentes', text(equipo, 'accesorios'))
  }
  doc.paragraph('Generalidades y Recomendaciones Técnicas', text(equipo, 'generalidades'))

  doc.section('Historial de Reportes de Mantenimiento')
  doc.table(
    ['N.º Reporte', 'Fecha', 'Tipo', 'Estado Final', 'Próximo Mant.', 'Ejecutado Por'],
    reportes.map(r => [
      text(r, 'numero_reporte'),
      dateLabel(text(r, 'fecha_ejecucion')),
      text(r, 'tipo_mantenimiento'),
      text(r, 'estado_final_equipo'),
      dateLabel(text(r, 'proximo_mantenimiento')),
      text(r, 'ejecutado_por_nombre') || text(r, 'ejecutado_por_correo'),
    ]),
    [0.16, 0.14, 0.16, 0.22, 0.14, 0.18],
  )

  doc.section('Historial de Certificados de Calibración')
  doc.table(
    ['Certificado', 'Fecha', 'Variable', 'Temp / HR', 'Estado', 'Próxima Cal.'],
    calibraciones.map(c => [
      text(c, 'numero_certificado'),
      dateLabel(text(c, 'fecha')),
      text(c, 'variable_metrologica'),
      `${text(c, 'temperatura_c')} °C / ${text(c, 'humedad_relativa')}%`,
      text(c, 'status'),
      dateLabel(text(c, 'proxima_calibracion')),
    ]),
    [0.18, 0.15, 0.25, 0.15, 0.12, 0.15],
  )

  if (anexos.length) {
    doc.section('Soportes y Documentos Anexos del Equipo')
    doc.table(
      ['Tipo de Soporte', 'Enlace / Archivo', 'Registrado por'],
      anexos.map(a => [
        text(a, 'tipo_anexo'),
        text(a, 'soporte_url').slice(0, 65),
        text(a, 'usuario_correo') || 'Ingeniería Biomédica',
      ]),
      [0.30, 0.45, 0.25],
    )
  }

  doc.save(`HV-${codigo}.pdf`)
}

export function generarReporteMantenimientoPdf(reporte: DataRow) {
  const num = text(reporte, 'numero_reporte') || 'REP-001'
  const doc = new BiomedicoPdf(
    `REPORTE DE SERVICIO DE MANTENIMIENTO · ${num}`,
    `Mantenimiento ${text(reporte, 'tipo_mantenimiento')}`,
    num,
  )

  doc.section('Datos del Equipo Biomédico Intervenido')
  doc.keyValues([
    ['N.º de Reporte', num],
    ['Fecha de Ejecución', dateLabel(text(reporte, 'fecha_ejecucion'))],
    ['Tipo de Mantenimiento', text(reporte, 'tipo_mantenimiento')],
    ['Código Interno / Inventario', `${text(reporte, 'codigo_interno')} (${text(reporte, 'codigo_inventario')})`],
    ['Equipo Biomédico', text(reporte, 'equipo_nombre')],
    ['Marca / Modelo / Serie', `${text(reporte, 'marca')} · ${text(reporte, 'modelo')} · S/N: ${text(reporte, 'serie')}`],
    ['Sede', text(reporte, 'sede')],
    ['Servicio / Localización', `${text(reporte, 'servicio')}${text(reporte, 'localizacion') ? ` · ${text(reporte, 'localizacion')}` : ''}`],
  ])

  doc.section('Diagnóstico y Actividades Ejecutadas')
  doc.paragraph('Diagnóstico de Fallas o Causas que la Originan', text(reporte, 'diagnostico_fallas') || 'No registra')
  doc.paragraph('Rutina de Mantenimiento Aplicada', text(reporte, 'rutina_mantenimiento'))
  if (text(reporte, 'otras_actividades')) {
    doc.paragraph('Otras Actividades Realizadas', text(reporte, 'otras_actividades'))
  }

  doc.section('Repuestos, Estado Final y Programación')
  doc.keyValues([
    ['Instalación de Repuestos', text(reporte, 'instalacion_repuestos') || 'No'],
    ['Repuestos Suministrados', text(reporte, 'repuestos_suministrados') || 'Ninguno'],
    ['Estado Final del Equipo', text(reporte, 'estado_final_equipo')],
    ['Capacitación al Usuario Final', text(reporte, 'capacitacion_usuario') || 'No'],
    ['Frecuencia / Cronograma', `${text(reporte, 'frecuencia')} (${text(reporte, 'cronograma_mantenimiento')})`],
    ['Próximo Mantenimiento Programado', dateLabel(text(reporte, 'proximo_mantenimiento'))],
  ])
  doc.paragraph('Observaciones y Recomendaciones', text(reporte, 'observaciones') || 'Equipo queda operativo en condiciones seguras.')

  doc.section('Conformidad y Firmas Digitales')
  doc.signatures(
    'Ejecutado por (Ingeniería Biomédica)',
    text(reporte, 'ejecutado_por_nombre') || 'Ingeniero Biomédico',
    text(reporte, 'ejecutado_por_correo'),
    text(reporte, 'firma_ejecuta_data_url'),
    'Recibe a Conformidad (Servicio Clínico)',
    text(reporte, 'recibe_conforme_nombre') || 'Personal del Servicio',
    text(reporte, 'recibe_conforme_cargo') || text(reporte, 'servicio'),
    text(reporte, 'firma_recibe_data_url'),
  )

  doc.save(`Reporte-${num}.pdf`)
}

export function generarCertificadoCalibracionPdf(calibracion: DataRow) {
  const cert = text(calibracion, 'numero_certificado') || 'CERT-001'
  const doc = new BiomedicoPdf(
    `CERTIFICADO DE CALIBRACIÓN Y VERIFICACIÓN METROLÓGICA · ${cert}`,
    `Estado: ${text(calibracion, 'status')}`,
    cert,
  )

  doc.section('Identificación del Equipo Bajo Prueba (EBP)')
  doc.keyValues([
    ['Certificado N.º', cert],
    ['Fecha de Calibración', dateLabel(text(calibracion, 'fecha'))],
    ['Próxima Calibración', dateLabel(text(calibracion, 'proxima_calibracion'))],
    ['Resultado Metrológico', text(calibracion, 'status')],
    ['Equipo Biomédico', text(calibracion, 'equipo_nombre')],
    ['Código Interno / Inventario', `${text(calibracion, 'codigo_interno')} (${text(calibracion, 'codigo_inventario')})`],
    ['Marca / Modelo / Serie', `${text(calibracion, 'marca')} · ${text(calibracion, 'modelo')} · S/N: ${text(calibracion, 'serie')}`],
    ['Sede y Servicio', `${text(calibracion, 'sede')} · ${text(calibracion, 'servicio')}`],
    ['Lugar de Calibración', text(calibracion, 'lugar_calibracion') || 'Instalaciones del cliente'],
    ['Condiciones Ambientales', `Temperatura: ${text(calibracion, 'temperatura_c')} °C  |  Humedad Relativa: ${text(calibracion, 'humedad_relativa')} %`],
  ])

  doc.section('Rango de Calibración e Instrumento Patrón Utilizado')
  doc.keyValues([
    ['Variable Metrológica', text(calibracion, 'variable_metrologica')],
    ['Rango de Medición / Calibración', `${text(calibracion, 'rango_medicion')}  /  ${text(calibracion, 'rango_calibracion')}`],
    ['Error Máximo Permitido (MEP)', `± ${text(calibracion, 'mep')}`],
    ['División de Escala (Resolución)', text(calibracion, 'division_escala')],
    ['Equipo Patrón (Trazabilidad)', text(calibracion, 'patron_nombre') || 'Patrón Certificado'],
    ['Marca / Serie del Patrón', `${text(calibracion, 'patron_marca')} · S/N: ${text(calibracion, 'patron_serie')}`],
    ['Certificado de Trazabilidad', text(calibracion, 'patron_certificado')],
    ['Fecha Calibración del Patrón', dateLabel(text(calibracion, 'patron_fecha_calibracion'))],
  ])

  const mediciones = Array.isArray(calibracion.mediciones)
    ? (calibracion.mediciones as PuntoCalibracionMedido[])
    : []

  doc.section('Resultados de Medición Metrológica Punto a Punto')
  doc.table(
    ['Nominal', 'Toma 1', 'Toma 2', 'Toma 3', 'Suma', 'Promedio', 'Error', 'Desv.', 'MEP', 'Conformidad'],
    mediciones.map(m => [
      Number(m.nominal).toFixed(2),
      Number(m.toma1).toFixed(2),
      Number(m.toma2).toFixed(2),
      Number(m.toma3).toFixed(2),
      Number(m.suma).toFixed(2),
      Number(m.promedio).toFixed(2),
      Number(m.error).toFixed(2),
      Number(m.desviacion).toFixed(2),
      `±${Number(m.mep).toFixed(2)}`,
      m.aprobado ? 'APROBADO' : 'NO CUMPLE',
    ]),
    [0.10, 0.09, 0.09, 0.09, 0.10, 0.11, 0.09, 0.09, 0.10, 0.14],
  )

  doc.paragraph(
    'Concepto Metrológico y Observaciones',
    text(calibracion, 'observaciones') ||
      `El error de indicación obtenido en cada punto de medición se comparó contra el Error Máximo Permitido (MEP = ±${text(calibracion, 'mep')}). Resultado global: ${text(calibracion, 'status')}.`,
  )

  doc.section('Responsable de la Verificación Metrológica')
  doc.signatures(
    'Realizado por (Ingeniería Biomédica · Metrum SAS)',
    text(calibracion, 'ejecutado_por_nombre') || 'Ingeniero Biomédico',
    text(calibracion, 'ejecutado_por_correo'),
    text(calibracion, 'firma_ejecuta_data_url'),
  )

  doc.save(`Certificado-${cert}.pdf`)
}
