import { jsPDF } from 'jspdf'
import type { DataRow } from './dashboard-data'
import { dateLabel, qrImageUrl, text } from './dashboard-data'
import type { PuntoCalibracionMedido } from './metrology-engine'

type Color = [number, number, number]
const palette = {
  navy: [10, 37, 64] as Color, // #0A2540
  blue: [16, 137, 254] as Color, // #1089FE (Azul Oficial González Flórez)
  deepBlue: [0, 125, 252] as Color, // #007DFC
  cyan: [19, 211, 247] as Color, // #13D3F7
  teal: [78, 228, 182] as Color, // #4EE4B6 (Menta Clínico)
  green: [21, 128, 61] as Color,
  red: [185, 28, 28] as Color,
  ink: [28, 27, 31] as Color, // #1C1B1F
  muted: [90, 104, 124] as Color, // #5A687C
  line: [226, 232, 240] as Color, // #E2E8F0 (Borde neutro limpio)
  cardBorder: [203, 213, 225] as Color, // #CBD5E1
  pale: [235, 254, 255] as Color, // #EBFEFF (Solo para acentos puntuales como QR/Badge)
  softGray: [248, 250, 252] as Color, // #F8FAFC (Gris clínico unificado)
  tableHead: [241, 245, 249] as Color, // #F1F5F9
}

/**
 * Limpia caracteres fuera de WinAnsi (ISO-8859-1) que las fuentes base de jsPDF (Helvetica)
 * no soportan y que de otro modo imprimen caracteres corruptos o espaciados ("!—").
 */
function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/·/g, ' - ')
    .replace(/•/g, '-')
    .replace(/→/g, '->')
    .replace(/↗/g, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/\u00A0/g, ' ')
}

type LoadedPdfImage = {
  dataUrl: string
  format: 'PNG' | 'JPEG'
  width: number
  height: number
}

const imageCache = new Map<string, LoadedPdfImage | null>()

