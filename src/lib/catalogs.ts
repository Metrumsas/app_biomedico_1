// Catálogos base extraídos de User (10).xlsx y AppSheet Biomedico
export const DEFAULT_SEDES: readonly string[] = [] as const

export const NIVELES_RIESGO = ['I', 'IIA', 'IIB', 'III'] as const

export const FRECUENCIAS_MANTENIMIENTO = [
  'Trimestral',
  'Cuatrimestral',
  'Semestral',
  'Anual',
  'No aplica',
] as const

export const CRONOGRAMAS_SUGERIDOS = [
  'Enero, Mayo, Septiembre',
  'Febrero, Junio, Octubre',
  'Marzo, Julio, Noviembre',
  'Abril, Agosto, Diciembre',
  'Mayo, Noviembre',
  'Junio, Diciembre',
  'Anual',
] as const

export const ESTADOS_EQUIPO = ['Activo', 'Inactivo'] as const

export const ESTADOS_FUNCIONAMIENTO = [
  'Normal funcionamiento',
  'Requiere correctivo',
  'Equipo no encontrado',
  'Sugerencia de baja',
  'Fuera de servicio',
] as const

export const TIPOS_ADQUISICION = ['Compra', 'Comodato', 'De terceros', 'Alquiler', 'Donación'] as const

export const TIPOS_MANTENIMIENTO = ['Preventivo', 'Correctivo', 'Instalacion', 'Diagnostico', 'Baja'] as const

export const MESES_ANIO = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const

export function calcularMesesCronograma(frecuencia: string, mesInicial: string): string {
  const f = frecuencia.trim().toLowerCase()
  if (!f || f === 'no aplica') return 'No aplica'
  const startIdx = MESES_ANIO.findIndex(m => m.toLowerCase() === mesInicial.trim().toLowerCase())
  if (startIdx < 0) return ''

  let step = 12
  let count = 1
  if (f.includes('trimestral')) {
    step = 3
    count = 4
  } else if (f.includes('cuatrimestral')) {
    step = 4
    count = 3
  } else if (f.includes('semestral')) {
    step = 6
    count = 2
  } else if (f.includes('anual')) {
    step = 12
    count = 1
  }

  const indices: number[] = []
  for (let i = 0; i < count; i++) {
    indices.push((startIdx + i * step) % 12)
  }
  return indices.map(idx => MESES_ANIO[idx]).join(', ')
}

export function extraerPrimerMes(cronograma: string): string {
  if (!cronograma || cronograma.toLowerCase() === 'no aplica') return ''
  const first = cronograma.split(',')[0]?.trim() || ''
  const match = MESES_ANIO.find(m => m.toLowerCase() === first.toLowerCase())
  return match || ''
}

export const PARAMETROS_MEDICION = [
  'mmHg',
  'RPM - %SPO2',
  'Kg',
  '°C',
  '°C - % HR',
  'BPM',
  'RPM',
  'NIBP',
  'ml',
  'ml/h',
  'psi',
  'uL',
  'cmH2O',
] as const

export type VariableMetrologicaSeed = {
  variable: string
  unidad: string
  rango_medicion: string
  rango_calibracion: string
  mep: number
  division_escala: number
  puntos_calibracion: number[]
}

export const VARIABLES_METROLOGICAS_SEED: VariableMetrologicaSeed[] = [
  {
    "variable": "Balanza pediatrica",
    "unidad": "Kg",
    "rango_medicion": "0 a 20",
    "rango_calibracion": "5 a 20",
    "mep": 0.5,
    "division_escala": 0.01,
    "puntos_calibracion": [
      5,
      10,
      15
    ]
  },
  {
    "variable": "Bascula digital Kg",
    "unidad": "Kg",
    "rango_medicion": "0 a 180",
    "rango_calibracion": "20 a 150",
    "mep": 2.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      60,
      100,
      150
    ]
  },
  {
    "variable": "Bascula Kg",
    "unidad": "Kg",
    "rango_medicion": "0 a 180",
    "rango_calibracion": "20 a 150",
    "mep": 2.0,
    "division_escala": 0.5,
    "puntos_calibracion": [
      60,
      100,
      150
    ]
  },
  {
    "variable": "Bascula mecanica",
    "unidad": "Kg",
    "rango_medicion": "0 a 160",
    "rango_calibracion": "0 a 160",
    "mep": 2.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      60,
      100,
      160
    ]
  },
  {
    "variable": "Bombas de infusion ml",
    "unidad": "ml",
    "rango_medicion": "0.1 a 9999",
    "rango_calibracion": "500 a 2000",
    "mep": 5.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      500,
      1000,
      2000
    ]
  },
  {
    "variable": "Bombas de infusion ml/h",
    "unidad": "ml/h",
    "rango_medicion": "0.10 a 1200",
    "rango_calibracion": "100 a 1000",
    "mep": 5.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      100,
      500,
      900
    ]
  },
  {
    "variable": "Bombas de nutricion ml",
    "unidad": "ml",
    "rango_medicion": "1 a 3000",
    "rango_calibracion": "100 a 900",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      100,
      500,
      900
    ]
  },
  {
    "variable": "Bombas de nutricion ml/h",
    "unidad": "ml/h",
    "rango_medicion": "10 a 400",
    "rango_calibracion": "100 a 400",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      100,
      200,
      400
    ]
  },
  {
    "variable": "Doppler bpm",
    "unidad": "BPM",
    "rango_medicion": "50 a 240",
    "rango_calibracion": "60 a 200",
    "mep": 2.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      60,
      140,
      200
    ]
  },
  {
    "variable": "Electrocardiografo BPM",
    "unidad": "BPM",
    "rango_medicion": "10 a 180",
    "rango_calibracion": "60 a 180",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      60,
      120,
      180
    ]
  },
  {
    "variable": "Monitor signos vitales BPM",
    "unidad": "BPM",
    "rango_medicion": "30 a 240",
    "rango_calibracion": "55 a 180",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      55,
      130,
      180
    ]
  },
  {
    "variable": "Monitor signos vitales mmHg",
    "unidad": "mmHg",
    "rango_medicion": "0 a 260",
    "rango_calibracion": "120 a 200",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      120,
      160,
      200
    ]
  },
  {
    "variable": "Monitor signos vitales NIBP",
    "unidad": "mmHg",
    "rango_medicion": "20 a 180",
    "rango_calibracion": "60 a 100",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      60,
      80,
      100
    ]
  },
  {
    "variable": "Monitor signos vitales SPO2: %",
    "unidad": "%",
    "rango_medicion": "50 a 99",
    "rango_calibracion": "85 a 98",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      85,
      90,
      98
    ]
  },
  {
    "variable": "Oximetro BPM",
    "unidad": "BPM",
    "rango_medicion": "30 a 240",
    "rango_calibracion": "55 a 180",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      55,
      130,
      180
    ]
  },
  {
    "variable": "Oximetro SPO2",
    "unidad": "%",
    "rango_medicion": "70 a 99",
    "rango_calibracion": "85 a 98",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      85,
      90,
      98
    ]
  },
  {
    "variable": "Tensiometro mmHg",
    "unidad": "mmHg",
    "rango_medicion": "0 a 300",
    "rango_calibracion": "100 a 300",
    "mep": 3.0,
    "division_escala": 2.0,
    "puntos_calibracion": [
      100,
      200,
      300
    ]
  },
  {
    "variable": "Tensiometros digitales mmHg DIA",
    "unidad": "mmHg",
    "rango_medicion": "0 a 260",
    "rango_calibracion": "60 a 100",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      60,
      80,
      100
    ]
  },
  {
    "variable": "Tensiometros digitales mmHg SYS",
    "unidad": "mmHg",
    "rango_medicion": "0 a 260",
    "rango_calibracion": "120 a 200",
    "mep": 5.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      120,
      160,
      200
    ]
  },
  {
    "variable": "Termohigrometro % hr",
    "unidad": "% HR",
    "rango_medicion": "10 a 99",
    "rango_calibracion": "40 a 60",
    "mep": 1.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      40,
      50,
      60
    ]
  },
  {
    "variable": "Termohigrometro ?C",
    "unidad": "?C",
    "rango_medicion": "-50 a 70",
    "rango_calibracion": "5 a 25",
    "mep": 1.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      5,
      15,
      25
    ]
  },
  {
    "variable": "Termometro ?C",
    "unidad": "?C",
    "rango_medicion": "-10 a 50",
    "rango_calibracion": "5 a 25",
    "mep": 1.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      5,
      15,
      25
    ]
  },
  {
    "variable": "Ventilador mecanico cmH2O (Bajo)",
    "unidad": "cmH2O",
    "rango_medicion": "0 a 30",
    "rango_calibracion": "5 a 15",
    "mep": 2.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      5,
      10,
      15
    ]
  },
  {
    "variable": "Ventilador mecanico cmH2O (Alto)",
    "unidad": "cmH2O",
    "rango_medicion": "50 a 60",
    "rango_calibracion": "15 a 30",
    "mep": 2.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      15,
      20,
      30
    ]
  },
  {
    "variable": "Ventilador mecanico I:E",
    "unidad": "I:E",
    "rango_medicion": "1:99 a 3:1",
    "rango_calibracion": "1:1 a 1:2",
    "mep": 1.0,
    "division_escala": 0.1,
    "puntos_calibracion": [
      1.1,
      1.2
    ]
  },
  {
    "variable": "Ventilador mecanico mL",
    "unidad": "mL",
    "rango_medicion": "50 a 2200",
    "rango_calibracion": "400 a 600",
    "mep": 30.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      400,
      500,
      600
    ]
  },
  {
    "variable": "Ventilador mecanico RPM",
    "unidad": "RPM",
    "rango_medicion": "1 a 99",
    "rango_calibracion": "10 a 20",
    "mep": 3.0,
    "division_escala": 1.0,
    "puntos_calibracion": [
      10,
      15,
      20
    ]
  }
]

export type ProtocoloPreventivoSeed = {
  equipo_tipo: string
  rutina: string
  texto_completo: string
}

export const PROTOCOLOS_PREVENTIVOS_SEED: ProtocoloPreventivoSeed[] = [
  {
    "equipo_tipo": "GENERAL",
    "rutina": "Prueba de funcionamiento, limpieza integral, revision de accesorios, ajuste de componentes.",
    "texto_completo": "GENERAL: Prueba de funcionamiento, limpieza integral, revision de accesorios, ajuste de componentes."
  },
  {
    "equipo_tipo": "EQUIPO EN GARANTIA",
    "rutina": "Equipo se encuentra garantia de proveedor, se realiza verificacion funcionamiento general.",
    "texto_completo": "EQUIPO EN GARANTIA: Equipo se encuentra garantia de proveedor, se realiza verificacion funcionamiento general."
  },
  {
    "equipo_tipo": "VISITA FALLIDA",
    "rutina": "Visita fallida",
    "texto_completo": "VISITA FALLIDA: Visita fallida"
  },
  {
    "equipo_tipo": "AGITADOR DE MAZZINI",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "AGITADOR DE MAZZINI: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "AMALGAMADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Revision estado de Motor.",
    "texto_completo": "AMALGAMADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Revision estado de Motor."
  },
  {
    "equipo_tipo": "ASPIRADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision estado de Motor, Lubricacion partes moviles, Verificacion de rodamientos.",
    "texto_completo": "ASPIRADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision estado de Motor, Lubricacion partes moviles, Verificacion de rodamientos."
  },
  {
    "equipo_tipo": "ASPIRADOR PORTATIL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.",
    "texto_completo": "ASPIRADOR PORTATIL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor."
  },
  {
    "equipo_tipo": "AUDIÓMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de diadema aérea y osea, Inspección de conexiones con la cabina; Verificación de intensidades en DB.",
    "texto_completo": "AUDIÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de diadema aérea y osea, Inspección de conexiones con la cabina; Verificación de intensidades en DB."
  },
  {
    "equipo_tipo": "AUTOCLAVE",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de Switches, Se realiza lavado de tuberoa interna, limpieza de recamara y limpieza de calderin.",
    "texto_completo": "AUTOCLAVE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de cable poder, Revision de Switches, Se realiza lavado de tuberoa interna, limpieza de recamara y limpieza de calderin."
  },
  {
    "equipo_tipo": "BALANZA DIGITAL PEDICATRICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de Switches, Verificacion y ajustes de soportes.",
    "texto_completo": "BALANZA DIGITAL PEDICATRICA: Prueba funcionamiento inicial, Limpieza integral externa, Prueba de funcionamiento general, Verificacion de bases, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de Switches, Verificacion y ajustes de soportes."
  },
  {
    "equipo_tipo": "BALANZA MECANICA PEDIATRICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision y ajuste  de tornillos, Lubricacion partes moviles, Verificacion de resortes, Verificacion y ajustes de soportes, Verificacion de chasis, Lubricacion y limpieza partes mecanicas.",
    "texto_completo": "BALANZA MECANICA PEDIATRICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision y ajuste  de tornillos, Lubricacion partes moviles, Verificacion de resortes, Verificacion y ajustes de soportes, Verificacion de chasis, Lubricacion y limpieza partes mecanicas."
  },
  {
    "equipo_tipo": "BALANZA PESAJE DE RESIDUOS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de resortes.",
    "texto_completo": "BALANZA PESAJE DE RESIDUOS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de resortes."
  },
  {
    "equipo_tipo": "BAÑO SEROLOGICO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de resistencia, Revisión y ajuste de tornillos.",
    "texto_completo": "BAÑO SEROLOGICO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de resistencia, Revisión y ajuste de tornillos."
  },
  {
    "equipo_tipo": "BARRAS PARALELAS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "BARRAS PARALELAS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "BASCULA DIGITAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Revision y ajuste  de tornillos.",
    "texto_completo": "BASCULA DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Revision y ajuste  de tornillos."
  },
  {
    "equipo_tipo": "BASCULA MECANICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes.",
    "texto_completo": "BASCULA MECANICA: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes."
  },
  {
    "equipo_tipo": "BASCULA CON IMPEDANCIOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación y ajustes de soportes.",
    "texto_completo": "BASCULA CON IMPEDANCIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación y ajustes de soportes."
  },
  {
    "equipo_tipo": "BASCULA CON TALLIMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de resortes.",
    "texto_completo": "BASCULA CON TALLIMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de resortes."
  },
  {
    "equipo_tipo": "BICICLETA ESTÁTICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.",
    "texto_completo": "BICICLETA ESTÁTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos."
  },
  {
    "equipo_tipo": "BIOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Verificación y ajustes de soportes, Verificación de chasis, Verificación y limpieza de impresora, limpieza y verificación de sonda y de footswitch, verificación de touch, calibración de touch.",
    "texto_completo": "BIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Verificación y ajustes de soportes, Verificación de chasis, Verificación y limpieza de impresora, limpieza y verificación de sonda y de footswitch, verificación de touch, calibración de touch."
  },
  {
    "equipo_tipo": "BIPESTADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "BIPESTADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "BOMBA DE INFUSION",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Revision de conector, Revision de estado de mangueras.",
    "texto_completo": "BOMBA DE INFUSION: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Revision de conector, Revision de estado de mangueras."
  },
  {
    "equipo_tipo": "BOMBA DE NUTRICION",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de conector, Revisión de estado de mangueras.",
    "texto_completo": "BOMBA DE NUTRICION: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de conector, Revisión de estado de mangueras."
  },
  {
    "equipo_tipo": "CABINA DE AUDIOMETRIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "CABINA DE AUDIOMETRIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "CABINA DE BIOSEGURIDAD",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de filtros, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.",
    "texto_completo": "CABINA DE BIOSEGURIDAD: Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de filtros, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros."
  },
  {
    "equipo_tipo": "CABINA DE FLUJO LAMINAR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación de lámpara, Verificación de bombillos, Verificación de presiones, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros.",
    "texto_completo": "CABINA DE FLUJO LAMINAR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación de lámpara, Verificación de bombillos, Verificación de presiones, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Limpieza y verificación de filtros."
  },
  {
    "equipo_tipo": "CAMA ELECTRICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de cable poder, Lubricacion partes moviles, Verificacion de rodamientos.",
    "texto_completo": "CAMA ELECTRICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de cable poder, Lubricacion partes moviles, Verificacion de rodamientos."
  },
  {
    "equipo_tipo": "CAMA HOSPITALARIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación de resortes, Verificación y ajustes de soportes.",
    "texto_completo": "CAMA HOSPITALARIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación de resortes, Verificación y ajustes de soportes."
  },
  {
    "equipo_tipo": "CAMILLA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes.",
    "texto_completo": "CAMILLA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación y ajustes de soportes."
  },
  {
    "equipo_tipo": "CAMILLA DE TRANSPORTE",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "CAMILLA DE TRANSPORTE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "CAMINADORA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Lubricación partes móviles, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "CAMINADORA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Lubricación partes móviles, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "CAVITRON",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Inspección de válvulas, Revisión de conectores y acoples, Verificación de presiones, Inspección de válvulas.",
    "texto_completo": "CAVITRON: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Inspección de válvulas, Revisión de conectores y acoples, Verificación de presiones, Inspección de válvulas."
  },
  {
    "equipo_tipo": "CENTRIFUGA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Verificación y ajustes de soportes.",
    "texto_completo": "CENTRIFUGA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Revisión y ajuste  de tornillos, Revisión estado de Motor, Verificación de RPMS, Verificación y ajustes de soportes."
  },
  {
    "equipo_tipo": "COLPOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Verificación de lámpara, Revisión y ajuste de tornillos, Verificación de rodamientos.",
    "texto_completo": "COLPOSCOPIO: Prueba funcionamiento inicial, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Verificación de lámpara, Revisión y ajuste de tornillos, Verificación de rodamientos."
  },
  {
    "equipo_tipo": "COMPRESOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor.",
    "texto_completo": "COMPRESOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Limpieza de compresor."
  },
  {
    "equipo_tipo": "COMPRESOR ODONTOLOGICO",
    "rutina": "Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Limpieza de compresor, Revision y ajuste  de tornillos, Inspeccion de engranajes, Lubricacion partes moviles, Verificacion de rodamientos, Verificacion presostato, Verificacion y ajustes de soportes, Verificacion de chasis.",
    "texto_completo": "COMPRESOR ODONTOLOGICO: Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bases de caucho, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Limpieza de compresor, Revision y ajuste  de tornillos, Inspeccion de engranajes, Lubricacion partes moviles, Verificacion de rodamientos, Verificacion presostato, Verificacion y ajustes de soportes, Verificacion de chasis."
  },
  {
    "equipo_tipo": "CONCENTRADOR DE OXIGENO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Limpieza de cooler, Revision y ajuste de tornillos, Revision estado de Motor, Verificacion y ajustes de soportes, Verificacion de chasis.",
    "texto_completo": "CONCENTRADOR DE OXIGENO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion de cable poder, Revision de conector, Revision de Switches, Limpieza de cooler, Revision y ajuste de tornillos, Revision estado de Motor, Verificacion y ajustes de soportes, Verificacion de chasis."
  },
  {
    "equipo_tipo": "CONTADOR DE CÉLULAS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión y ajuste  de tornillos, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "CONTADOR DE CÉLULAS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión y ajuste  de tornillos, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "CONTRAANGULO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Verificación de piezas de mano, Revisión de estado de mangueras, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "CONTRAANGULO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Verificación de piezas de mano, Revisión de estado de mangueras, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "DEA",
    "rutina": "Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Revision de conector, Verificacion de electrodos de descarga, Inspeccion de componentes, Inspeccion de Display, Verificacion  de bateria, Revision de conector, Revision de Switches, Verificacion de palas de descarga.",
    "texto_completo": "DEA: Prueba funcionamiento inicial, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Revision de conector, Verificacion de electrodos de descarga, Inspeccion de componentes, Inspeccion de Display, Verificacion  de bateria, Revision de conector, Revision de Switches, Verificacion de palas de descarga."
  },
  {
    "equipo_tipo": "DESFIBRILADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de conector, Revision de Switches, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Verificacion cable ecg, Verificacion de palas de descarga.",
    "texto_completo": "DESFIBRILADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Revision de conector, Revision de Switches, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion de cable poder, Verificacion cable ecg, Verificacion de palas de descarga."
  },
  {
    "equipo_tipo": "DESTILADOR DE AGUA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Revisión de conectores y acoples, Revisión de filtros  de agua, Revisión de estado de mangueras.",
    "texto_completo": "DESTILADOR DE AGUA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de presiones, Revisión de conectores y acoples, Revisión de filtros  de agua, Revisión de estado de mangueras."
  },
  {
    "equipo_tipo": "DINAMOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.",
    "texto_completo": "DINAMOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "DOPPLER FETAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bateria, Revision de Switches, Verificacion transductores, Inspeccion de componentes, Inspeccion de tarjetas, Revision de panel de control, Inspeccion de cable.",
    "texto_completo": "DOPPLER FETAL: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion de bateria, Revision de Switches, Verificacion transductores, Inspeccion de componentes, Inspeccion de tarjetas, Revision de panel de control, Inspeccion de cable."
  },
  {
    "equipo_tipo": "ECG",
    "rutina": ": Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de configuraciones.",
    "texto_completo": "ECG:: Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de configuraciones."
  },
  {
    "equipo_tipo": "ELECTRO ESTIMULADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación con equipo patrón, Revisión de panel de control, Verificación  de batería, Revisión de conector.",
    "texto_completo": "ELECTRO ESTIMULADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación con equipo patrón, Revisión de panel de control, Verificación  de batería, Revisión de conector."
  },
  {
    "equipo_tipo": "ELECTROCARDIOGRAFO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación con equipo patrón, Inspección de tarjetas, Verificación  de batería, Verificación de cable poder, Verificación y ajustes de soportes, Revisión y ajuste  de tornillos",
    "texto_completo": "ELECTROCARDIOGRAFO: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación con equipo patrón, Inspección de tarjetas, Verificación  de batería, Verificación de cable poder, Verificación y ajustes de soportes, Revisión y ajuste  de tornillos"
  },
  {
    "equipo_tipo": "ELECTRO ESTIMULADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación  de batería, Revisión de conector.",
    "texto_completo": "ELECTRO ESTIMULADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación  de batería, Revisión de conector."
  },
  {
    "equipo_tipo": "ELECTROBISTURI",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis, Verificación e inspección de cables y conectores.",
    "texto_completo": "ELECTROBISTURI: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "ELECTROCAUTERIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.",
    "texto_completo": "ELECTROCAUTERIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches."
  },
  {
    "equipo_tipo": "ELIPTICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas",
    "texto_completo": "ELIPTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación  de batería, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas"
  },
  {
    "equipo_tipo": "EQUIPO DE ORGANOS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificacion de mangos, Verificacion de bateria, Revision de sistema optico, Verificacion de bombillos, Inspeccion y limpieza de bombillo, Limpieza optica y lentes.",
    "texto_completo": "EQUIPO DE ORGANOS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificacion de mangos, Verificacion de bateria, Revision de sistema optico, Verificacion de bombillos, Inspeccion y limpieza de bombillo, Limpieza optica y lentes."
  },
  {
    "equipo_tipo": "EQUIPO DE ORGANOS DE PARED",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificación de mangos, Revisión de sistema óptico, Verificación de bombillos, Limpieza óptica y lentes, Inspección de componentes, Inspección de tarjetas, Verificación de cable poder, Revisión de Switche, Revisión de Fusibles, Revisión de fotoceldas.",
    "texto_completo": "EQUIPO DE ORGANOS DE PARED: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Verificación de mangos, Revisión de sistema óptico, Verificación de bombillos, Limpieza óptica y lentes, Inspección de componentes, Inspección de tarjetas, Verificación de cable poder, Revisión de Switche, Revisión de Fusibles, Revisión de fotoceldas."
  },
  {
    "equipo_tipo": "ESCALER",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de engranajes, Verificacion de rodamientos, Lubricacion y limpieza partes mecanicas.",
    "texto_completo": "ESCALER: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de engranajes, Verificacion de rodamientos, Lubricacion y limpieza partes mecanicas."
  },
  {
    "equipo_tipo": "ESPIRÓMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Verificación de turbina.",
    "texto_completo": "ESPIRÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Verificación de turbina."
  },
  {
    "equipo_tipo": "FLUJÓMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de conectores y acoples, Inspección de perilla reguladora; Verificación de flujo.",
    "texto_completo": "FLUJÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de conectores y acoples, Inspección de perilla reguladora; Verificación de flujo."
  },
  {
    "equipo_tipo": "FONENDOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Verificacion de anillos, Verificacion de membranas, Limpieza de olivas.",
    "texto_completo": "FONENDOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Verificacion de anillos, Verificacion de membranas, Limpieza de olivas."
  },
  {
    "equipo_tipo": "GLUCOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación  de batería.",
    "texto_completo": "GLUCOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación  de batería."
  },
  {
    "equipo_tipo": "HIDROCOLECTOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación e inspección de cables y conectores, Verificación de chasis, Verificación de resistencia, Verificación de termostato, Verificación sensor de temperatura.",
    "texto_completo": "HIDROCOLECTOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación e inspección de cables y conectores, Verificación de chasis, Verificación de resistencia, Verificación de termostato, Verificación sensor de temperatura."
  },
  {
    "equipo_tipo": "HORNO ESTERILIZADOR",
    "rutina": "Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación sensor de temperatura, Verificación de resistencia, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "HORNO ESTERILIZADOR: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación sensor de temperatura, Verificación de resistencia, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "IMPEDANCIOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de batería, Revision de bases, Instalación de base de caucho.",
    "texto_completo": "IMPEDANCIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de batería, Revision de bases, Instalación de base de caucho."
  },
  {
    "equipo_tipo": "INCUBADORA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "INCUBADORA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "INFANTOMETRO",
    "rutina": "Prueba funcionamiento inicial, Prueba de funcionamiento general, Limpieza integral externa.",
    "texto_completo": "INFANTOMETRO: Prueba funcionamiento inicial, Prueba de funcionamiento general, Limpieza integral externa."
  },
  {
    "equipo_tipo": "INFUSOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general.",
    "texto_completo": "INFUSOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general."
  },
  {
    "equipo_tipo": "LAMPARA CIELITICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "LAMPARA CIELITICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "LAMPARA CUELLO DE CISNE",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste  de tornillos.",
    "texto_completo": "LAMPARA CUELLO DE CISNE: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste  de tornillos."
  },
  {
    "equipo_tipo": "LAMPARA DE FOTOCURADO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de panel de control, Verificacion de bateria, Revision de conector, Verificacion de bombillos, Verificacion y ajustes de soportes, Verificacion de chasis.",
    "texto_completo": "LAMPARA DE FOTOCURADO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revision de panel de control, Verificacion de bateria, Revision de conector, Verificacion de bombillos, Verificacion y ajustes de soportes, Verificacion de chasis."
  },
  {
    "equipo_tipo": "LAMPARA DE FOTOTERAPIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas",
    "texto_completo": "LAMPARA DE FOTOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Revisión y ajuste de tornillos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas"
  },
  {
    "equipo_tipo": "LAMPARA DE HENDIDURA",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de conector, revisión de switche, revisión de fusibles, chequeo de sistema optico, chequeo de oculares, limpieza de lentes, verificación de lampara, verificación de chasis, limpieza y verificación de filtros, verificación de perilla de endidura, verificación de mesa, control de ascención y desención y freno, lubricación y limpieza de partes mecanicas, verificación de joystick, verificación fuente de poder.",
    "texto_completo": "LAMPARA DE HENDIDURA: Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de conector, revisión de switche, revisión de fusibles, chequeo de sistema optico, chequeo de oculares, limpieza de lentes, verificación de lampara, verificación de chasis, limpieza y verificación de filtros, verificación de perilla de endidura, verificación de mesa, control de ascención y desención y freno, lubricación y limpieza de partes mecanicas, verificación de joystick, verificación fuente de poder."
  },
  {
    "equipo_tipo": "LAMPARA PIELÍTICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Revisión y ajuste  de tornillos.",
    "texto_completo": "LAMPARA PIELÍTICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Revisión y ajuste  de tornillos."
  },
  {
    "equipo_tipo": "LARINGOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Verificación de valvas, Verificación fibra óptica, Verificación de batería, Revisión de Switches, Verificación de bombillos.",
    "texto_completo": "LARINGOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Verificación de valvas, Verificación fibra óptica, Verificación de batería, Revisión de Switches, Verificación de bombillos."
  },
  {
    "equipo_tipo": "MANOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de presiones, Verificacion de manometros, Inspeccion de aguja.",
    "texto_completo": "MANOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de presiones, Verificacion de manometros, Inspeccion de aguja."
  },
  {
    "equipo_tipo": "MAQUINA DE ANESTESIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de celdas de oxigeno, Verificación de sensor de flujo, Verificación de presiones, Inspección de válvulas, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.",
    "texto_completo": "MAQUINA DE ANESTESIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de celdas de oxigeno, Verificación de sensor de flujo, Verificación de presiones, Inspección de válvulas, Revisión de conectores y acoples, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión y ajuste  de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "MASAJEADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste  de tornillos, Revision y ajuste  de tornillos, Revision estado de Motor.",
    "texto_completo": "MASAJEADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste  de tornillos, Revision y ajuste  de tornillos, Revision estado de Motor."
  },
  {
    "equipo_tipo": "MESA DE CIRUGIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Lubricación partes móviles, Verificación y ajustes de soportes,, Verificación de chasis, Verificación de mesa, control, ascensión y descensión y freno, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "MESA DE CIRUGIA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Lubricación partes móviles, Verificación y ajustes de soportes,, Verificación de chasis, Verificación de mesa, control, ascensión y descensión y freno, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "MICROCENTRIFUGA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Verificación de timer, Revisión y ajuste de tornillos, Revisión estado de Motor, Verificación de RPMS, Lubricación partes móviles.",
    "texto_completo": "MICROCENTRIFUGA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación escobillas, Verificación de timer, Revisión y ajuste de tornillos, Revisión estado de Motor, Verificación de RPMS, Lubricación partes móviles."
  },
  {
    "equipo_tipo": "MICROPIPETA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Lubricación partes móviles, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "MICROPIPETA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Lubricación partes móviles, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "MICROSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de sistema óptico, Chequeo de oculares, Revisión objetivos, Limpieza de lentes, Verificación del   prisma, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Limpieza y verificación de filtros, Verificación e inspección de cables y conectores, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "MICROSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de sistema óptico, Chequeo de oculares, Revisión objetivos, Limpieza de lentes, Verificación del   prisma, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Limpieza y verificación de filtros, Verificación e inspección de cables y conectores, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "MONITOR DE PRESIÓN ARTERIAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación de manómetros, Verificación  de brazalete, Revisión de estado de mangueras.",
    "texto_completo": "MONITOR DE PRESIÓN ARTERIAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Prueba de funcionamiento general, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Verificación de manómetros, Verificación  de brazalete, Revisión de estado de mangueras."
  },
  {
    "equipo_tipo": "MONITOR DE SIGNOS DE VITALES",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de Switches, Verificación cable ecg, Verificación de brazalete, Revisión de estado de mangueras, Verificación sensor de temperatura, Verificación e inspección de cables y conectores.",
    "texto_completo": "MONITOR DE SIGNOS DE VITALES: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de Switches, Verificación cable ecg, Verificación de brazalete, Revisión de estado de mangueras, Verificación sensor de temperatura, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "MONITOR FETAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de membranas, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación transductores.",
    "texto_completo": "MONITOR FETAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de membranas, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación  de batería, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación transductores."
  },
  {
    "equipo_tipo": "NEBULIZADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Lubricacion partes moviles, Verificacion de presiones, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches.",
    "texto_completo": "NEBULIZADOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches, Revision y ajuste de tornillos, Lubricacion partes moviles, Verificacion de presiones, Inspeccion de componentes, Verificacion de cable poder, Revision de conector, Revision de Switches."
  },
  {
    "equipo_tipo": "NEGATOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Inspeccion y limpieza de bombillo, Verificacion e inspeccion de cables y conectores.",
    "texto_completo": "NEGATOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Inspeccion y limpieza de bombillo, Verificacion e inspeccion de cables y conectores."
  },
  {
    "equipo_tipo": "NEVERA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de turbina, Verificacion de resistencia, Limpieza de compresor, Limpieza de cooler, Verificacion y ajustes de soportes, Lubricacion y limpieza partes mecanicas.",
    "texto_completo": "NEVERA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de turbina, Verificacion de resistencia, Limpieza de compresor, Limpieza de cooler, Verificacion y ajustes de soportes, Lubricacion y limpieza partes mecanicas."
  },
  {
    "equipo_tipo": "OFTALMOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.",
    "texto_completo": "OFTALMOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos."
  },
  {
    "equipo_tipo": "OTOSCOPIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos.",
    "texto_completo": "OTOSCOPIO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Prueba de funcionamiento general, Verificacion de mangos, Verificacion  de bateria, Limpieza de lentes, Verificacion de lampara, Verificacion de bombillos."
  },
  {
    "equipo_tipo": "OXIMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion sensor  spo2.",
    "texto_completo": "OXIMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria, Verificacion sensor  spo2."
  },
  {
    "equipo_tipo": "QUERATOMETRO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de sistema optico, chequeo de oculares, limpieza de lentes, verificación de bombillos, verificación y ajuste de soportes, verificación de joystick de ascencisión y desención, verificación de ejes, verificación de chapolas.",
    "texto_completo": "QUERATOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder, revisión de sistema optico, chequeo de oculares, limpieza de lentes, verificación de bombillos, verificación y ajuste de soportes, verificación de joystick de ascencisión y desención, verificación de ejes, verificación de chapolas."
  },
  {
    "equipo_tipo": "REGULADOR DE OXIGENO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de manómetros, Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general.",
    "texto_completo": "REGULADOR DE OXIGENO: Prueba funcionamiento inicial, Limpieza integral externa, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación de manómetros, Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general."
  },
  {
    "equipo_tipo": "RAYOS X PERIAPICAL",
    "rutina": "Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de cable poder, Revisión de conector, Verificación de lámpara, Verificación de tubos.",
    "texto_completo": "RAYOS X PERIAPICAL: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de cable poder, Revisión de conector, Verificación de lámpara, Verificación de tubos."
  },
  {
    "equipo_tipo": "RAYOS X PORTÁTIL",
    "rutina": "Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de membranas, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de conector.",
    "texto_completo": "RAYOS X PORTÁTIL: Prueba funcionamiento inicial, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de membranas, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de conector."
  },
  {
    "equipo_tipo": "REGULADOR DE YUGO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Inspección de válvulas, Verificación de manómetros, Verificación de empaque.",
    "texto_completo": "REGULADOR DE YUGO: Prueba funcionamiento inicial, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de presiones, Inspección de válvulas, Verificación de manómetros, Verificación de empaque."
  },
  {
    "equipo_tipo": "SILLA DE RUEDAS",
    "rutina": "Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Inspección de engranajes, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "SILLA DE RUEDAS: Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Revisión y ajuste  de tornillos, Revisión de correas o poleas, Inspección de engranajes, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "SUCCIONADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión estado de Motor, Lubricación partes móviles, Verificación de rodamientos.",
    "texto_completo": "SUCCIONADOR:  Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de presiones, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras, Revisión estado de Motor, Lubricación partes móviles, Verificación de rodamientos."
  },
  {
    "equipo_tipo": "TANQUE DE PARAFINA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de resistencia, Lubricación partes móviles, Verificación sensor de temperatura, Verificación de resistencia.",
    "texto_completo": "TANQUE DE PARAFINA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificación  de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación de resistencia, Lubricación partes móviles, Verificación sensor de temperatura, Verificación de resistencia."
  },
  {
    "equipo_tipo": "TANQUE HIDROCOLLECTOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Verificación de resistencia, Revisión y ajuste  de tornillos, Verificación de chasis.",
    "texto_completo": "TANQUE HIDROCOLLECTOR: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Verificación de resistencia, Revisión y ajuste  de tornillos, Verificación de chasis."
  },
  {
    "equipo_tipo": "TENS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion electrodos de descarga.",
    "texto_completo": "TENS: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion electrodos de descarga."
  },
  {
    "equipo_tipo": "TENSIOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion de presiones, Verificacion de manometros, Verificacion  de brazalete, Verificacion pera, Revision de estado de mangueras.",
    "texto_completo": "TENSIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion de presiones, Verificacion de manometros, Verificacion  de brazalete, Verificacion pera, Revision de estado de mangueras."
  },
  {
    "equipo_tipo": "TENSIOMETRO DIGITAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de presiones, Verificacion de brazalete, Revision de estado de mangueras.",
    "texto_completo": "TENSIOMETRO DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Ajuste de componentes  generales, Prueba de funcionamiento general, Verificacion  de bases de caucho, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de presiones, Verificacion de brazalete, Revision de estado de mangueras."
  },
  {
    "equipo_tipo": "TERMOHIGROMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion sensor de temperatura, Verificacion de sensor de humedad, Verificacion e inspeccion de cables y conectores.",
    "texto_completo": "TERMOHIGROMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion sensor de temperatura, Verificacion de sensor de humedad, Verificacion e inspeccion de cables y conectores."
  },
  {
    "equipo_tipo": "TERMOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria.",
    "texto_completo": "TERMOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion de bateria."
  },
  {
    "equipo_tipo": "TERMOMETRO CORPORAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.",
    "texto_completo": "TERMOMETRO CORPORAL: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura."
  },
  {
    "equipo_tipo": "TERMOMETRO DIGITAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura.",
    "texto_completo": "TERMOMETRO DIGITAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación sensor de temperatura."
  },
  {
    "equipo_tipo": "ULTRASONIDO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Revisión de Switches, Inspección adaptador de voltaje.",
    "texto_completo": "ULTRASONIDO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Prueba de funcionamiento general, Inspección de componentes, Revisión de Switches, Inspección adaptador de voltaje."
  },
  {
    "equipo_tipo": "UNIDAD ODONTOLOGICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de lampara, Verificacion de bombillos, Verificacion de presiones, Inspeccion de valvulas, Revision de conectores y acoples, Verificacion de eyector, Verificacion de jeringa triple, Verificacion escupidera, Verificacion de reguladores de presion, Verificacion de valvulas reguladoras, Verificacion de valvulas on/off, Verificacion de valvulas cambia vias, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision y ajuste  de tornillos, Lubricacion partes moviles.",
    "texto_completo": "UNIDAD ODONTOLOGICA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspeccion de componentes, Verificacion de cable poder, Revision de Switches, Verificacion de lampara, Verificacion de bombillos, Verificacion de presiones, Inspeccion de valvulas, Revision de conectores y acoples, Verificacion de eyector, Verificacion de jeringa triple, Verificacion escupidera, Verificacion de reguladores de presion, Verificacion de valvulas reguladoras, Verificacion de valvulas on/off, Verificacion de valvulas cambia vias, Verificacion de manometros, Revision de filtros, Revision de estado de mangueras, Revision y ajuste  de tornillos, Lubricacion partes moviles."
  },
  {
    "equipo_tipo": "VENTILADOR MECANICO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Revision de estado de mangueras.",
    "texto_completo": "VENTILADOR MECANICO: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revision de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspeccion de componentes, Inspeccion de tarjetas, Inspeccion de Display, Revision de panel de control, Verificacion  de bateria, Verificacion de cable poder, Revision de conector, Revision de Switches, Verificacion de presiones, Revision de conectores y acoples, Revision de estado de mangueras."
  },
  {
    "equipo_tipo": "VISIÓMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de sistema óptico, Limpieza de lentes, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Lubricación y limpieza partes mecánicas",
    "texto_completo": "VISIÓMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes  generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de sistema óptico, Limpieza de lentes, Verificación de lámpara, Verificación y ajustes de soportes, Limpieza óptica y lentes, Verificación de chasis, Lubricación y limpieza partes mecánicas"
  },
  {
    "equipo_tipo": "FOROPTER",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, revisión de sistem optico, limpieza de lentes, verificación y ajuste de soportes, verificación del prisma, verificación de eje, verificación de mando de bloqueo de inclinación, verificación del tambor de poder, ajuste de inclinación , verificación eje del cilindro, revisión y ajuste de tornillos, verificación y ajuste de soportes, limpieza optica y lentes.",
    "texto_completo": "FOROPTER: Prueba de funcionamiento inicial, limpieza integral externa, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, revisión de sistem optico, limpieza de lentes, verificación y ajuste de soportes, verificación del prisma, verificación de eje, verificación de mando de bloqueo de inclinación, verificación del tambor de poder, ajuste de inclinación , verificación eje del cilindro, revisión y ajuste de tornillos, verificación y ajuste de soportes, limpieza optica y lentes."
  },
  {
    "equipo_tipo": "TONOMETRO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, ajuste de componentes generales, prueba de funcionamiento general, verificación con equipo patrón, chequeo de prisma, lubricación de partes moviles, verificación del cono, verificación del eje de prisma.",
    "texto_completo": "TONOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, ajuste de componentes generales, prueba de funcionamiento general, verificación con equipo patrón, chequeo de prisma, lubricación de partes moviles, verificación del cono, verificación del eje de prisma."
  },
  {
    "equipo_tipo": "OFTALMOSCOPIO INDIRECTO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder o bateria recargable, revisión de conector, revisión de swithce, revisión de sistema optico, limpieza de lentes, verificación de bombillos, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores, verificaicón de filtros, verificación de bombillo.",
    "texto_completo": "OFTALMOSCOPIO INDIRECTO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de cable de poder o bateria recargable, revisión de conector, revisión de swithce, revisión de sistema optico, limpieza de lentes, verificación de bombillos, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores, verificaicón de filtros, verificación de bombillo."
  },
  {
    "equipo_tipo": "LENSOMETRO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, chequeo de oculares, limpieza de lentes, verificación de optica y lentes, revisión de cable de poder, revisión de awitches, verficaci´no de marcadores de ejes e inspección de mira, verificación de bombillo.",
    "texto_completo": "LENSOMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, chequeo de oculares, limpieza de lentes, verificación de optica y lentes, revisión de cable de poder, revisión de awitches, verficaci´no de marcadores de ejes e inspección de mira, verificación de bombillo."
  },
  {
    "equipo_tipo": "BIOMETRO PAQUIMETRO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de componentes, inspección de tarjetas, inspección de display, revisión de panel de control, verificación de cable de poder, revisión de conector, revisión de switches, verificiación y ajuste de soportes, verificaición de chasis, verificación y ajuste de impresora, limpieza y verificación de sonda y footswitch, verificaición del touch, calibración de touch según protocolo del equipo.",
    "texto_completo": "BIOMETRO PAQUIMETRO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de componentes, inspección de tarjetas, inspección de display, revisión de panel de control, verificación de cable de poder, revisión de conector, revisión de switches, verificiación y ajuste de soportes, verificaición de chasis, verificación y ajuste de impresora, limpieza y verificación de sonda y footswitch, verificaición del touch, calibración de touch según protocolo del equipo."
  },
  {
    "equipo_tipo": "LENSOMETRO DIGITAL",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de tarjetas, inspección de display, revisión de panel de control, verificaición del touch.",
    "texto_completo": "LENSOMETRO DIGITAL: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, inspección de tarjetas, inspección de display, revisión de panel de control, verificaición del touch."
  },
  {
    "equipo_tipo": "PROYECTOR DE OPTOTIPOS",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general,, inspección de display, revisión de panel de control, verificación de bombillo, verificación de filtros optotipos, verificación de couler.",
    "texto_completo": "PROYECTOR DE OPTOTIPOS: Prueba de funcionamiento inicial, limpieza integral externa, limpieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general,, inspección de display, revisión de panel de control, verificación de bombillo, verificación de filtros optotipos, verificación de couler."
  },
  {
    "equipo_tipo": "FOTOSFORO",
    "rutina": "Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de bateria recargable, revisión de conector, revisión de swithce, verificación de bombillo, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores.",
    "texto_completo": "FOTOSFORO: Prueba de funcionamiento inicial, limpieza integral externa, limieza integral interna, revisión de accesorios, ajuste de componentes generales, prueba de funcionamiento general, verificación de bateria recargable, revisión de conector, revisión de swithce, verificación de bombillo, verificaición y ajuste de soportes, verificiación e inspección de clabes y conectores."
  },
  {
    "equipo_tipo": "GRUA MARCHA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de conectores y acoples, Revisión de estado de mangueras, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.",
    "texto_completo": "GRUA MARCHA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Revisión de conectores y acoples, Revisión de estado de mangueras, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles."
  },
  {
    "equipo_tipo": "CAMINADORA PLEGABLE",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajuste de soportes, lubricación y limpieza de partes mecánicas.",
    "texto_completo": "CAMINADORA PLEGABLE: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajuste de soportes, lubricación y limpieza de partes mecánicas."
  },
  {
    "equipo_tipo": "CAMINADORA PEGABLE ANTEBRAZOS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "CAMINADORA PEGABLE ANTEBRAZOS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "LAMPARA DIATERMIA INFRARROJA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles; Verificación de bombillos, Verificación e inspección de cables y conectores.",
    "texto_completo": "LAMPARA DIATERMIA INFRARROJA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles; Verificación de bombillos, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "RIFTON TRAM",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "RIFTON TRAM: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "ULTRASONIDO TERAPEUTICO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches; Verificación y ajustes de soportes, Verificación e inspección de cables y conectores.",
    "texto_completo": "ULTRASONIDO TERAPEUTICO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches; Verificación y ajustes de soportes, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "ESTIMULADOR NERVIO PERIANAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.",
    "texto_completo": "ESTIMULADOR NERVIO PERIANAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches."
  },
  {
    "equipo_tipo": "ELECTROESTIMULADOR PORTATIL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Verificación de batería, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.",
    "texto_completo": "ELECTROESTIMULADOR PORTATIL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de Display, Verificación de batería, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "CAMILLA DE BIPESTACION ELECTRICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Verificación e inspección de cables y conectores, Verificación de mesa, control, ascensión y descensión y freno.",
    "texto_completo": "CAMILLA DE BIPESTACION ELECTRICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Inspección de engranajes, Lubricación partes móviles, Verificación de chasis, Verificación e inspección de cables y conectores, Verificación de mesa, control, ascensión y descensión y freno."
  },
  {
    "equipo_tipo": "GRUA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles.",
    "texto_completo": "GRUA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Revisión de Fusibles, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles."
  },
  {
    "equipo_tipo": "MOTOMED",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches; Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "MOTOMED: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches; Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "EJERCITADOR DE PEDAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "EJERCITADOR DE PEDAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "CINTURON VIBRATORIO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas.",
    "texto_completo": "CINTURON VIBRATORIO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión y ajuste de tornillos, Revisión estado de Motor, Revisión de correas o poleas."
  },
  {
    "equipo_tipo": "TRACCION CERVICAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "TRACCION CERVICAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "EJERCITADOR MANOS Y PIES",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "EJERCITADOR MANOS Y PIES: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho; Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "VIBRA MASAJEADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación transductores.",
    "texto_completo": "VIBRA MASAJEADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de mangos, Inspección de componentes, Verificación de cable poder, Revisión de Switches, Verificación transductores."
  },
  {
    "equipo_tipo": "SILLA DE BIPESTACION",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "SILLA DE BIPESTACION: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión de correas o poleas, Lubricación partes móviles, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "ENTRENADOR CEREBRAL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.",
    "texto_completo": "ENTRENADOR CEREBRAL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "BASCULA ELECTRONICA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Verificación de batería.",
    "texto_completo": "BASCULA ELECTRONICA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Verificación de batería."
  },
  {
    "equipo_tipo": "TABLA PROSOPINADORA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis.",
    "texto_completo": "TABLA PROSOPINADORA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos, Verificación de chasis."
  },
  {
    "equipo_tipo": "POLEA DE HOMBROS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "POLEA DE HOMBROS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "RUEDA DE HOMBRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos.",
    "texto_completo": "RUEDA DE HOMBRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Lubricación partes móviles, Verificación de rodamientos."
  },
  {
    "equipo_tipo": "ESCALADOR",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "ESCALADOR: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "EQUIPO DE MAGNETOTERAPIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "EQUIPO DE MAGNETOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Revisión de Fusibles, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "MULTIFUERZA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión y ajuste de tornillos, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas.",
    "texto_completo": "MULTIFUERZA: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Revisión y ajuste de tornillos, Revisión de correas o poleas, Inspección de engranajes, Lubricación partes móviles, Verificación de rodamientos, Verificación y ajustes de soportes, Verificación de chasis, Lubricación y limpieza partes mecánicas."
  },
  {
    "equipo_tipo": "FOTONICA CROMOTERAPIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Verificación y ajustes de soportes, Verificación de chasis.",
    "texto_completo": "FOTONICA CROMOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de Switches, Verificación de lámpara, Verificación de bombillos, Verificación y ajustes de soportes, Verificación de chasis."
  },
  {
    "equipo_tipo": "MESA DE KANABEL",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos.",
    "texto_completo": "MESA DE KANABEL: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Revisión y ajuste de tornillos, Revisión de correas o poleas, Lubricación partes móviles, Verificación de rodamientos."
  },
  {
    "equipo_tipo": "EQUIPO OZONOTERAPIA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras.",
    "texto_completo": "EQUIPO OZONOTERAPIA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de componentes, Inspección de tarjetas, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de manómetros, Revisión de filtros, Revisión de estado de mangueras."
  },
  {
    "equipo_tipo": "REJOYCE",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores.",
    "texto_completo": "REJOYCE: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de tarjetas, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "EQUIPO SOLISTEN",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de Switches.",
    "texto_completo": "EQUIPO SOLISTEN: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general; Inspección de Display, Revisión de panel de control, Verificación de batería, Verificación de cable poder, Revisión de Switches."
  },
  {
    "equipo_tipo": "AUDIOMETRO",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches.",
    "texto_completo": "AUDIOMETRO: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de cable poder, Revisión de conector, Revisión de Switches."
  },
  {
    "equipo_tipo": "EQUIPO TALKS",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.",
    "texto_completo": "EQUIPO TALKS: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches."
  },
  {
    "equipo_tipo": "CABINA SONOAMORTIGUADA",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Inspección y limpieza de bombillo, Verificación e inspección de cables y conectores.",
    "texto_completo": "CABINA SONOAMORTIGUADA: Prueba funcionamiento inicial, Limpieza integral externa, Limpieza integral interna, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Verificación de bases de caucho, Inspección de componentes, Verificación de cable poder, Revisión de conector, Revisión de Switches, Verificación de lámpara, Inspección y limpieza de bombillo, Verificación e inspección de cables y conectores."
  },
  {
    "equipo_tipo": "FORBRAIN",
    "rutina": "Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches.",
    "texto_completo": "FORBRAIN: Prueba funcionamiento inicial, Limpieza integral externa, Revisión de accesorios, Ajuste de componentes generales, Prueba de funcionamiento general, Inspección de componentes, Inspección de Display, Revisión de panel de control, Verificación de batería, Revisión de conector, Revisión de Switches."
  }
]