async function fetchImageForPdf(url: string): Promise<LoadedPdfImage | null> {
  if (!url) return null
  if (imageCache.has(url)) return imageCache.get(url) ?? null

  return new Promise(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 300
        const h = img.naturalHeight || img.height || 300
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/png')
        const result: LoadedPdfImage = { dataUrl, format: 'PNG', width: w, height: h }
        imageCache.set(url, result)
        resolve(result)
      } catch {
        if (url.startsWith('data:image/')) {
          const fmt = url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg') ? 'JPEG' : 'PNG'
          const fallback: LoadedPdfImage = { dataUrl: url, format: fmt, width: 300, height: 300 }
          resolve(fallback)
        } else {
          resolve(null)
        }
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

export class BiomedicoPdf {
  readonly pdf = new jsPDF({ format: 'a4', unit: 'mm' })
  private readonly left = 14
  private readonly width = 182
  private readonly bottom = 273
  private y = 0
  private sectionNumber = 0
  private readonly title: string
  private readonly category: string
  private readonly reference: string
  private readonly logoImg?: LoadedPdfImage | null

  constructor(title: string, category: string, reference: string, logoImg?: LoadedPdfImage | null) {
    this.title = title
    this.category = category
    this.reference = reference
    this.logoImg = logoImg
    this.header()
  }

  private font(size: number, bold = false, color = palette.ink) {
    this.pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    this.pdf.setFontSize(size)
    this.pdf.setTextColor(...color)
    if (typeof this.pdf.setCharSpace === 'function') {
      this.pdf.setCharSpace(0)
    }
  }

  private lines(val: string, width: number): string[] {
    const clean = sanitizePdfText(val || 'Sin registrar').replace(/\r\n?/g, '\n')
    return this.pdf.splitTextToSize(clean, width)
  }

  private header() {
    const pdf = this.pdf
    const headerH = 24
    // Contenedor principal blanco con borde limpio
    pdf.setFillColor(255, 255, 255)
    pdf.setDrawColor(...palette.cardBorder)
    pdf.roundedRect(this.left, 8, this.width, headerH, 2.5, 2.5, 'FD')

    // Franja lateral azul institucional
    pdf.setFillColor(...palette.blue)
    pdf.roundedRect(this.left, 8, 3.2, headerH, 1.5, 1.5, 'F')

    // Insignia derecha reservada primero para calcular el ancho exacto disponible en el centro
    const badgeW = 43
    const badgeX = this.left + this.width - badgeW - 3.5

    let textStartX = this.left + 7

    // Logotipo institucional de González Flórez a la izquierda
    if (this.logoImg) {
      try {
        const logoH = 11
        const ratio = this.logoImg.width / Math.max(1, this.logoImg.height)
        const logoW = Math.min(42, logoH * ratio)
        pdf.addImage(this.logoImg.dataUrl, this.logoImg.format, this.left + 5.5, 14.5, logoW, logoH)
        textStartX = this.left + 5.5 + logoW + 4.5
        pdf.setDrawColor(...palette.line)
        pdf.line(textStartX - 2.2, 11.5, textStartX - 2.2, 28.5)
      } catch {
        textStartX = this.left + 7
      }
    }

    // Ancho máximo estricto para los textos centrales (sin tocar jamás la insignia derecha)
    const centerMaxW = Math.max(40, badgeX - textStartX - 3.5)

    this.font(8.2, true, palette.blue)
    const orgLine = this.pdf.splitTextToSize('GONZÁLEZ FLÓREZ - RADIOLOGÍA ESPECIALIZADA', centerMaxW)[0]
    pdf.text(orgLine, textStartX, 14.2)

    this.font(8.0, true, palette.navy)
    const titleLines = this.pdf.splitTextToSize(sanitizePdfText(this.title), centerMaxW)
    pdf.text(titleLines[0] || sanitizePdfText(this.title), textStartX, 19.0)
    if (titleLines[1]) {
      this.font(7.4, true, palette.navy)
      pdf.text(titleLines[1], textStartX, 22.8)
    }

    this.font(6.6, false, palette.muted)
    const subY = titleLines[1] ? 27.2 : 24.5
    const subLine = this.pdf.splitTextToSize(
      'Ingeniería Biomédica y Metrología Clínica - Metrum SAS',
      centerMaxW,
    )[0]
    pdf.text(subLine, textStartX, subY)

    // Insignia derecha con código y categoría
    pdf.setFillColor(...palette.softGray)
    pdf.setDrawColor(...palette.cardBorder)
    pdf.roundedRect(badgeX, 10.8, badgeW, 18.4, 2, 2, 'FD')

    this.font(6.2, true, palette.deepBlue)
    const catLine = this.pdf.splitTextToSize(sanitizePdfText(this.category).toUpperCase(), badgeW - 4)[0]
    pdf.text(catLine, badgeX + badgeW / 2, 15.2, { align: 'center' })

    this.font(7.6, true, palette.navy)
    pdf.text(sanitizePdfText(this.reference), badgeX + badgeW / 2, 20.6, { align: 'center' })

    this.font(6.2, false, palette.muted)
    pdf.text(`Emisión: ${new Date().toLocaleDateString('es-CO')}`, badgeX + badgeW / 2, 25.6, { align: 'center' })

    this.y = 36
  }

  private nextPage() {
    this.pdf.addPage()
    this.header()
  }

  section(title: string) {
    if (this.y + 15 > this.bottom) this.nextPage()
    this.sectionNumber++
    this.pdf.setFillColor(...palette.softGray)
    this.pdf.setDrawColor(...palette.line)
    this.pdf.roundedRect(this.left, this.y, this.width, 7.2, 1.5, 1.5, 'FD')

    this.pdf.setFillColor(...palette.blue)
    this.pdf.roundedRect(this.left + 1, this.y + 0.8, 6.2, 5.6, 1.2, 1.2, 'F')
    this.font(7.5, true, [255, 255, 255])
    this.pdf.text(String(this.sectionNumber).padStart(2, '0'), this.left + 4.1, this.y + 4.6, { align: 'center' })

    this.font(9.2, true, palette.navy)
    this.pdf.text(title.toUpperCase(), this.left + 9.5, this.y + 4.8)
    this.y += 9.5
  }

  /**
   * Bloque superior de Hoja de Vida idéntico a la vista web:
   * Izquierda (tarjetas de especificaciones) + Centro (Foto del Equipo) + Derecha (Etiqueta QR con link)
   */
  heroEquipmentBlock(
    equipo: DataRow,
    photoImg: LoadedPdfImage | null,
    qrImg: LoadedPdfImage | null,
    publicQrUrl: string,
  ) {
    const blockH = 54
    if (this.y + blockH > this.bottom) this.nextPage()

    const pdf = this.pdf
    pdf.setFillColor(...palette.softGray)
    pdf.setDrawColor(...palette.line)
    pdf.roundedRect(this.left, this.y, this.width, blockH, 2.5, 2.5, 'FD')

    const qrBoxW = 36
    const photoBoxW = 40
    const gap = 3
    const specsAreaW = this.width - qrBoxW - photoBoxW - gap * 4

    const specsX = this.left + gap
    const photoX = specsX + specsAreaW + gap
    const qrX = photoX + photoBoxW + gap
    const innerTop = this.y + 3
    const innerH = blockH - 6

    // 1. Cuadrícula 3x2 de datos principales del equipo
    const specs: Array<[string, string]> = [
      ['MARCA / MODELO', `${text(equipo, 'marca') || 'No registra'} / ${text(equipo, 'modelo') || 'No registra'}`],
      ['NÚMERO DE SERIE', text(equipo, 'serie') || 'No registra'],
      ['RIESGO / INVIMA', `Clase ${text(equipo, 'nivel_riesgo') || 'I'} - ${text(equipo, 'registro_invima') || 'No aplica'}`],
      ['UBICACIÓN CLÍNICA', `${text(equipo, 'sede') || 'Principal'} - ${text(equipo, 'servicio') || 'General'}`],
      ['FRECUENCIA MANT.', `${text(equipo, 'frecuencia_mantenimiento') || 'No aplica'} (${text(equipo, 'meses_mantenimiento') || '-'})`],
      ['CALIBRACIÓN / PARÁM.', `${text(equipo, 'frecuencia_calibracion') || 'No aplica'} (${text(equipo, 'parametro_medir') || 'No aplica'})`],
    ]

    const cols = 3
    const cellGap = 2.2
    const cellW = (specsAreaW - cellGap * (cols - 1)) / cols
    const cellH = (innerH - cellGap) / 2

    specs.forEach(([label, val], idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const cx = specsX + col * (cellW + cellGap)
      const cy = innerTop + row * (cellH + cellGap)

      pdf.setFillColor(255, 255, 255)
      pdf.setDrawColor(...palette.line)
      pdf.roundedRect(cx, cy, cellW, cellH, 1.8, 1.8, 'FD')

      this.font(6.1, true, palette.muted)
      pdf.text(sanitizePdfText(label), cx + 2.2, cy + 4.5)

      this.font(7.5, true, palette.navy)
      const valLines = this.pdf.splitTextToSize(sanitizePdfText(val), cellW - 4.4)
      valLines.slice(0, 3).forEach((ln: string, lIdx: number) => {
        pdf.text(ln, cx + 2.2, cy + 9.2 + lIdx * 3.6)
      })
    })

    // 2. Recuadro Central: Fotografía del Equipo
    pdf.setFillColor(255, 255, 255)
    pdf.setDrawColor(...palette.line)
    pdf.roundedRect(photoX, innerTop, photoBoxW, innerH, 2, 2, 'FD')

    this.font(6.3, true, palette.navy)
    pdf.text('FOTO DEL EQUIPO', photoX + photoBoxW / 2, innerTop + 4.5, { align: 'center' })

    const imgAreaX = photoX + 2.5
    const imgAreaY = innerTop + 6.2
    const imgAreaW = photoBoxW - 5
    const imgAreaH = innerH - 13.5

    pdf.setFillColor(...palette.softGray)
    pdf.setDrawColor(...palette.line)
    pdf.roundedRect(imgAreaX, imgAreaY, imgAreaW, imgAreaH, 1.5, 1.5, 'FD')

    if (photoImg) {
      try {
        const imgRatio = photoImg.width / Math.max(1, photoImg.height)
        const boxRatio = imgAreaW / imgAreaH
        let drawW = imgAreaW - 2
        let drawH = imgAreaH - 2
        if (imgRatio > boxRatio) {
          drawH = drawW / imgRatio
        } else {
          drawW = drawH * imgRatio
        }
        const drawX = imgAreaX + (imgAreaW - drawW) / 2
        const drawY = imgAreaY + (imgAreaH - drawH) / 2
        pdf.addImage(photoImg.dataUrl, photoImg.format, drawX, drawY, drawW, drawH)
      } catch {
        this.font(6.3, false, palette.muted)
        pdf.text('Sin vista previa', photoX + photoBoxW / 2, imgAreaY + imgAreaH / 2, { align: 'center' })
      }
    } else {
      this.font(6.3, false, palette.muted)
      pdf.text('Sin fotografía', photoX + photoBoxW / 2, imgAreaY + imgAreaH / 2 - 1, { align: 'center' })
      pdf.text('registrada', photoX + photoBoxW / 2, imgAreaY + imgAreaH / 2 + 2.5, { align: 'center' })
    }

    const isRed = text(equipo, 'status_inventario') === 'Red'
    this.font(6.1, true, isRed ? palette.red : palette.green)
    const estadoText = sanitizePdfText(`${text(equipo, 'estado') || 'Activo'} - ${text(equipo, 'estado_funcionamiento') || 'Normal'}`)
    const estLines = this.pdf.splitTextToSize(estadoText, photoBoxW - 4)
    pdf.text(estLines[0] || 'Activo', photoX + photoBoxW / 2, innerTop + innerH - 2.6, { align: 'center' })

    // 3. Recuadro Derecho: Etiqueta QR Oficial + Enlace clicable limpio
    pdf.setFillColor(255, 255, 255)
    pdf.setDrawColor(...palette.cardBorder)
    pdf.roundedRect(qrX, innerTop, qrBoxW, innerH, 2, 2, 'FD')

    this.font(6.3, true, palette.deepBlue)
    pdf.text('ETIQUETA QR', qrX + qrBoxW / 2, innerTop + 4.5, { align: 'center' })

    const qrSize = 26.5
    const qrDrawX = qrX + (qrBoxW - qrSize) / 2
    const qrDrawY = innerTop + 6.2

    pdf.setFillColor(255, 255, 255)
    pdf.setDrawColor(...palette.line)
    pdf.roundedRect(qrDrawX - 1, qrDrawY - 1, qrSize + 2, qrSize + 2, 1.2, 1.2, 'FD')

    if (qrImg) {
      try {
        pdf.addImage(qrImg.dataUrl, qrImg.format, qrDrawX, qrDrawY, qrSize, qrSize)
      } catch {
        // fallback text if QR fails
      }
    }

    const eqCode = sanitizePdfText(text(equipo, 'codigo_interno') || 'SIN-CODIGO')
    this.font(6.2, true, palette.navy)
    pdf.text(eqCode, qrX + qrBoxW / 2, innerTop + innerH - 6.8, { align: 'center' })

    if (publicQrUrl) {
      this.font(6.0, true, palette.deepBlue)
      pdf.text('Ver ficha QR en línea', qrX + qrBoxW / 2, innerTop + innerH - 2.6, { align: 'center' })
      pdf.link(qrX + 2, innerTop + 5, qrBoxW - 4, innerH - 6, { url: publicQrUrl })
    }

    this.y += blockH + 3.5
  }

  keyValues(pairs: Array<[string, string]>) {
    const colWidth = (this.width - 4) / 2
    for (let i = 0; i < pairs.length; i += 2) {
      const leftPair = pairs[i]
      const rightPair = pairs[i + 1]
      const leftLines = this.lines(leftPair[1], colWidth - 6)
      const rightLines = rightPair ? this.lines(rightPair[1], colWidth - 6) : ['']
      const boxHeight = Math.max(leftLines.length, rightLines.length) * 3.8 + 7.5
      if (this.y + boxHeight > this.bottom) this.nextPage()

      // Mismo tono gris clínico #F8FAFC y borde #E2E8F0 que el resto del documento para armonía total
      this.pdf.setFillColor(...palette.softGray)
      this.pdf.setDrawColor(...palette.line)
      this.pdf.roundedRect(this.left, this.y, colWidth, boxHeight, 1.5, 1.5, 'FD')
      this.font(6.5, true, palette.muted)
      this.pdf.text(sanitizePdfText(leftPair[0]).toUpperCase(), this.left + 3, this.y + 4.1)
      this.font(8.2, true, palette.navy)
      leftLines.forEach((line, idx) => {
        this.pdf.text(line, this.left + 3, this.y + 8.1 + idx * 3.8)
      })

      if (rightPair) {
        const rx = this.left + colWidth + 4
        this.pdf.setFillColor(...palette.softGray)
        this.pdf.setDrawColor(...palette.line)
        this.pdf.roundedRect(rx, this.y, colWidth, boxHeight, 1.5, 1.5, 'FD')
        this.font(6.5, true, palette.muted)
        this.pdf.text(sanitizePdfText(rightPair[0]).toUpperCase(), rx + 3, this.y + 4.1)
        this.font(8.2, true, palette.navy)
        rightLines.forEach((line, idx) => {
          this.pdf.text(line, rx + 3, this.y + 8.1 + idx * 3.8)
        })
      }
      this.y += boxHeight + 2.2
    }
    this.y += 1.5
  }

  /**
   * Párrafo inteligente que soporta textos largos (como las Generalidades generadas con IA)
   * dividiéndose limpiamente entre páginas sin desbordar ni cortar texto.
   */
  paragraph(label: string, body: string) {
    const allLines = this.lines(body || 'No registra', this.width - 8)
    const lineH = 4.0

    let cursor = 0
    let isContinuation = false

    while (cursor < allLines.length) {
      const minRequired = 18
      if (this.y + minRequired > this.bottom) {
        this.nextPage()
      }

      const availableH = this.bottom - this.y - 11
      const maxLinesHere = Math.max(2, Math.floor(availableH / lineH))
      const chunk = allLines.slice(cursor, cursor + maxLinesHere)
      const boxH = chunk.length * lineH + 9.5

      this.pdf.setDrawColor(...palette.line)
      this.pdf.setFillColor(255, 255, 255)
      this.pdf.roundedRect(this.left, this.y, this.width, boxH, 2, 2, 'FD')

      this.font(7.3, true, palette.navy)
      const titleText = isContinuation ? `${label.toUpperCase()} (CONTINUACIÓN)` : label.toUpperCase()
      this.pdf.text(titleText, this.left + 4, this.y + 4.8)

      this.font(8.2, false, palette.ink)
      chunk.forEach((l, idx) => {
        const isSectionHeader = /^[1-6]\.\s+[A-ZÁÉÍÓÚÑ\s]+$/.test(l.trim())
        if (isSectionHeader) {
          this.font(8.3, true, palette.deepBlue)
          this.pdf.text(l, this.left + 4, this.y + 9.2 + idx * lineH)
          this.font(8.2, false, palette.ink)
        } else {
          this.pdf.text(l, this.left + 4, this.y + 9.2 + idx * lineH)
        }
      })

      this.y += boxH + 3
      cursor += chunk.length
      isContinuation = true
    }
  }

  /**
   * Tabla interactiva para los Anexos y Soportes PDF del Equipo con botón clicable limpio que abre el PDF real
   */
  attachmentsTable(anexos: DataRow[]) {
    if (!anexos.length) {
      this.paragraph('Anexos y Soportes Documentales del Equipo', 'Sin anexos PDF cargados para este equipo.')
      return
    }

    const widths = [this.width * 0.48, this.width * 0.24, this.width * 0.28]
    const headers = ['Tipo / Título del Soporte Documental', 'Fecha de Carga', 'Documento Anexo']
    const headerHeight = 7

    if (this.y + headerHeight + 12 > this.bottom) this.nextPage()

    this.pdf.setFillColor(...palette.tableHead)
    this.pdf.setDrawColor(...palette.line)
    this.pdf.rect(this.left, this.y, this.width, headerHeight, 'FD')
    this.font(7.4, true, palette.navy)
    let hx = this.left
    headers.forEach((h, i) => {
      this.pdf.text(sanitizePdfText(h), hx + 3, this.y + 4.8)
      hx += widths[i]
    })
    this.y += headerHeight

    anexos.forEach((a, idx) => {
      const rowH = 8.5
      if (this.y + rowH > this.bottom) {
        this.nextPage()
        this.pdf.setFillColor(...palette.tableHead)
        this.pdf.setDrawColor(...palette.line)
        this.pdf.rect(this.left, this.y, this.width, headerHeight, 'FD')
        this.font(7.4, true, palette.navy)
        let rHx = this.left
        headers.forEach((h, i) => {
          this.pdf.text(sanitizePdfText(h), rHx + 3, this.y + 4.8)
          rHx += widths[i]
        })
        this.y += headerHeight
      }

      const tipo = sanitizePdfText(text(a, 'tipo_anexo') || 'Soporte PDF')
      const fecha = sanitizePdfText(dateLabel(text(a, 'creado_en').slice(0, 10)))
      const url = text(a, 'soporte_url')

      this.pdf.setFillColor(...(idx % 2 === 0 ? ([255, 255, 255] as Color) : palette.softGray))
      this.pdf.setDrawColor(...palette.line)
      this.pdf.rect(this.left, this.y, this.width, rowH, 'FD')

      this.font(8.1, true, palette.navy)
      const tipoLines = this.pdf.splitTextToSize(tipo, widths[0] - 6)
      this.pdf.text(tipoLines[0] || tipo, this.left + 3, this.y + 5.5)

      this.font(8, false, palette.muted)
      this.pdf.text(fecha, this.left + widths[0] + 3, this.y + 5.5)

      const btnX = this.left + widths[0] + widths[1] + 4
      const btnY = this.y + 1.5
      const btnW = widths[2] - 8
      const btnH = rowH - 3

      if (url) {
        this.pdf.setFillColor(...palette.softGray)
        this.pdf.setDrawColor(...palette.deepBlue)
        this.pdf.roundedRect(btnX, btnY, btnW, btnH, 1.5, 1.5, 'FD')
        this.font(7.3, true, palette.deepBlue)
        this.pdf.text('Abrir soporte PDF', btnX + btnW / 2, btnY + 3.9, { align: 'center' })
        this.pdf.link(btnX, btnY, btnW, btnH, { url })
      } else {
        this.font(7.4, false, palette.muted)
        this.pdf.text('Sin enlace disponible', btnX + 2, this.y + 5.5)
      }

      this.y += rowH
    })

    this.y += 3.5
  }

  table(headers: string[], rows: string[][], proportions: number[]) {
    if (!rows.length) {
      this.paragraph('Registros', 'Sin registros asociados.')
      return
    }
    const widths = proportions.map(p => p * this.width)
    const headerHeight = 7
    if (this.y + headerHeight + 12 > this.bottom) this.nextPage()

    this.pdf.setFillColor(...palette.tableHead)
    this.pdf.setDrawColor(...palette.line)
    this.pdf.rect(this.left, this.y, this.width, headerHeight, 'FD')
    this.font(7.4, true, palette.navy)
    let x = this.left
    headers.forEach((h, i) => {
      this.pdf.text(sanitizePdfText(h), x + 2.5, this.y + 4.8)
      x += widths[i]
    })
    this.y += headerHeight

    rows.forEach((row, rIdx) => {
      const cellLines = row.map((cell, cIdx) => this.lines(cell, widths[cIdx] - 5))
      const maxLines = Math.max(1, ...cellLines.map(c => c.length))
      const rowH = maxLines * 4 + 3.5
      if (this.y + rowH > this.bottom) {
        this.nextPage()
        this.pdf.setFillColor(...palette.tableHead)
        this.pdf.setDrawColor(...palette.line)
        this.pdf.rect(this.left, this.y, this.width, headerHeight, 'FD')
        this.font(7.4, true, palette.navy)
        let hx = this.left
        headers.forEach((h, i) => {
          this.pdf.text(sanitizePdfText(h), hx + 2.5, this.y + 4.8)
          hx += widths[i]
        })
        this.y += headerHeight
      }
      this.pdf.setFillColor(...(rIdx % 2 === 0 ? ([255, 255, 255] as Color) : palette.softGray))
      this.pdf.setDrawColor(...palette.line)
      this.pdf.rect(this.left, this.y, this.width, rowH, 'FD')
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
    this.y += 3.5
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

  /**
   * Cuadrícula simétrica de 4 espacios fotográficos del mismo tamaño con marco limpio
   * para la Sección 05 del Reporte de Servicio de Mantenimiento.
   */
  photoEvidenceGrid(photos: Array<LoadedPdfImage | null>) {
    const cardH = 44
    if (this.y + cardH + 6 > this.bottom) this.nextPage()

    const cols = 4
    const gap = 3.2
    const cardW = (this.width - gap * (cols - 1)) / cols
    const topY = this.y + 1

    for (let i = 0; i < cols; i++) {
      const cx = this.left + i * (cardW + gap)
      const img = photos[i] ?? null

      // Marco exterior de cada foto con el mismo tamaño exacto
      this.pdf.setFillColor(...palette.softGray)
      this.pdf.setDrawColor(...palette.cardBorder)
      this.pdf.roundedRect(cx, topY, cardW, cardH, 2, 2, 'FD')

      // Encabezado del marco
      this.font(6.5, true, palette.navy)
      this.pdf.text(`FOTOGRAFÍA ${i + 1}`, cx + cardW / 2, topY + 4.5, { align: 'center' })

      // Contenedor interno blanco de la imagen
      const innerX = cx + 2.2
      const innerY = topY + 6.2
      const innerW = cardW - 4.4
      const innerH = cardH - 8.4

      this.pdf.setFillColor(255, 255, 255)
      this.pdf.setDrawColor(...palette.line)
      this.pdf.roundedRect(innerX, innerY, innerW, innerH, 1.5, 1.5, 'FD')

      if (img) {
        try {
          const imgRatio = img.width / Math.max(1, img.height)
          const boxRatio = innerW / innerH
          let drawW = innerW - 1.6
          let drawH = innerH - 1.6
          if (imgRatio > boxRatio) {
            drawH = drawW / imgRatio
          } else {
            drawW = drawH * imgRatio
          }
          const drawX = innerX + (innerW - drawW) / 2
          const drawY = innerY + (innerH - drawH) / 2
          this.pdf.addImage(img.dataUrl, img.format, drawX, drawY, drawW, drawH)
        } catch {
          this.font(6.2, false, palette.muted)
          this.pdf.text('Imagen no disponible', cx + cardW / 2, innerY + innerH / 2, { align: 'center' })
        }
      } else {
        this.font(6.2, false, palette.muted)
        this.pdf.text('Espacio sin', cx + cardW / 2, innerY + innerH / 2 - 1, { align: 'center' })
        this.pdf.text('fotografía', cx + cardW / 2, innerY + innerH / 2 + 2.5, { align: 'center' })
      }
    }

    this.y = topY + cardH + 4
  }

  save(filename: string) {
    const pages = this.pdf.getNumberOfPages()
    for (let page = 1; page <= pages; page++) {
      this.pdf.setPage(page)
      this.pdf.setDrawColor(...palette.line)
      this.pdf.line(this.left, 282, this.left + this.width, 282)
      this.font(7, false, palette.muted)
      this.pdf.text(
        sanitizePdfText(`González Flórez - Radiología Especializada - Ingeniería Biomédica (Metrum SAS) - ${this.reference}`),
        this.left,
        287,
      )
      this.pdf.text(`Página ${page} de ${pages}`, 196, 287, { align: 'right' })
    }
    this.pdf.save(filename)
  }
}

export async function generarHojaVidaPdf(
  equipo: DataRow,
  reportes: DataRow[],
  calibraciones: DataRow[],
  anexos: DataRow[],
) {
  const codigo = text(equipo, 'codigo_interno') || text(equipo, 'codigo_inventario') || 'HV-EQUIPO'
  const nombreEquipo = text(equipo, 'nombre') || 'EQUIPO BIOMÉDICO'
  const fotoUrl = text(equipo, 'imagen_url')
  const qrUrl = qrImageUrl(codigo, 320)
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://app-biomedico-1.vercel.app'
  const publicQrUrl = `${origin}/equipo-qr?codigo=${encodeURIComponent(codigo)}`

  const [logoImg, photoImg, qrImg] = await Promise.all([
    fetchImageForPdf('/gfr-logo-horizontal.png'),
    fotoUrl ? fetchImageForPdf(fotoUrl) : Promise.resolve(null),
    fetchImageForPdf(qrUrl),
  ])

  const doc = new BiomedicoPdf(
    `HOJA DE VIDA TECNOLÓGICA - ${nombreEquipo}`,
    'Hoja de Vida Tecnológica',
    codigo,
    logoImg,
  )

  // SECCIÓN 01: Bloque visual superior (6 Especificaciones principales + Fotografía del Equipo + Etiqueta QR)
  // seguido únicamente de los datos complementarios (sin duplicar Marca/Modelo/Serie/Riesgo/Ubicación)
  doc.section('Identificación, Fotografía, Etiqueta QR y Datos de Adquisición')
  doc.heroEquipmentBlock(equipo, photoImg, qrImg, publicQrUrl)

  doc.keyValues([
    ['Nombre del Equipo Biomédico', nombreEquipo],
    ['N.º de Inventario / Placa Institucional', text(equipo, 'codigo_inventario') || 'No registra'],
    ['Localización Específica / Consultorio', `${text(equipo, 'sede') || 'Principal'} - ${text(equipo, 'servicio') || 'General'}${text(equipo, 'localizacion') ? ` (${text(equipo, 'localizacion')})` : ''}`],
    ['Tipo de Adquisición', text(equipo, 'tipo_adquisicion') || 'No especificado'],
    ['Fecha de Instalación', dateLabel(text(equipo, 'fecha_instalacion'))],
    ['Vida Útil Estimada', text(equipo, 'vida_util') ? `${text(equipo, 'vida_util')} años` : 'No especificada'],
  ])

  // SECCIÓN 02: Cronograma inteligente de Mantenimiento y Calibración
  doc.section('Programación de Mantenimiento Preventivo y Metrología')
  const aplicaCal = text(equipo, 'frecuencia_calibracion') === 'Anual'
  doc.keyValues([
    ['Estado del Activo / Funcionamiento', `${text(equipo, 'estado') || 'Activo'} · ${text(equipo, 'estado_funcionamiento') || 'Normal funcionamiento'}`],
    ['Semáforo de Cumplimiento', text(equipo, 'status_inventario') === 'Red' ? 'Pendiente / Vencido (Rojo)' : 'Al día (Verde)'],
    ['Frecuencia de Mantenimiento', text(equipo, 'frecuencia_mantenimiento') || 'No aplica'],
    ['Cronograma Anual de Mantenimiento', text(equipo, 'meses_mantenimiento') || 'No aplica'],
    ['Último Mantenimiento Ejecutado', dateLabel(text(equipo, 'ultimo_mantenimiento'))],
    ['Próximo Mantenimiento Programado', dateLabel(text(equipo, 'proximo_mantenimiento'))],
    ['Frecuencia de Calibración', text(equipo, 'frecuencia_calibracion') || 'No aplica'],
    [
      'Mes de Calibración / Parámetro Metrológico',
      aplicaCal
        ? `${text(equipo, 'meses_calibracion') || 'Anual'} · ${text(equipo, 'parametro_medir') || 'Según variable'}`
        : 'No aplica',
    ],
  ])

  // SECCIÓN 03: Generalidades, Accesorios y Protocolo Preventivo
  doc.section('Generalidades, Accesorios, Cuidados y Rutina Preventiva')
  if (text(equipo, 'accesorios')) {
    doc.paragraph('Accesorios y Componentes del Equipo', text(equipo, 'accesorios'))
  }
  doc.paragraph(
    'Generalidades Técnicas (Función, Cuidados, Limpieza y Rutina Preventiva)',
    text(equipo, 'generalidades') || 'Sin generalidades registradas.',
  )

  // SECCIÓN 04: Soportes y Documentos Anexos del Equipo (con enlaces interactivos clicables)
  doc.section(`Anexos y Soportes Documentales del Equipo (${anexos.length})`)
  doc.attachmentsTable(anexos)

  // SECCIÓN 05: Historial de Reportes de Servicio de Mantenimiento
  doc.section(`Historial de Reportes de Servicio de Mantenimiento (${reportes.length})`)
  doc.table(
    ['N.º Reporte', 'Fecha', 'Tipo', 'Estado Final', 'Próximo Mant.', 'Responsable Técnico'],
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

  // SECCIÓN 06: Historial de Certificados de Calibración
  doc.section(`Historial de Certificados de Calibración (${calibraciones.length})`)
  doc.table(
    ['Certificado', 'Fecha', 'Variable Metrológica', 'Temp / HR', 'Conformidad', 'Próxima Cal.'],
    calibraciones.map(c => [
      text(c, 'numero_certificado'),
      dateLabel(text(c, 'fecha')),
      text(c, 'variable_metrologica'),
      `${text(c, 'temperatura_c')} °C / ${text(c, 'humedad_relativa')}%`,
      text(c, 'status'),
      dateLabel(text(c, 'proxima_calibracion')),
    ]),
    [0.18, 0.14, 0.26, 0.15, 0.13, 0.14],
  )

  doc.save(`HV-${codigo}.pdf`)
}

export async function generarReporteMantenimientoPdf(reporte: DataRow) {
  const num = text(reporte, 'numero_reporte') || 'REP-001'
  const rawPhotos = Array.isArray(reporte.registro_fotografico_urls)
    ? (reporte.registro_fotografico_urls as unknown[]).map(u => String(u || '')).filter(Boolean).slice(0, 4)
    : []

  const [logoImg, ...loadedPhotos] = await Promise.all([
    fetchImageForPdf('/gfr-logo-horizontal.png'),
    ...rawPhotos.map(u => fetchImageForPdf(u)),
  ])

  const doc = new BiomedicoPdf(
    `REPORTE DE SERVICIO DE MANTENIMIENTO - ${num}`,
    `Mantenimiento ${text(reporte, 'tipo_mantenimiento')}`,
    num,
    logoImg,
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

  // SECCIÓN 05: Registro Fotográfico de la Intervención (4 marcos simétricos del mismo tamaño)
  doc.section('Registro Fotográfico de la Intervención (4 Vistas de Referencia)')
  doc.photoEvidenceGrid([
    loadedPhotos[0] ?? null,
    loadedPhotos[1] ?? null,
    loadedPhotos[2] ?? null,
    loadedPhotos[3] ?? null,
  ])

  doc.save(`Reporte-${num}.pdf`)
}

export async function generarCertificadoCalibracionPdf(calibracion: DataRow) {
  const cert = text(calibracion, 'numero_certificado') || 'CERT-001'
  const logoImg = await fetchImageForPdf('/gfr-logo-horizontal.png')
  const doc = new BiomedicoPdf(
    `CERTIFICADO DE CALIBRACIÓN Y VERIFICACIÓN METROLÓGICA · ${cert}`,
    `Estado: ${text(calibracion, 'status')}`,
    cert,
    logoImg,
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

  // Agrupar mediciones por variable para soportar equipos multi-variable (cada una con su propio MEP y División de Escala)
  const varGroups = new Map<string, PuntoCalibracionMedido[]>()
  for (const m of mediciones) {
    const vName = m.variable || text(calibracion, 'variable_metrologica') || 'Variable'
    const list = varGroups.get(vName) ?? []
    list.push(m)
    varGroups.set(vName, list)
  }

  if (varGroups.size > 1) {
    doc.section(`Variables Metrológicas Evaluadas (${varGroups.size})`)
    doc.table(
      ['Variable Metrológica', 'Rango Medición', 'Rango Calibración', 'MEP (±)', 'Div. Escala', 'Resultado'],
      Array.from(varGroups.entries()).map(([vName, pts]) => {
        const sample = pts[0]
        const ok = pts.every(p => p.aprobado)
        return [
          vName,
          sample?.rango_medicion || '-',
          sample?.rango_calibracion || '-',
          `±${Number(sample?.mep ?? calibracion.mep ?? 0).toFixed(2)}`,
          String(sample?.division_escala ?? calibracion.division_escala ?? '-'),
          ok ? 'APROBADO' : 'NO CUMPLE',
        ]
      }),
      [0.28, 0.16, 0.16, 0.12, 0.12, 0.16],
    )
  }

  doc.section('Resultados de Medición Metrológica Punto a Punto')
  doc.table(
    ['Variable', 'Nominal', 'Toma 1', 'Toma 2', 'Toma 3', 'Promedio', 'Error', 'Desv.', 'MEP', 'Conformidad'],
    mediciones.map(m => [
      m.variable || text(calibracion, 'variable_metrologica'),
      Number(m.nominal).toFixed(2),
      Number(m.toma1).toFixed(2),
      Number(m.toma2).toFixed(2),
      Number(m.toma3).toFixed(2),
      Number(m.promedio).toFixed(2),
      Number(m.error).toFixed(2),
      Number(m.desviacion).toFixed(2),
      `±${Number(m.mep).toFixed(2)}`,
      m.aprobado ? 'APROBADO' : 'NO CUMPLE',
    ]),
    [0.20, 0.08, 0.08, 0.08, 0.08, 0.10, 0.08, 0.08, 0.09, 0.13],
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