export const NOMBRES_EQUIPOS_CATALOGO: string[] = [
  "AGITADOR DE  MAZZINI",
  "ALMOHADILLA  TERMICA",
  "ALMOHADILLA ELECTRCIA",
  "AMALGAMADOR",
  "ANALIZADOR  DE  HEMALOGIA",
  "ANALIZADOR  DE  QUIMICA SANQUINEA",
  "ANALIZADOR  HEMATOLOGICO AUTOMATIZADO",
  "ASPIRADOR DE SECRECIONES",
  "AUTOCLAVE",
  "BALANZA  DIGITAL PEDIATRICA",
  "BALANZA  MECANICA PEDIATRICA -",
  "BALANZA  PEDIATRICA",
  "BALANZA DIGITAL",
  "BALANZA DIGITAL PEDIATRICA",
  "BALANZA PEDIATRICA",
  "BASCULA   DIGITAL DE  PISO  ADULTO",
  "BASCULA  DE  PISO  ADULTO",
  "BASCULA  DE PISO  ADULTO",
  "BASCULA  DIGITAL ADULTO",
  "BASCULA  MECANICA",
  "BASCULA  MECANICA  DE PISO  6",
  "BASCULA  MECANICA  DE PISO  7",
  "BASCULA  MECANICA  DE PISO 1",
  "BASCULA  MECANICA  DE PISO 2",
  "BASCULA  MECANICA  DE PISO 3",
  "BASCULA  MECANICA  DE PISO 4",
  "BASCULA  MECANICA  DE PISO 5",
  "BASCULA  MECANICA  DE PISO 8",
  "BASCULA  MECANICA  DE PISO 9",
  "BASCULA DE PISO  ADULTO",
  "BASCULA PEDIATRICA",
  "BAÑO DE  PARAFINA",
  "BAÑO SEROLOGICO",
  "BICICLETA RECUMBENT BILBAO CRANK",
  "CAMILLA",
  "CAMILLA ELETRICA",
  "CAMILLA GINECOLOGICA",
  "CAMINADORA  ELECTRICA",
  "CAVITRON",
  "CENTRIFUGA",
  "CINTA   CEFALICA",
  "CINTA  CEFALICA",
  "CINTA  CEFALICO",
  "CINTA  CEFALLICA",
  "CINTA CEFALICO",
  "CINTA METRICA",
  "CINTA METRICA CEFALICA  2",
  "CINTA METRICA CEFALICA  3",
  "CINTA METRICA CEFALICA  4",
  "COLIMADOR",
  "COLUMNA PORTATUBO",
  "COMPRESOR",
  "CONGELADOR  HORIZONTAL",
  "CONTRA  ANGULO",
  "DIGITALIZADOR",
  "DOPPLER  FETAL",
  "DOPPLER FETAL",
  "DOPPLER FETAL 1",
  "DOPPLER FETAL 2",
  "ELECTRO ESTIMULADOR  - TENS",
  "ELEIPTICA MAGNETICA MANUAL",
  "ENFRIADOR VERTICAL",
  "EQUIPO  DE  ORGANOS",
  "EQUIPO  DE  ORGANOS  DE  LOS  SENTIDOS 1",
  "EQUIPO  DE  ORGANOS  DE  LOS  SENTIDOS 2",
  "EQUIPO  DE  ORGANOS  DE  LOS  SENTIDOS 3",
  "EQUIPO  DE  ORGANOS  DE  PARED",
  "EQUIPO  DE  ORGANOS  PORTATIL",
  "EQUIPO  DE ORGANOS",
  "EQUIPO DE  ORGANOS",
  "EQUIPO DE ORGANOS",
  "EQUIPOS  DE  ORGANOS",
  "EQUIPOS  DE  ORGANOS  DE  PARED",
  "EQUIPOS DE  ORGANOS",
  "EQUIPOS DE  ORGANOS  PORTATIL",
  "Electrocardiografo",
  "FAJA    TERMICA",
  "FONENDOSCOPIO",
  "FONENDOSCOPIO   2 SERVICIOS ( ADULTO -PEDIATRICO) 1",
  "FONENDOSCOPIO   2 SERVICIOS ( ADULTO -PEDIATRICO)2",
  "FONENDOSCOPIO   2 SERVICIOS ( ADULTO -PEDIATRICO)3",
  "FONENDOSCOPIO   2 SERVICIOS ( ADULTO -PEDIATRICO)4",
  "FONENDOSCOPIO  ADULTO 3 ( AZUL PROFUNDO )",
  "FONENDOSCOPIO ADULTO 1 ( AZUL PROFUNDO)",
  "FONENDOSCOPIO ADULTO 2 ( NEGRO )",
  "FONENDOSCOPIO PEDIATRICO  2",
  "FONENDOSCOPIO PEDIATRICO 1",
  "GENERADOR  DE RAYOS X",
  "Glucometro",
  "INFANTOMETRO",
  "INFANTOMETRO EN ACRILICO",
  "LAMPARA  CUELLO  DE  CISNE",
  "LAMPARA  CUELLO DE  CISNE",
  "LAMPARA  DE  PROCEDIMIENTOS",
  "LAMPARA  DE FOTOCURADO",
  "LAMPARA  DE PROCEDIMIENTO",
  "LAMPARA  DE PROCEDIMIENTO DE PARED",
  "LAMPARA  PARA PROCEDIMIENTOS MENORES",
  "LAMPARA CUELLO  DE  CISNE 1",
  "LAMPARA CUELLO  DE  CISNE 2",
  "LAMPARA CUELLO  DE  CISNE 3",
  "LAMPARA CUELLO  DE  CISNE 4",
  "LAMPARA CUELLO  DE  CISNE 5",
  "LAMPARA CUELLO  DE  CISNE 6",
  "LAMPARA CUELLO  DE  CISNE 7",
  "LAMPARA DE  FOTOCURADO PORTATIL",
  "LAMPARA DE  PROCEDIMIENTOS  PORTATIL",
  "LAMPARA DE  RPOCEDIMIENTOS",
  "LINTERNA  MEDICA",
  "MARTILLO  DE  REFLEJOS",
  "MARTILLO DE  REFLEJOS",
  "MARTILLO DE  REFLEJOS 1",
  "MARTILLO DE  REFLEJOS 2",
  "MARTILLO DE  REFLEJOS 3",
  "MARTILLO DE  REFLEJOS 4",
  "MARTILLO DE  REFLEJOS 5",
  "MARTILLO DE  REFLEJOS 6",
  "MARTILLO DE  REFLEJOS 7",
  "MARTILLO DE  REFLEJOS 8",
  "MARTILLO DE REFLEJO",
  "MASAJEADOR",
  "MASAJEADOR  MUSCULAR  PERCUTOR",
  "MASAJEADOR MUSCULAR PERCUTOR",
  "MASAJEDOR FACIAL",
  "MESA RADIOLOGICA",
  "MICROPIPETA",
  "MICROSCOPIO",
  "MONITOR",
  "MONITOR ( TV )",
  "MONITOR ( tv)",
  "MULTIFUERZAS",
  "NEBULIZADOR",
  "NEBULIZADOR  ADULTO - PEDIATRICO",
  "NEBULIZADOR PEDIATRICO",
  "NEGATOSCOPIO",
  "NEGATOSCOPIO PORTATIL",
  "NEVERA VERTICAL",
  "OFTALMOSCOPIO",
  "OTOSCOPIO",
  "OXIMETRO  DE  PULSO",
  "OXIMETRO  DE PULSO",
  "OXIMETRO DE PULSO",
  "PIEZA  DE  ALTA",
  "PIEZA  DE  BAJA",
  "PIEZA  DE ALTA",
  "PRUEBA",
  "PULSOXIMETRO 1",
  "PULSOXIMETRO 10",
  "PULSOXIMETRO 2",
  "PULSOXIMETRO 3",
  "PULSOXIMETRO 4",
  "PULSOXIMETRO 5",
  "PULSOXIMETRO 6",
  "PULSOXIMETRO 7",
  "PULSOXIMETRO 8",
  "PULSOXIMETRO 9",
  "PUNTA RECTA",
  "REFRIGERADOR VERTICAL",
  "SISTEMA  AUTOMATIZADO ELISA",
  "SOPORTE  DE  BUCKY VERTICAL",
  "SPINNING",
  "TALLIMETRO",
  "TALLIMETRO   DE   MADERA",
  "TALLIMETRO   DE  MADERA",
  "TALLIMETRO   DE MADERA",
  "TALLIMETRO   PORTATIL",
  "TALLIMETRO  DE  MADERA",
  "TALLIMETRO  DE  PARED",
  "TALLIMETRO  DE PARED",
  "TALLIMETRO  MADERA",
  "TELEVISOR",
  "TEMOHIGROMETRO",
  "TENSIOMETRO   MANUAL",
  "TENSIOMETRO   MANUAL PEDIATRICO",
  "TENSIOMETRO  DE PARED  CON ESPIRAL 1",
  "TENSIOMETRO  DE PARED  CON ESPIRAL 2",
  "TENSIOMETRO  DE PARED  CON ESPIRAL 3",
  "TENSIOMETRO  DE PARED  CON ESPIRAL 4",
  "TENSIOMETRO  DIGITAL DE MUEÑCA",
  "TENSIOMETRO  MANUAL",
  "TENSIOMETRO  MANUAL  ADULTO 1",
  "TENSIOMETRO  MANUAL  ADULTO 2",
  "TENSIOMETRO  MANUAL  ADULTO 3",
  "TENSIOMETRO  PEDIATRICO - NEONATAL  DE  ADENOIDE 1",
  "TENSIOMETRO  PEDIATRICO - NEONATAL  DE  ADENOIDE 2",
  "TENSIOMETRO DE  PARED",
  "TENSIOMETRO DIGITAL",
  "TENSIOMETRO MANUAL",
  "TERMOHIGROMETRO",
  "TERMOHIGROMETRO DIGITAL",
  "TERMOMETRO  CLINICO",
  "TERMOMETRO  CLINICO DIGITAL",
  "TERMOMETRO  DIGITAL  CLINICO 1",
  "TERMOMETRO  DIGITAL  CLINICO 2",
  "TERMOMETRO  DIGITAL  CLINICO 3",
  "TERMOMETRO  DIGITAL  CLINICO 4",
  "TERMOMETRO  DIGITAL  CLINICO 5",
  "TERMOMETRO  DIGITAL  CLINICO 6",
  "TERMOMETRO  DIGITAL  CLINICO 7",
  "TERMOMETRO  DIGITAL  EXTERNO",
  "TERMOMETRO  DIGITAL DE NEVERA",
  "TERMOMETRO CLINICO",
  "TERMOMETRO INFRARROJO",
  "TERMOMETRO INFRARROJO 1",
  "TERMOMETRO INFRARROJO 2",
  "TORNIQUETE  1",
  "TORNIQUETE  2",
  "TORNIQUETE  3",
  "TUBO  RX",
  "Termómetro corporal",
  "ULTRASONIDO",
  "UNIDAD  DE  ODONTOLOGIA",
  "UNIDAD ODONTOLOGICA"
]
