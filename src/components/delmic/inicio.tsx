import React, { useEffect, useMemo, useRef, useState } from "react";

const BASE_URL = import.meta.env.BASE_URL;

export type SeccionActivaInicio =
  | "inicio"
  | "avance-1"
  | "avance-2"
  | "avance-3"
  | "avance-4"
  | "sistema-gestion";

export type ModuloSistemaGestion =
  | "general"
  | "recepcion"
  | "deposito"
  | "produccion"
  | "merma"
  | "ventas"
  | "reporte";

export interface TarjetaEstructura {
  id: SeccionActivaInicio;
  titulo: string;
  frase: string;
  subtitulo: string;
  fotoInstagram: string;
  destacada?: boolean;
}

export interface OrigenRetorno {
  seccionOrigen: SeccionActivaInicio;
  temaOrigenId: string | null;
  moduloSistema: ModuloSistemaGestion;
}

export interface InicioProps {
  seccionInicial?: SeccionActivaInicio;
  moduloSistemaInicial?: ModuloSistemaGestion;
  temaInicialId?: string | null;
  origenExterno?: OrigenRetorno | null;
  onSeleccionarSeccion?: (
    seccion: SeccionActivaInicio,
    modulo?: ModuloSistemaGestion,
    origen?: OrigenRetorno | null
  ) => void;
  rutaVideoPortada?: string;
  rutaLogoDelmic?: string;
  fotosAvances?: Partial<Record<SeccionActivaInicio, string>>;
  espaciosImagenes?: Record<string, string | undefined>;
  integrantes?: string[];
  profesores?: string[];
  renderContenidoDetalle?: (
    seccion: SeccionActivaInicio,
    modulo?: ModuloSistemaGestion
  ) => React.ReactNode;
}

export interface BloqueTema {
  subtitulo: string;
  soloImagen?: boolean;
  imagenKey?: string;
  labelImagen?: string;
  parrafos?: string[];
  items?: { etiqueta?: string; texto: string; lineas?: string[] }[];
  tabla?: { encabezados: string[]; filas: string[][] };
  prototipoEnlace?: {
    textoBoton: string;
    modulo: ModuloSistemaGestion;
    hashDestino: string;
  };
  seccionInternaGantt?: boolean;
  accesoRapidoGantt?: boolean;
}

export interface TemaIndice {
  id: string;
  codigo: string;
  titulo: string;
  resumen: string;
  bloques: BloqueTema[];
}

interface ResultadoBusqueda {
  id: string;
  seccion: SeccionActivaInicio;
  seccionTitulo: string;
  temaId: string | null;
  codigo: string;
  titulo: string;
  extracto: string;
}

interface ImagenModalData {
  src: string;
  titulo: string;
}

type AvanceKey = "avance-1" | "avance-2" | "avance-3" | "avance-4";
type FaseHero = "institucional" | "descripcion" | "limpio";

type EstadoGantt = "Completado" | "En curso" | "Pendiente";
type TipoFilaGantt = "proyecto" | "etapa" | "tarea";

interface FilaGanttData {
  tipo: TipoFilaGantt;
  etapaGrupo: "1" | "2" | "3" | "0";
  actividad: string;
  inicio: string;
  fin: string;
  duracion: string;
  estado: EstadoGantt;
  semInicio: number;
  semFin: number;
}

const INFO_MODULOS_SISTEMA: Record<
  ModuloSistemaGestion,
  {
    codigoCU: string;
    titulo: string;
    subtitulo: string;
    actorPrincipal: string;
    reglasClave: string[];
    pasosOperativos: string[];
    resumenStock: { etiqueta: string; valor: string }[];
  }
> = {
  general: {
    codigoCU: "SGA DELMIC",
    titulo: "Sistema de Control de Stock y Ventas",
    subtitulo: "Panel general de módulos operativos del fraccionamiento de azúcar",
    actorPrincipal: "Operarios, Supervisor, Finanzas y Gerencia General",
    reglasClave: [
      "RN-01: Alerta automática ante stock mínimo definido.",
      "RN-02: Despacho por lote y fecha de envasado (FIFO).",
      "RN-03: Baja por avería o barrido con autorización de Supervisor (legajo + PIN).",
      "RN-04: Prohibición de stock negativo en producción, bajas y ventas.",
    ],
    pasosOperativos: [
      "1. Recepción de bolsas de 50 kg del ingenio y registro de remito.",
      "2. Asignación de ubicación en depósito y emisión de comprobante interno.",
      "3. Fraccionamiento por turno en bolsas de 1 kg y armado de fardos de 10 kg.",
      "4. Registro de merma/barrido con PIN de Supervisor o venta de fardos.",
    ],
    resumenStock: [
      { etiqueta: "Materia Prima (50 kg)", valor: "Lotes activos en depósito" },
      { etiqueta: "Producto Terminado (10 kg)", valor: "Fardos (10 x 1 kg) listos" },
      { etiqueta: "Merma / Barrido", valor: "Control por turno y lote" },
    ],
  },
  recepcion: {
    codigoCU: "CU-01",
    titulo: "Recepción de Materia Prima (Bolsas de 50 kg)",
    subtitulo: "Validación de remito de ingenio, alta de lote de origen y suma al stock bruto",
    actorPrincipal: "Operario de Depósito",
    reglasClave: [
      "RN-01: Verifica nivel mínimo de stock de bolsas de 50 kg.",
      "RN-04: Cantidades ingresadas deben ser mayores a cero y válidas.",
      "El nuevo lote queda en estado 'Pendiente de Ubicación' hasta asignar sector en depósito.",
    ],
    pasosOperativos: [
      "1. Seleccionar 'Registrar Recepción de Materia Prima'.",
      "2. Ingresar N° de remito, fecha y proveedor (Ingenio) sin duplicados.",
      "3. Cargar cantidad de bolsas de 50 kg y N° de lote de origen.",
      "4. Confirmar recepción: registra remito, crea lote y suma al stock de materia prima.",
    ],
    resumenStock: [
      { etiqueta: "Presentación ingresada", valor: "Bolsas de 50 kg (granel de ingenio)" },
      { etiqueta: "Estado inicial del lote", valor: "Pendiente de Ubicación" },
      { etiqueta: "Impacto en inventario", valor: "Suma +bolsas al Stock de Materia Prima" },
    ],
  },
  deposito: {
    codigoCU: "CU-02",
    titulo: "Depósito, Ubicación de Lotes y Alcance de Almacén",
    subtitulo: "Asignación física de pallets/lotes en sectores del depósito y comprobante interno",
    actorPrincipal: "Operario de Depósito / Autoelevador 'Sampi'",
    reglasClave: [
      "RN-02: Trazabilidad por número de lote y fecha para despacho FIFO.",
      "RN-04: Validación de capacidad disponible en el sector o depósito elegido.",
      "Alcance: abarca ingreso de bolsas de 50 kg y resguardo de fardos de 10 kg dentro de la planta.",
    ],
    pasosOperativos: [
      "1. Listar lotes en estado 'Pendiente de Ubicación'.",
      "2. Seleccionar el lote a trasladar con el autoelevador 'Sampi'.",
      "3. Elegir depósito, sector y pasillo con capacidad libre.",
      "4. Confirmar asignación: el lote pasa a 'Almacenado' y se emite comprobante interno.",
    ],
    resumenStock: [
      { etiqueta: "Estado tras asignar", valor: "Almacenado" },
      { etiqueta: "Equipo de traslado", valor: "Autoelevador 'Sampi' y palets" },
      { etiqueta: "Respaldo emitido", valor: "Comprobante Interno de Recepción" },
    ],
  },
  produccion: {
    codigoCU: "CU-03",
    titulo: "Fraccionamiento y Producción de Fardos de 10 kg",
    subtitulo: "Registro por turno, tolva de 50 kg, bolsas de 1 kg y armado de fardos de 10 kg",
    actorPrincipal: "Operario de Producción",
    reglasClave: [
      "RN-04: No permite volcar más bolsas de 50 kg que el stock disponible del lote.",
      "RN-05: Registra fecha, turno, N° de lote, cantidad y presentación.",
      "Si hay rotura o diferencia respecto al rendimiento teórico, enlaza con CU-04 (Merma).",
    ],
    pasosOperativos: [
      "1. Seleccionar fecha, turno y código del lote de materia prima (50 kg).",
      "2. Ingresar bolsas volcadas en tolva y verificar disponibilidad del lote.",
      "3. Cargar fardos de 10 kg (10 bolsas de 1 kg c/u) armados en el turno.",
      "4. Guardar: descuenta bolsas de 50 kg, suma fardos de 10 kg y emite planilla del turno.",
    ],
    resumenStock: [
      { etiqueta: "Consumo", valor: "Descuenta bolsas de 50 kg del lote" },
      { etiqueta: "Producción", valor: "Fardos de 10 kg (10 x 1 kg)" },
      { etiqueta: "Trazabilidad", valor: "N° de lote + fecha + turno" },
    ],
  },
  merma: {
    codigoCU: "CU-04",
    titulo: "Baja por Avería o Merma (Barrido)",
    subtitulo: "Registro de rotura, humedad, contaminación o barrido con autorización de Supervisor",
    actorPrincipal: "Operario de Producción + Supervisor (legajo y PIN)",
    reglasClave: [
      "RN-03: Requiere autorización obligatoria del Supervisor mediante legajo y PIN.",
      "RN-04: La cantidad en kg a dar de baja no puede superar el stock del lote afectado.",
      "Motivos contemplados: Rotura, Humedad, Contaminación o Barrido.",
    ],
    pasosOperativos: [
      "1. Seleccionar el lote afectado (materia prima de 50 kg o producto terminado de 10 kg).",
      "2. Indicar motivo (rotura, humedad, contaminación o barrido) y cantidad en kg.",
      "3. Validar disponibilidad de stock en el lote.",
      "4. Solicitar legajo y PIN del Supervisor: descuenta del stock y emite comprobante de baja.",
    ],
    resumenStock: [
      { etiqueta: "Motivos", valor: "Rotura · Humedad · Contaminación · Barrido" },
      { etiqueta: "Control de seguridad", valor: "Legajo + PIN de Supervisor" },
      { etiqueta: "Impacto", valor: "Descuenta stock sin permitir negativos" },
    ],
  },
  ventas: {
    codigoCU: "CU-05",
    titulo: "Venta de Fardos de 10 kg y Control de Stock",
    subtitulo: "Registro de venta a clientes, validación de existencias y descuento automático",
    actorPrincipal: "Personal de Finanzas / Cliente",
    reglasClave: [
      "RN-02: Seguimiento de lotes y fechas de envasado.",
      "RN-04: Impide vender más fardos de 10 kg que el stock disponible en depósito.",
      "Calcula importe total, asienta ingreso económico y descuenta fardos automáticamente.",
    ],
    pasosOperativos: [
      "1. Iniciar registro de venta y seleccionar o cargar datos del cliente.",
      "2. Ingresar cantidad de fardos de 10 kg solicitados y forma de pago.",
      "3. Validar stock disponible en depósito (RN-04).",
      "4. Confirmar venta: calcula total, descuenta fardos y emite comprobante de venta.",
    ],
    resumenStock: [
      { etiqueta: "Unidad comercial", valor: "Fardos de 10 kg (bolsas de 1 kg)" },
      { etiqueta: "Validación", valor: "Cantidad solicitada menor o igual a stock" },
      { etiqueta: "Salida contable", valor: "Comprobante de venta + descuento real" },
    ],
  },
  reporte: {
    codigoCU: "CU-06",
    titulo: "Reporte Estratégico Unificado",
    subtitulo: "Consolidación en tiempo real de Materia Prima, Producto Terminado, Mermas y Ventas",
    actorPrincipal: "Gerente General",
    reglasClave: [
      "Valida rango de fechas (período desde/hasta) y existencia de movimientos.",
      "Unifica stock actual de bolsas de 50 kg, fardos de 10 kg, kg de baja/merma y ventas.",
      "Permite emisión en pantalla, impresión o exportación para toma de decisiones.",
    ],
    pasosOperativos: [
      "1. Seleccionar rango de fechas y bloques a consultar (MP, PT, Mermas, Ventas).",
      "2. Validar que existan registros en el período indicado.",
      "3. Consolidar existencias, producción, bajas y montos comerciales en tiempo real.",
      "4. Visualizar, imprimir o exportar el reporte estratégico.",
    ],
    resumenStock: [
      { etiqueta: "Indicadores", valor: "MP (50 kg) · PT (10 kg) · Mermas · Ventas" },
      { etiqueta: "Perfil", valor: "Gerente General" },
      { etiqueta: "Formato", valor: "Pantalla / Impresión / Exportación" },
    ],
  },
};

const FRASES_TITULO_CARRUSEL: string[] = [
  "Fraccionadora de Azúcar",
  "Tradición y Pureza Tucumana",
  "Calidad en Cada Fardo",
  "Del Legado al Control Digital",
];

const SEMANAS_GANTT: string[] = [
  "Sem 1 (08/06)",
  "Sem 2 (15/06)",
  "Sem 3 (22/06)",
  "Sem 4 (29/06)",
  "Sem 5 (06/07)",
  "Sem 6 (13/07)",
  "Sem 7 (20/07)",
  "Sem 8 (27/07)",
  "Sem 9 (03/08)",
  "Sem 10 (10/08)",
  "Sem 11 (17/08)",
  "Sem 12 (24/08)",
  "Sem 13 (31/08)",
  "Sem 14 (07/09)",
  "Sem 15 (14/09)",
  "Sem 16 (21/09)",
  "Sem 17 (28/09)",
  "Sem 18 (05/10)",
  "Sem 19 (12/10)",
  "Sem 20 (19/10)",
  "Sem 21 (26/10)",
  "Sem 22 (02/11)",
  "Sem 23 (09/11)",
  "Sem 24 (16/11)",
  "Sem 25 (23/11)",
  "Sem 26 (30/11)",
];

const FILAS_GANTT_DELMIC: FilaGanttData[] = [
  {
    tipo: "proyecto",
    etapaGrupo: "0",
    actividad: "Sistema de Gestión Logística y Distribución de Delmic Azúcar",
    inicio: "08/06/26",
    fin: "02/12/26",
    duracion: "178 días",
    estado: "Completado",
    semInicio: 1,
    semFin: 26,
  },
  {
    tipo: "etapa",
    etapaGrupo: "1",
    actividad: "1. Inicio de proyecto",
    inicio: "08/06/26",
    fin: "26/06/26",
    duracion: "19 días",
    estado: "Completado",
    semInicio: 1,
    semFin: 3,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Entrevista y relevamiento de información",
    inicio: "08/06/26",
    fin: "08/06/26",
    duracion: "1 día",
    estado: "Completado",
    semInicio: 1,
    semFin: 1,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Elaboración del documento de la empresa",
    inicio: "09/06/26",
    fin: "10/06/26",
    duracion: "2 días",
    estado: "Completado",
    semInicio: 1,
    semFin: 1,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Elaboración del documento de visión",
    inicio: "11/06/26",
    fin: "11/06/26",
    duracion: "1 día",
    estado: "Completado",
    semInicio: 1,
    semFin: 1,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Elaboración de la especificación complementaria",
    inicio: "12/06/26",
    fin: "15/06/26",
    duracion: "4 días",
    estado: "Completado",
    semInicio: 1,
    semFin: 2,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Identificación de requerimientos y reglas de negocio",
    inicio: "16/06/26",
    fin: "16/06/26",
    duracion: "1 día",
    estado: "Completado",
    semInicio: 2,
    semFin: 2,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Desarrollo de los casos de uso",
    inicio: "17/06/26",
    fin: "19/06/26",
    duracion: "3 días",
    estado: "Completado",
    semInicio: 2,
    semFin: 2,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Elaboración del modelo de dominio y diagramas de secuencia del sistema",
    inicio: "22/06/26",
    fin: "24/06/26",
    duracion: "3 días",
    estado: "Completado",
    semInicio: 3,
    semFin: 3,
  },
  {
    tipo: "tarea",
    etapaGrupo: "1",
    actividad: "• Contratos de operación y modelos de análisis",
    inicio: "25/06/26",
    fin: "26/06/26",
    duracion: "2 días",
    estado: "Completado",
    semInicio: 3,
    semFin: 3,
  },
  {
    tipo: "etapa",
    etapaGrupo: "2",
    actividad: "2. Desarrollo e Implementación",
    inicio: "29/06/26",
    fin: "21/08/26",
    duracion: "54 días",
    estado: "Completado",
    semInicio: 4,
    semFin: 11,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Definición de la arquitectura del sistema (pensamiento y diseño de creación de prototipo)",
    inicio: "29/06/26",
    fin: "02/07/26",
    duracion: "4 días",
    estado: "Completado",
    semInicio: 4,
    semFin: 4,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Diseño e implementación de la base de datos",
    inicio: "03/07/26",
    fin: "09/07/26",
    duracion: "7 días",
    estado: "Completado",
    semInicio: 4,
    semFin: 5,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Diseño de las interfaces gráficas",
    inicio: "10/07/26",
    fin: "17/07/26",
    duracion: "8 días",
    estado: "Completado",
    semInicio: 5,
    semFin: 6,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Desarrollo del módulo de logística y remitos",
    inicio: "20/07/26",
    fin: "27/07/26",
    duracion: "8 días",
    estado: "Completado",
    semInicio: 7,
    semFin: 8,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Desarrollo del módulo de control y carga de mercadería",
    inicio: "28/07/26",
    fin: "04/08/26",
    duracion: "8 días",
    estado: "Completado",
    semInicio: 8,
    semFin: 9,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Desarrollo del módulo de entregas y cobros",
    inicio: "05/08/26",
    fin: "10/08/26",
    duracion: "6 días",
    estado: "Completado",
    semInicio: 9,
    semFin: 10,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Desarrollo del módulo de administración y cuentas corrientes",
    inicio: "11/08/26",
    fin: "17/08/26",
    duracion: "7 días",
    estado: "Completado",
    semInicio: 10,
    semFin: 11,
  },
  {
    tipo: "tarea",
    etapaGrupo: "2",
    actividad: "• Integración de los modelos del sistema",
    inicio: "18/08/26",
    fin: "21/08/26",
    duracion: "4 días",
    estado: "Completado",
    semInicio: 11,
    semFin: 11,
  },
  {
    tipo: "etapa",
    etapaGrupo: "3",
    actividad: "3. Comprobación y finalización del proyecto",
    inicio: "24/08/26",
    fin: "02/12/26",
    duracion: "101 días",
    estado: "En curso",
    semInicio: 12,
    semFin: 26,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Pruebas funcionales y validación de reglas de negocios",
    inicio: "24/08/26",
    fin: "28/08/26",
    duracion: "5 días",
    estado: "Completado",
    semInicio: 12,
    semFin: 12,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Corrección de errores detectados",
    inicio: "31/08/26",
    fin: "04/09/26",
    duracion: "5 días",
    estado: "Completado",
    semInicio: 13,
    semFin: 13,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Instalación y configuración del sistema",
    inicio: "07/09/26",
    fin: "11/09/26",
    duracion: "5 días",
    estado: "Completado",
    semInicio: 14,
    semFin: 14,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Capacitación de los usuarios",
    inicio: "14/09/26",
    fin: "18/09/26",
    duracion: "5 días",
    estado: "Completado",
    semInicio: 15,
    semFin: 15,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Puesta en funcionamiento del sistema",
    inicio: "21/09/26",
    fin: "25/09/26",
    duracion: "5 días",
    estado: "Completado",
    semInicio: 16,
    semFin: 16,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Evaluación final y entrega de proyecto",
    inicio: "28/09/26",
    fin: "28/09/26",
    duracion: "1 día",
    estado: "Completado",
    semInicio: 17,
    semFin: 17,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Revisión y correcciones previas (Avance 4 - Informe de Viabilidad y Glosario)",
    inicio: "29/09/26",
    fin: "25/11/26",
    duracion: "58 días",
    estado: "En curso",
    semInicio: 17,
    semFin: 25,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Presentación final del TFI corregido (fecha límite 30/11)",
    inicio: "26/11/26",
    fin: "30/11/26",
    duracion: "5 días",
    estado: "Pendiente",
    semInicio: 25,
    semFin: 26,
  },
  {
    tipo: "tarea",
    etapaGrupo: "3",
    actividad: "• Defensa del TFI",
    inicio: "02/12/26",
    fin: "02/12/26",
    duracion: "1 día",
    estado: "Pendiente",
    semInicio: 26,
    semFin: 26,
  },
];

// Nombres alineados con los archivos en public/fotos/
const ESPACIOS_IMAGENES_POR_DEFECTO: Record<string, string> = {
  "a1-2-1-contexto": `${BASE_URL}fotos/2-1-contexto.png`,
  "a1-3-1-organigrama": `${BASE_URL}fotos/3-1-organigrama.png`,
  "a1-4-bpd": `${BASE_URL}fotos/4-bpd.png`,
  "a2-6-5-figura2": `${BASE_URL}fotos/6-5-figura2.png`,
  "a2-7-4-figura3": `${BASE_URL}fotos/bpdDominioInteres.png`,
  "a3-diagrama-cu-img": `${BASE_URL}fotos/diagramaCU.png`,
  "a3-dominio-img": `${BASE_URL}fotos/modeloDominio.png`,
  "a3-dss-cu1": `${BASE_URL}fotos/dssCU1.png`,
  "a3-dss-cu2": `${BASE_URL}fotos/dssCU2.png`,
  "a3-dss-cu3": `${BASE_URL}fotos/cssCU3.png`,
  "a3-dss-cu4": `${BASE_URL}fotos/dssCU4.png`,
  "a3-dss-cu5": `${BASE_URL}fotos/dssCU5.png`,
  "a3-dss-cu6": `${BASE_URL}fotos/dssCU6.png`,
  "a3-estados-mp": `${BASE_URL}fotos/Destado1.png`,
  "a3-estados-pt": `${BASE_URL}fotos/Destado2.png`,
  "a3-estados-venta": `${BASE_URL}fotos/Destado3.png`,
  "a3-estados-reporte": `${BASE_URL}fotos/Destado4.png`,
  "a3-analisis-cu1": `${BASE_URL}fotos/MA1.png`,
  "a3-analisis-cu2": `${BASE_URL}fotos/MA2.png`,
  "a3-analisis-cu3": `${BASE_URL}fotos/MA3.png`,
  "a3-analisis-cu4": `${BASE_URL}fotos/MA4.png`,
  "a3-analisis-cu5": `${BASE_URL}fotos/MA5.png`,
  "a3-analisis-cu6": `${BASE_URL}fotos/MA6.png`,
  "foto-equipo": `${BASE_URL}fotos/equipo.jpg`,
  "foto-equipo-2": `${BASE_URL}fotos/fotoequipo2.jpg`,
  "foto-establecimiento": `${BASE_URL}fotos/edificio.jpg`,
  "foto-establecimiento-2": `${BASE_URL}fotos/fotolocal2.jpg`,
  "foto-proceso": `${BASE_URL}fotos/deposito.jpg`,
  "foto-proceso-2": `${BASE_URL}fotos/fotoproceso2.jpg`,
};

const TARJETAS_TFI: TarjetaEstructura[] = [
  {
    id: "avance-1",
    titulo: "AVANCE 1",
    frase: "“Honramos el legado del campo con procesos claros desde el origen.”",
    subtitulo: "Empresa, alcance, organigrama, BPD y relevamiento",
    fotoInstagram: `${BASE_URL}fotos/ig-avance-1.jpg`,
  },
  {
    id: "avance-2",
    titulo: "AVANCE 2",
    frase: "“Ordenamos la información para que cada decisión sea segura.”",
    subtitulo: "Documento Visión (v1.0) y Especificación Complementaria",
    fotoInstagram: `${BASE_URL}fotos/ig-avance-2.jpg`,
  },
  {
    id: "avance-3",
    titulo: "AVANCE 3",
    frase: "“Modelamos cada operación real de planta, depósito y ventas.”",
    subtitulo: "Casos de Uso, Dominio, DSS, Contratos, Estados y BCE",
    fotoInstagram: `${BASE_URL}fotos/ig-avance-3.jpg`,
  },
  {
    id: "avance-4",
    titulo: "AVANCE 4",
    frase: "“Viabilidad, planificación y cierre listo para dar el salto.”",
    subtitulo: "Viabilidad, riesgos, Gantt, glosario, conclusión y anexos",
    fotoInstagram: `${BASE_URL}fotos/ig-avance-4.jpg`,
  },
  {
    id: "sistema-gestion",
    titulo: "VER SISTEMA DE GESTIÓN",
    frase: "“Control de stock y ventas en tiempo real para Delmic Azúcar.”",
    subtitulo: "Entrar al Sistema de Control de Stock y Ventas",
    fotoInstagram: `${BASE_URL}fotos/ig-sistema.jpg`,
    destacada: true,
  },
];

const DESCRIPCION_HERO =
  "Nacida en Concepción, Tucumán, del legado de Delfín y Micaela, Delmic Azúcar honra sus raíces fraccionando con dedicación y reúne en un solo espacio su historia, su proceso productivo y su gestión moderna.";

const ETIQUETA_FRACCIONADORA = "Fraccionadora de Azúcar Delmic";
const SEG_FIN_INSTITUCIONAL = 12;
const SEG_CIERRE_LIMPIO = 4.5;

const esKeyAvance = (s: SeccionActivaInicio): s is AvanceKey => s.startsWith("avance-");

const esImagenPorExtension = (ruta: string): boolean =>
  /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(ruta);

const normalizarTexto = (texto: string): string =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const INDICES_TFI: Record<AvanceKey, TemaIndice[]> = {
  "avance-1": [
    {
      id: "a1-1",
      codigo: "1",
      titulo: "Documento de la Empresa",
      resumen:
        "1.1. Introducción e Historia de la Organización; 1.2. Misión; 1.3. Visión; 1.4. Objetivos y Valores.",
      bloques: [
        {
          subtitulo: "1.1. Introducción e Historia de la Organización",
          parrafos: [
            'La empresa Delmic Azúcar es una fraccionadora de azúcar que nace con un profundo significado sentimental. Su nombre proviene de la combinación de los nombres de los abuelos del dueño: "Del" por Delfín y "Mic" por Micaela, ambos agricultores. De esta manera, la empresa busca honrar y mantener presente su legado y trabajo en el campo.',
            'El propósito principal de la empresa es realizar procesos de fraccionamiento y distribución de azúcar bajo su propia marca "Delmic", con la visión a futuro de expandir su producto a todo el país. Actualmente, la empresa se encuentra en una etapa de crecimiento progresivo, aumentando su base de clientes y optimizando su producción.',
          ],
        },
        {
          subtitulo: "1.2. Misión",
          parrafos: [
            "Si bien la misión no se encuentra formalmente documentada por escrito, la filosofía de la organización se basa en realizar procesos de fraccionamiento y distribución de azúcar de alta calidad, con una excelente presentación y un precio competitivo, buscando brindar siempre un buen trato comercial y satisfacción a sus clientes.",
          ],
        },
        {
          subtitulo: "1.3. Visión",
          parrafos: [
            "La visión de la empresa es crecer de manera sostenida, atrayendo nuevos clientes para poder aumentar la producción, automatizar los procesos con nueva maquinaria y reducir la mano de obra operativa, con el objetivo de expandir su presencia comercial a nivel nacional en los próximos años.",
          ],
        },
        {
          subtitulo: "1.4. Objetivos y Valores",
          parrafos: [
            "Objetivos de producción para el año en curso: Trabajar al 100% de su capacidad con las 2 máquinas fraccionadoras que poseen actualmente. Aumentar la base de clientes y las ventas para poder adquirir nuevas máquinas al año siguiente. Modernizar los procesos internos, priorizando la automatización y la implementación de sistemas con inteligencia artificial para ganar eficiencia.",
          ],
          tabla: {
            encabezados: ["Valores y Principios Organizacionales"],
            filas: [
              ["• Calidad: Entregar productos con la mejor calidad de azúcar posible."],
              ["• Presentación: Cuidar el packaging y la imagen del producto."],
              ["• Precio competitivo: Ofrecer un costo justo en el mercado."],
              ["• Buen trato comercial: Mantener una excelente relación con clientes y proveedores."],
            ],
          },
        },
      ],
    },
    {
      id: "a1-2",
      codigo: "2",
      titulo: "Límite y Alcance del Sistema de Estudio",
      resumen:
        "2.1. Contexto y Entorno del Sistema (con espacio de imagen 2.1); 2.2. Alcance del Sistema de Gestión de Delmic Azúcar; 2.3. Procesos que Quedan Fuera del Alcance.",
      bloques: [
        {
          subtitulo: "2.1. Contexto y Entorno del Sistema",
          parrafos: [
            "El sistema de información abarca los módulos internos de Administración Financiera, Producción (Fraccionamiento), Depósito e Inventario, Recepción de Insumos y Registro de Mermas, interactuando con las entidades externas: Ministerio de Agricultura (Ingenio / Proveedor), Trabajadores (Cosechadores), Clientes Especiales (Venta de barrido) y Mercado (Compradores de fardos).",
          ],
          imagenKey: "a1-2-1-contexto",
          labelImagen: "Imagen 2.1: Contexto y Entorno del Sistema",
        },
        {
          subtitulo: "2.2. Alcance del Sistema de Gestión de Delmic Azúcar",
          parrafos: [
            "El proceso inicia cuando la empresa recibe las bolsas de azúcar a granel (50 kg) por parte del ingenio y finaliza cuando se registra la venta y salida de los fardos fraccionados (10 kg) al cliente, actualizando el inventario correspondiente. Durante este proceso intervienen los operarios de producción, el encargado de la máquina fraccionadora, el área de depósito y la administración financiera. El sistema permite registrar el ingreso de materia prima, contabilizar la producción diaria por turnos, gestionar la merma (barrido) para su venta a terceros y mantener actualizado el stock mediante la resta de las ventas realizadas.",
          ],
          tabla: {
            encabezados: ["Delimitación Operativa (Desde - Hasta) y Límite del Sistema"],
            filas: [
              [
                "• Inicio (Desde): Comienza en el momento en que el sistema registra el ingreso formal de las bolsas de 50 kg provenientes del ingenio al depósito de la empresa.",
              ],
              [
                "• Fin (Hasta): Concluye una vez que se arma el fardo de 10 kg, se almacena en el depósito / concreta la distribución al cliente y el área de administración asienta la actualización en el inventario.",
              ],
              [
                "• Límite del Sistema: Abarca todos los procesos internos que ocurren dentro de la fraccionadora Delmic Azúcar, desde la recepción de la materia prima (bolsas de 50 kg) hasta el almacenamiento del producto terminado (fardos de 10 kg con bolsas de 1 kg) listo para su despacho.",
              ],
            ],
          },
        },
        {
          subtitulo: "2.3. Procesos que Quedan Fuera del Alcance",
          items: [
            {
              texto:
                "El proceso previo de cosecha, recolección y transporte de la caña de azúcar hacia el ingenio.",
            },
            {
              texto:
                "La fabricación industrial del azúcar y su empaquetado inicial en bolsas de 50 kg.",
            },
            {
              texto:
                "Los controles de calidad y humedad realizados externamente por el ingenio.",
            },
            {
              texto:
                "La venta externa del azúcar de barrido (mermas) a cuidadores de abejas y la distribución final que realiza el cliente hacia los consumidores.",
            },
          ],
        },
      ],
    },
    {
      id: "a1-3",
      codigo: "3",
      titulo: "Estructura Organizacional: Organigrama y Roles",
      resumen:
        "3.1. Organigrama de Delmic Azúcar (organigrama) y 3.2. Detalle de Niveles y Roles (recuadro).",
      bloques: [
        {
          subtitulo: "3.1. Organigrama de Delmic Azúcar",
          imagenKey: "a1-3-1-organigrama",
          labelImagen: "3.1. Organigrama de Delmic Azúcar",
        },
        {
          subtitulo: "3.2. Detalle de Niveles y Roles",
          tabla: {
            encabezados: ["Nivel Jerárquico", "Descripción y Responsabilidades"],
            filas: [
              [
                "Jefe / Propietario (Mauro González) y Gerencia",
                "El Jefe (Mauro González) es el dueño de la empresa; toma las decisiones finales sobre las compras de insumos a ingenios y supervisa el estado general de la producción y distribución. Cuenta con un Gerente que lo asiste en la supervisión de ingresos y pagos.",
              ],
              [
                "Administración y Finanzas",
                "Registra entradas, salidas y ventas, y actualiza el inventario restando las ventas.",
              ],
              [
                "Producción / Planta y Depósito",
                "Encargado de máquina fraccionadora, operarios rotativos (control de tolva, pesaje, armado de fardos de 10 kg y barrido) y operario del autoelevador 'Sampi' (armado de palets y traslado).",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "a1-4",
      codigo: "4",
      titulo: "Descripción del Proceso de Negocio y Modelo BPD",
      resumen:
        "Relevamiento actual del proceso de negocio y Modelo BPD / BPMN.",
      bloques: [
        {
          subtitulo: "4. Descripción del Proceso de Negocio y Modelo BPD",
          parrafos: [
            "A continuación se presenta el Diagrama de Proceso de Negocio (BPD) correspondiente al relevamiento actual de la fraccionadora Delmic Azúcar, reflejando las actividades del operario de máquina/producción, logística/depósito, administración/finanzas y gerencia general:",
          ],
          imagenKey: "a1-4-bpd",
          labelImagen: "Modelo BPD / BPMN del Proceso de Negocio",
          tabla: {
            encabezados: ["Carril / Área", "Actividades Relevadas en el Proceso"],
            filas: [
              [
                "Operario máquina / producción",
                "Calibra y enciende fraccionadora, vuelca bolsas de 50 kg en tolva, controla peso de bolsas de 1 kg, arma fardos de 10 kg, realiza acciones correctivas ante fallas, registra por turno, ejecuta barrido y remite planilla.",
              ],
              [
                "Logística / depósito",
                "Recibe planilla, traslada fardos terminados con autoelevador 'Sampi', arma palets y almacena.",
              ],
              [
                "Administración / finanzas",
                "Registra manualmente entradas, salidas y ventas, y resta ventas del inventario.",
              ],
              [
                "Gerente general / jefe",
                "Supervisa operación general, decide compras de insumos a ingenios y gestiona venta externa de barrido.",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "a1-5",
      codigo: "5",
      titulo: "Anexo 1: Relevamiento y Entrevistas",
      resumen:
        "Cuestionario completo: Bloque 1 (a–f), Bloque 2 (a–c) y Bloque 3 (a–d) con preguntas y respuestas.",
      bloques: [
        {
          subtitulo: "Bloque 1: Misiones, Objetivos, Visiones y Valores",
          items: [
            {
              etiqueta: "a) ¿Cuál es el propósito principal por el que se fundó esta fraccionadora?",
              texto:
                'Esta marca de azúcar "Delmic" tiene un trasfondo importante y sentimental en el nombre de la empresa; la razón por la que se llama así es para recordar a los abuelos del dueño, "Del" por el abuelo llamado Delfín y "Mic" por Micaela, su abuela. El propósito principal de esta empresa es realizar procesos de distribución de la marca de azúcar y llegar a todo el país en algún momento.',
            },
            {
              etiqueta: "b) ¿Qué metas de crecimiento o expansión tienen proyectadas para los próximos años?",
              texto:
                "Las metas proyectadas que tenemos para los próximos años es ir de a poco, atrayendo más clientes para así poder aumentar la producción y agregando nuevas máquinas para poder automatizar el trabajo y reducir la mano de obra.",
            },
            {
              etiqueta: "c) ¿Cuáles son los valores o principios que intentan transmitir siempre a sus clientes y proveedores?",
              texto:
                "Lo principal es entregar productos con una buena presentación, buena calidad y a buen precio; también tener un buen trato con los clientes para que se lleven una buena experiencia.",
            },
            {
              etiqueta: "d) ¿Qué característica creen que los diferencia de otras fraccionadoras de la región?",
              texto:
                "Lo que nos diferencia de las otras fraccionadoras es que principalmente nos fijamos en la calidad del azúcar con la que trabajamos, tenemos una buena presentación y además ofrecemos un precio competitivo, sumando que tenemos un buen trato comercial.",
            },
            {
              etiqueta: "e) ¿Tienen objetivos comerciales o de producción específicos planteados para este año en curso?",
              texto:
                "Sí, tenemos un objetivo de producción para este año y es hacer trabajar las 2 máquinas que tenemos al 100% todo este año para así poder llegar a más clientes, tener más ventas y poder agrandarnos el año que viene en la producción y adquirir nuevas máquinas.",
            },
            {
              etiqueta: "f) ¿Qué nivel de prioridad tiene la modernización o mejora de los procesos internos en este momento?",
              texto:
                "Es algo prioritario que tenemos hoy en día; queremos usar maquinaria automatizada para reducir la mano de obra y también llegar a implementar sistemas que modernicen y agilicen el control interno.",
            },
          ],
        },
        {
          subtitulo: "Bloque 2: Estructura y Áreas",
          items: [
            {
              etiqueta: "a) ¿Cuántas personas trabajan actualmente en la empresa y cómo están distribuidas?",
              texto:
                'En la empresa actualmente hay 7 personas: el Jefe (1) y una Gerente (1); en la parte de producción son 5 empleados que van rotando y también se encargan del control de tolva. Dos de esos cinco empleados cumplen además roles específicos: uno es el encargado de la máquina fraccionadora y otro maneja el transporte (autoelevador "Sampi"), aunque también realizan las mismas tareas que los demás trabajadores en la planta.',
            },
            {
              etiqueta: "b) ¿El personal de depósito tiene tareas rotativas o cada uno tiene una función fija todos los días?",
              texto:
                "Solo uno está encargado con una función fija que son las máquinas de transporte, y de ahí los demás empleados tienen tareas rotativas.",
            },
            {
              etiqueta: "c) ¿Quién toma la decisión final sobre la compra de insumos?",
              texto:
                "Toda la toma de decisión la hace el jefe de la empresa; cualquier movimiento que se haga tiene que pasar antes por su decisión final.",
            },
          ],
        },
        {
          subtitulo: "Bloque 3: Procesos de Negocio",
          items: [
            {
              etiqueta: "a) ¿Me podría describir el paso a paso exacto desde que el camión del ingenio descarga el azúcar hasta que se almacena?",
              texto:
                "Esto empieza desde que trabajadores externos a la empresa cosechan la caña de azúcar y la cargan en transportes que la envían al ingenio. Allí se fabrica el azúcar, se fracciona en bolsas de 50 kg y se vende a cada fraccionadora. Al recibir las bolsas de azúcar de 50 kg, nosotros las fraccionamos en bolsas de 1 kg para poder armar un fardo completo de 10 kg, y luego distribuirlos a nuestros propios clientes.",
            },
            {
              etiqueta: "b) ¿Cómo se registra internamente la salida de la mercadería cuando se arma un pallet para un cliente?",
              texto:
                "La parte de administración y finanzas ve toda esta parte: cuánto sale de la empresa, cuánto entra, etc., y lo registra manualmente a mano.",
            },
            {
              etiqueta: "c) ¿Qué pasa con el azúcar que se derrama o las bolsas rotas al final del día y cómo se contabiliza esa merma?",
              texto:
                'Esta parte del proceso se llama "Barrido", que es básicamente juntar el azúcar derramada, no apta para el consumo humano, y realizar una venta externa para otros clientes específicos, por ejemplo, a cuidadores de abejas.',
            },
            {
              etiqueta: "d) ¿Cómo realizan el recuento físico de inventario en el depósito y cada cuánto tiempo lo hacen?",
              texto:
                "Se hace todo manualmente: nosotros tenemos un número del inventario y cuando vendemos, hacemos la resta con lo vendido y así obtenemos el total del inventario.",
            },
          ],
        },
      ],
    },
  ],

  "avance-2": [
    {
      id: "a2-6",
      codigo: "6",
      titulo: "Documento Visión (Versión 1.0)",
      resumen:
        "6.1. Historial; 6.2. Introducción (Propósito, Alcance, Definiciones, Referencias); 6.3. Orientación (6 módulos); 6.4. Stakeholders (cuadros); 6.5. Visión General (Figura 2); 6.6. Características.",
      bloques: [
        {
          subtitulo: "6.1. Historial de Revisiones — Documento Visión",
          tabla: {
            encabezados: ["Fecha", "Versión", "Descripción", "Autor"],
            filas: [
              ["05/06/2026", "1.0", "Presentación del Primer Avance.", "Ing. Roberto Elías"],
              ["23/09/2026", "1.0", "Presentación del Segundo Avance.", "Ing. Roberto Elías"],
            ],
          },
        },
        {
          subtitulo: "6.2. Introducción — Propósito, Alcance, Definiciones y Referencias",
          parrafos: [
            'El Sistema de Gestión Automatizado (SGA) propuesto para la fraccionadora "Delmic Azúcar" tendrá como propósito ser la herramienta principal que unificará y optimizará la eficiencia operativa y administrativa de la empresa. El objetivo será transformar el sistema actual, basado en planillas de papel, en un sistema automatizado que reducirá las inconsistencias de datos, errores humanos y pérdida de tiempo. El SGA garantizará agilidad y seguridad en el control de stock y ventas, y proporcionará una visión integral de la empresa para facilitar las tomas de decisiones estratégicas.',
          ],
          items: [
            {
              etiqueta: "6.2.1. Propósito",
              texto:
                "Unificar y optimizar la gestión operativa y administrativa mediante: registro digital y automatizado del stock de materia prima recibida y producto terminado despachado; eliminación de la vulnerabilidad de las planillas físicas (roturas, extravíos o alteraciones) centralizando en una base de datos segura; y minimización de errores y tiempos en inventarios y ventas.",
            },
            {
              etiqueta: "6.2.2. Alcance",
              texto:
                "Área de Producción (recepción de 50 kg, seguimiento del fraccionamiento y almacenamiento de producto terminado); Departamento de Contabilidad y Stock (control exacto de ingresos, salidas y disponibilidad real); Área de Administración y Finanzas (gestión administrativa de inventarios, ventas y actualización de stock); y Nivel Gerencial (visibilidad general e informes para el Gerente General).",
            },
            {
              etiqueta: "6.2.3. Definiciones, Acrónimos y Abreviaciones",
              texto:
                "SGA: Sistema de Gestión Automatizado. Nombre propuesto para el sistema unificado y optimizado de la empresa.",
            },
            {
              etiqueta: "6.2.4. Referencias — [Otros documentos]",
              texto: "AS_Planilla · DOCUMENTO DE LA EMPRESA.",
            },
          ],
        },
        {
          subtitulo: "6.3. Orientación — Descripción del Problema / Oportunidad (6 Módulos)",
          tabla: {
            encabezados: ["Módulo", "Problema / Oportunidad", "Afecta a", "Solución e Impacto / Beneficio"],
            filas: [
              [
                "Módulo 1: Recepción de Materia Prima (RF-01)",
                "La recepción de bolsas de 50 kg de ingenios se anota a mano en planillas de papel, generando demoras, pérdida de remitos y discrepancias entre volumen físico y contabilizado.",
                "Operarios de Depósito/Producción, Encargado de Contabilidad y Stock, Gerente General.",
                "Solución: Módulo RF-01 con ingreso digital de lote, bolsas de 50 kg, proveedor y N° de remito. Beneficio: registro inmediato al descargar, eliminación de planillas y stock bruto en tiempo real.",
              ],
              [
                "Módulo 2: Gestión de Producción (RF-02)",
                "Los operarios rotativos anotan a mano las bolsas de 1 kg y fardos de 10 kg por turno, dificultando conocer rendimiento de máquinas y stock real de producto terminado.",
                "Encargado de Producción, Operarios de Planta, Gerente General.",
                "Solución: Módulo RF-02 para registrar fardos de 10 kg por turno descontando 50 kg y sumando producto terminado. Beneficio: trazabilidad por turno, inventario actualizado y control de maquinaria.",
              ],
              [
                "Módulo 3: Registro de Merma y Barrido (RF-03)",
                "El azúcar derramada o bolsas dañadas ('barrido') no se contabiliza sistemáticamente, perdiéndose métricas por turno y control de venta secundaria (ej. apicultores).",
                "Encargado de Producción, Personal de Finanzas, Gerente General.",
                "Solución: Módulo RF-03 para capturar kg no aptos por turno vinculados al lote y habilitar stock de venta secundaria. Beneficio: auditoría de pérdidas, transparencia y rendimiento neto.",
              ],
              [
                "Módulo 4: Gestión de Ventas (RF-04)",
                "Registro manual y fragmentado de ventas y mermas/salidas, dificultando la conciliación comercial y el descuento inmediato de existencias.",
                "Encargado de Producción, Personal de Finanzas, Gerente General.",
                "Solución: Módulo RF-04 para registrar ventas de fardos y movimientos asociados validando disponibilidad. Beneficio: control exacto de ingresos, salidas y stock disponible.",
              ],
              [
                "Módulo 5: Emisión de Órdenes de Despacho (RF-05)",
                "El operario del autoelevador ('Sampi') entrega mercadería por avisos verbales o notas informales, causando confusión en palets y falta de constancia formal.",
                "Operario de Transporte/Depósito, Personal de Finanzas, Choferes/Clientes.",
                "Solución: Módulo RF-05 que emite comprobante digital/impreso al concretar la venta. Beneficio: control de salida física, sin entregas no autorizadas y comprobante firmado.",
              ],
              [
                "Módulo 6: Reportes Gerenciales Unificados (RF-06)",
                "Información fragmentada entre planillas de producción, ventas y depósito; el Gerente General no tiene visión consolidada instantánea para decidir.",
                "Gerente General (Jefe), Jefes de Área.",
                "Solución: Módulo RF-06 con tablero digital y reportes en tiempo real de producción, ventas, stock y mermas. Beneficio: visión integral, decisiones certeras y ahorro de tiempo.",
              ],
            ],
          },
        },
        {
          subtitulo: "6.4. Descripción del Personal Involucrado [Stakeholders] — 6.4.1. No Usuarios",
          tabla: {
            encabezados: ["Nombre", "Descripción", "Responsabilidades"],
            filas: [
              [
                "Analista de Sistema",
                "Profesional técnico encargado de analizar necesidades de la empresa y del equipo de desarrollo para diseñar la solución informática.",
                "• Llevará a cabo la especificación de requerimientos.\n• Realizará entrevistas con el personal y directivo.\n• Modelará los procesos del sistema.",
              ],
              [
                "Programadores",
                "Especialistas técnicos responsables de construir el SGA traduciendo diseños y requerimientos del analista.",
                "• Realizarán la codificación del sistema.\n• Programarán la base de datos y la interfaz de usuario.\n• Ejecutaran las pruebas del código para su buen funcionamiento.",
              ],
              [
                "Proveedores (Ingenios)",
                "Entidades externas que fabrican azúcar desde la caña, fraccionan en bolsas de 50 kg y abastecen a Delmic Azúcar.",
                "• Entregar las bolsas de azúcar de 50 kg en tiempo y forma.\n• Emitir los remitos y comprobantes de entrega que el personal de planta valida y carga en el sistema.",
              ],
              [
                "Clientes",
                "Mercado que adquiere fardos de 10 kg (bolsas de 1 kg) y clientes específicos (ej. cuidadores de abejas) que compran azúcar de barrido.",
                "• Realizar los pedidos de fardos de 10 kg o de lotes de barrido.\n• Efectuar los pagos correspondientes y brindar retroalimentación sobre calidad y trato comercial.",
              ],
            ],
          },
        },
        {
          subtitulo: "6.4.2. Resumen de Usuarios",
          tabla: {
            encabezados: ["Nombre", "Descripción"],
            filas: [
              [
                "Gerente / Jefe",
                "Encargado de asegurar el buen rendimiento general del negocio mediante el uso del sistema, supervisando reportes de producción y controlando todas las áreas para la toma de decisiones.",
              ],
              [
                "Encargado de Contabilidad y Stock",
                "Administra y asegura el registro exacto de productos terminados, controlando el ingreso de materia prima y el stock final disponible para la venta.",
              ],
              [
                "Operarios de Producción y Depósito",
                "Registran en el sistema la cantidad correcta de bolsas fraccionadas y los fardos producidos diariamente en la fraccionadora.",
              ],
              [
                "Personal de Finanzas",
                "Asegura que los números de las ventas registradas en el sistema coincidan exactamente con los ingresos económicos obtenidos y con las salidas de stock correspondientes.",
              ],
            ],
          },
        },
        {
          subtitulo: "6.5. Visión General del Producto [Sistema de Información]",
          parrafos: [
            "Subsistemas del SGA: Gestión de Recepción de Materia Prima, Gestión de Producción, Gestión de Ventas y Finanzas, y Gestión de Reportes Gerenciales.",
          ],
          imagenKey: "a2-6-5-figura2",
          labelImagen: "Figura 2: Diagrama de Subsistemas y Flujo de Información del SGA",
        },
        {
          subtitulo: "6.6. Resumen de las Características del Sistema de Información",
          items: [
            {
              etiqueta: "6.6.1. Unificación de la Información Operativa y Comercial",
              texto:
                "Permite que el Gerente General y los responsables de cada área visualicen en tiempo real registros de llegada de materia prima, bolsas producidas y stock disponible, facilitando la auditoría de ventas y los reportes estratégicos.",
            },
            {
              etiqueta: "6.6.2. Eliminación de Planillas Físicas y Seguridad de Datos",
              texto:
                "Reemplaza por completo las planillas de papel en los departamentos, almacenando la información de forma digital y segura para evitar pérdida, rotura o alteración de registros.",
            },
          ],
        },
      ],
    },
    {
      id: "a2-7",
      codigo: "7",
      titulo: "Especificación Complementaria (Versión 1.0)",
      resumen:
        "7.1. Historial; 7.2. Introducción (Propósito, Alcance, Referencias); 7.3. Reglas del Dominio (cuadro 01–05); 7.4. Información en Dominio de Interés (Figura 3 y 7.4.1).",
      bloques: [
        {
          subtitulo: "7.1. Historial de Revisiones — Especificación Complementaria",
          tabla: {
            encabezados: ["Fecha", "Versión", "Descripción", "Autor"],
            filas: [
              ["05/06/2026", "1.0", "Presentación del Primer Avance.", "Ing. Roberto Elías"],
              ["23/09/2026", "1.0", "Presentación del Segundo Avance.", "Ing. Roberto Elías"],
            ],
          },
        },
        {
          subtitulo: "7.2. Introducción — Propósito, Alcance y Referencias",
          items: [
            {
              etiqueta: "7.2.1. Propósito",
              texto:
                "Proporcionar una descripción clara y detallada del Sistema de Información de Control de Stock para Delmic Azúcar, estableciendo objetivos, alcance, funcionalidades esperadas y restricciones como guía entre el equipo de desarrollo y las partes interesadas.",
            },
            {
              etiqueta: "7.2.2. Alcance",
              texto:
                "Abarca el análisis y automatización de los procesos de gestión de inventario de Delmic Azúcar: registrar entradas y salidas de distintas presentaciones de azúcar, monitorear cantidades disponibles en tiempo real, alertar sobre stock mínimo y generar reportes de movimientos.",
            },
            {
              etiqueta: "7.2.3. Referencias — [Otros documentos]",
              texto: "AS_Planilla · DOCUMENTO VISIÓN (VERSIÓN 1.0).",
            },
          ],
        },
        {
          subtitulo: "7.3. Reglas del Dominio — [Reglas de negocio]",
          tabla: {
            encabezados: ["Id", "Regla", "Grado de variación", "Origen"],
            filas: [
              [
                "01",
                "El sistema debe emitir una alerta automática cuando el stock físico de cualquier presentación de azúcar (ej. bolsas de 50 kg) alcance el nivel de stock mínimo definido.",
                "Medio",
                "Política de inventario",
              ],
              [
                "02",
                "Los despachos de azúcar deben realizarse obligatoriamente siguiendo el método FIFO (Primeras Entradas, Primeras Salidas) según el número de lote y fecha de envasado.",
                "Bajo",
                "Política de calidad y almacenamiento",
              ],
              [
                "03",
                "Todo egreso de mercadería por rotura, humedad o contaminación debe registrarse bajo el concepto de 'Baja por avería' y requiere la autorización previa del supervisor del depósito.",
                "Bajo",
                "Política de control de mermas",
              ],
              [
                "04",
                "El sistema no permitirá registrar salida de stock si la cantidad solicitada es mayor al stock disponible en el sistema (evitar stock negativo) del 100% de la cuota.",
                "Bajo",
                "Regla de integridad del sistema",
              ],
              [
                "05",
                "Los ingresos de mercadería provenientes de producción deben registrarse detallando: fecha, turno, número de lote, cantidad y tipo de presentación (ej. fardos de 1 kg, bolsas de 50 kg).",
                "Medio",
                "Estándares del depósito",
              ],
            ],
          },
        },
        {
          subtitulo: "7.4. Información en Dominio de Interés",
          parrafos: [
            "A continuación se presenta el diagrama de procesos del dominio de interés de Delmic Azúcar (Operario de Depósito, Sistema de Administración y Gerencia de Consulta):",
          ],
          imagenKey: "a2-7-4-figura3",
          labelImagen: "Figura 3: Diagrama de Proceso de Dominio de Interés (BPD)",
        },
        {
          subtitulo: "7.4.1. Descripción del Proceso",
          items: [
            {
              etiqueta: "Ingreso de Mercadería",
              texto:
                "Solicitan el registro de entrada de azúcar al depósito. Si es un lote nuevo, el operario completa el llenado de los datos del producto; caso contrario, solo validan los datos existentes y suman la cantidad al stock.",
            },
            {
              etiqueta: "Despacho de Mercadería",
              texto:
                "Procesan las órdenes de salida de azúcar y también se puede consultar la disponibilidad de stock previo a la entrega. Se descuenta la cantidad vendida o despachada del inventario.",
            },
            {
              etiqueta: "Baja por Averías (Mermas)",
              texto:
                "Solicitan la baja de mercadería del sistema cuando bolsas o fardos de azúcar sufren daños y abandonan el depósito sin ser vendidos.",
            },
            {
              etiqueta: "Consultas y Reportes",
              texto:
                "Se utiliza para verificar las cantidades exactas de azúcar disponible en tiempo real y emitir los reportes de movimientos.",
            },
          ],
        },
      ],
    },
  ],

  "avance-3": [
    {
      id: "a3-diagrama-cu",
      codigo: "I.1",
      titulo: "I. Fase de Inicio — Diagrama de Casos de Uso",
      resumen:
        "Diagrama de Casos de Uso y relación de extensión del CU-04 sobre CU-03.",
      bloques: [
        {
          subtitulo: "Diagrama de Casos de Uso",
          soloImagen: true,
          imagenKey: "a3-diagrama-cu-img",
          labelImagen: "Diagrama de Casos de Uso (Fase de Inicio)",
        },
        {
          subtitulo: "Relación de Extensión (CU-04 → CU-03)",
          parrafos: [
            "El caso de uso 4 extiende al caso de uso 3 («extend») cuando hay rotura o merma, y requiere la autorización del Supervisor.",
          ],
        },
      ],
    },
    {
      id: "a3-cu-1",
      codigo: "CU-01",
      titulo: "Caso de uso 1 <Registrar Recepción de Materia Prima>",
      resumen:
        "Actor, descripción, precondiciones, poscondiciones, flujo básico, extensiones, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 1",
          items: [
            { etiqueta: "Actor Principal", texto: "Operario de Depósito." },
            {
              etiqueta: "Descripción",
              texto:
                "Este caso de uso comienza cuando el Operario de Depósito recibe un cargamento de materia prima (bolsas de azúcar de 50 kg) proveniente del proveedor (Ingenio). El operario utiliza el sistema para ingresar y validar los datos del remito de entrega, registrar el nuevo lote ingresado y actualizar automáticamente el stock de materia prima disponible en la fraccionadora para su posterior uso.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. El Operario de Depósito se encuentra identificado y autenticado en el sistema SGA.",
                "2. El sistema SGA tiene conexión activa con la base de datos.",
                "3. Los datos del proveedor (Ingenio azucarero) ya están registrados y activos en el sistema.",
              ],
            },
            {
              etiqueta: "Poscondiciones (o garantías de éxito)",
              texto: "",
              lineas: [
                '1. El sistema registra el Remito de Recepción en estado "Procesado".',
                '2. Se crea un nuevo registro de lote de bolsas de 50 kg en estado "Pendiente de Ubicación".',
                "3. Se incrementa automáticamente la cantidad de bolsas en el Stock General de Materia Prima.",
              ],
            },
            {
              etiqueta: "Escenario principal de éxito (Flujo Básico)",
              texto: "",
              lineas: [
                '1. El Operario de Depósito selecciona la opción "Registrar Recepción de Materia Prima".',
                "2. El Sistema presenta el formulario solicitando los datos del remito del proveedor (Ingenio) y del lote a ingresar.",
                "3. El Operario ingresa los datos del remito (N° de remito, fecha) y selecciona al proveedor.",
                "4. El Sistema verifica que el N° de remito no se encuentre registrado previamente para ese proveedor.",
                "5. El Operario ingresa la cantidad de bolsas de 50 kg recibidas y el N° de lote de origen.",
                "6. El Sistema valida que los datos ingresados tengan el formato correcto y las cantidades sean mayores a cero.",
                "7. El Operario confirma el registro de la recepción.",
                "8. El Sistema registra el remito, da de alta el nuevo lote de bolsas de 50 kg, suma dicha cantidad al Stock de Materia Prima y muestra un mensaje de confirmación exitosa.",
                "9. Finaliza registro de recepcion.",
              ],
            },
            {
              etiqueta: "Extensiones o Flujos Alternativos",
              texto: "",
              lineas: [
                "* a. Corte de energía o conectividad en el galpón: el Sistema detecta el fallo y retiene un guardado temporal de los campos completados para no perder la carga.",
                "4a. Remito ya registrado: el Sistema muestra error advirtiendo que ya existe; el Operario verifica/modifica N° de remito y retorna al paso 4.",
                "6a. Datos numéricos inválidos o incompletos: el Sistema marca en rojo los campos con error y bloquea confirmación; el Operario corrige y retorna al paso 6.",
              ],
            },
            {
              etiqueta: "Requisitos Especiales",
              texto: "",
              lineas: [
                "1. Interfaz gráfica adaptada a monitores estándar en depósito, textos grandes y alto contraste.",
                "2. Tiempo de respuesta al validar remito (paso 4) menor a 2 segundos.",
              ],
            },
            {
              etiqueta: "Lista de tecnología",
              texto: "",
              lineas: [
                "1. PC de escritorio estándar en recepción del depósito.",
                "2. Teclado y mouse (o lector de código de barras si los remitos traen código).",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "recepcion",
            hashDestino: "#recepcion",
          },
        },
      ],
    },
    {
      id: "a3-cu-2",
      codigo: "CU-02",
      titulo: "Caso de uso 2 <Emitir Comprobante de Recepción y Asignar Depósito>",
      resumen:
        "Actor, descripción, precondiciones, poscondiciones, flujo básico, extensiones, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 2",
          items: [
            { etiqueta: "Actor Principal", texto: "Operario de Depósito." },
            {
              etiqueta: "Descripción",
              texto:
                "Este caso de uso comienza cuando el Operario de Depósito necesita asignar una ubicación física dentro del almacén a los pallets de materia prima (bolsas de 50 kg) que acaban de ser recepcionados, finalizando con la generación e impresión de un comprobante interno.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. El Operario se encuentra identificado y autenticado en el sistema SGA.",
                '2. Existe al menos un lote de materia prima (bolsas de 50 kg) registrado previamente en estado "Pendiente de Ubicación".',
              ],
            },
            {
              etiqueta: "Poscondiciones",
              texto: "",
              lineas: [
                "1. Se asigna ubicación física (depósito y pasillo/sector) al lote de materia prima.",
                '2. El estado pasa a "Almacenado" (o disponible).',
                "3. Se genera el Comprobante Interno de Recepción para archivo físico.",
              ],
            },
            {
              etiqueta: "Escenario principal de éxito (Flujo Básico)",
              texto: "",
              lineas: [
                '1. Selecciona "Asignar Ubicación a Lotes".',
                '2. El Sistema lista lotes en estado "Pendiente de Ubicación".',
                "3. Selecciona el lote a trasladar con el autoelevador.",
                "4. El Sistema muestra detalle del lote y depósitos/sectores/pasillos con capacidad libre.",
                '5. Selecciona Depósito y Ubicación exacta y hace clic en "Confirmar Asignación".',
                '6. El Sistema actualiza estado a "Almacenado", registra ubicación y genera Comprobante Interno en PDF.',
                '7. Selecciona "Imprimir Comprobante".',
                "8. El Sistema envía a impresora y finaliza con mensaje de éxito.",
              ],
            },
            {
              etiqueta: "Extensiones o Flujos Alternativos",
              texto: "",
              lineas: [
                '* a. Fallo general del sistema (corte de luz o pérdida de conexión): guarda sesión y los lotes permanecen en "Pendiente de Ubicación".',
                '4a. Depósito sin capacidad disponible: advierte ("Capacidad máxima excedida"), sugiere sector alternativo con espacio y retorna al paso 5.',
                "8a. Error de impresión: muestra alerta visual y permite descargar el PDF al disco local.",
              ],
            },
            {
              etiqueta: "Requisitos especiales",
              texto: "",
              lineas: [
                "1. Generación de Comprobante Interno en PDF menor a 3 segundos.",
                "2. Listado claro o representación gráfica simple de pasillos libres.",
              ],
            },
            {
              etiqueta: "Lista de tecnología",
              texto: "",
              lineas: [
                "1. PC de escritorio o Tablet industrial montada en autoelevador.",
                "2. Impresora Láser (A4) o Ticketera térmica en galpón.",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "deposito",
            hashDestino: "#deposito",
          },
        },
      ],
    },
    {
      id: "a3-cu-3",
      codigo: "CU-03",
      titulo: "Caso de Uso 3 : <Registrar Fraccionamiento y Producción de Fardos>",
      resumen:
        "Actor, descripción, precondiciones, poscondiciones, flujo de eventos, extensiones, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 3",
          items: [
            { etiqueta: "Actor principal", texto: "Operario de Producción." },
            {
              etiqueta: "Descripción",
              texto:
                "El Operario de Producción, previamente autenticado en el SGA, registra la producción de un turno: indica el lote de materia prima (bolsas de 50 kg) utilizado, las bolsas volcadas en la tolva de la fraccionadora y la cantidad real de fardos de 10 kg (10 bolsas de 1 kg) armados. El sistema genera el lote de producto terminado, actualiza el stock y emite la planilla de producción.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. El Operario se identifica y autentica en el sistema.",
                "2. Existen lotes de materia prima (bolsas de 50 kg) con stock disponible registrado en el sistema.",
                "3. Hay bobinas de polietileno disponibles para fraccionar.",
              ],
            },
            {
              etiqueta: "Poscondiciones o garantías de éxito",
              texto: "",
              lineas: [
                "1. Se registra la orden de producción con fecha y turno.",
                "2. Se genera un nuevo lote de producto terminado con N° de lote, fecha de envasado y turno (Regla de Negocio 05).",
                "3. Se incrementa el stock de fardos de 10 kg y se descuenta la materia prima consumida, sin dejar stock negativo (Regla de Negocio 04).",
                "4. Se emite la planilla de producción del turno.",
              ],
            },
            {
              etiqueta: "Flujo de eventos – Escenario principal de éxito (flujo básico)",
              texto: "",
              lineas: [
                "1. Solicita registrar producción diaria.",
                "2. El Sistema presenta el formulario con la fecha actual y solicita el turno y el código del lote de materia prima.",
                "3. Selecciona el turno, ingresa el código del lote de bolsas de 50 kg y la cantidad de bolsas volcadas en la tolva.",
                "4. El Sistema verifica la disponibilidad de stock del lote y calcula el rendimiento teórico de fardos de 10 kg.",
                "5. Ingresa la cantidad real de fardos de 10 kg armados y selecciona guardar.",
                "6. El Sistema valida los datos, genera el nuevo lote de producto terminado, incrementa el stock de fardos y descuenta la materia prima consumida.",
                "7. Solicita imprimir la planilla de producción del turno.",
                "8. El Sistema presenta el comprobante digital de la producción.",
                "9. Finaliza registro de produccion.",
              ],
            },
            {
              etiqueta: "Extensiones o flujos alternativos",
              texto: "",
              lineas: [
                "* a. Corte de energía o red en la planta: no confirma la operación ni modifica el stock; reinicia desde evento 1.",
                "3a. Código de lote ingresado no existe: muestra error y solicita otro código; retoma evento 3.",
                "4a. Stock del lote es insuficiente (RN-04): muestra error e impide continuar; corrige cantidad volcada y retoma evento 3.",
                "5a. Diferencia entre rendimiento teórico y fardos reales por rotura o merma: selecciona «Reportar Merma» (extensión a CU-04, RN-03) y retoma evento 5.",
                "6a. Datos incompletos o inválidos: señala el campo con error y retoma evento 5.",
              ],
            },
            {
              etiqueta: "Requisitos especiales",
              texto: "",
              lineas: [
                "1. Interfaz adaptable a las pantallas de la planta de producción: texto y botones visibles desde un puesto de trabajo.",
                "2. Tiempo de respuesta menor a 2 segundos.",
                "3. Cada lote identificado por N° de lote, fecha y turno (RN-05).",
              ],
            },
            {
              etiqueta: "Restricciones de diseño – Lista de tecnología",
              texto: "",
              lineas: [
                "1. PC estándar completa o tablet en el sector de envasado.",
                "2. Frecuencia: diaria, al finalizar cada turno de las 2 máquinas fraccionadoras.",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "produccion",
            hashDestino: "#produccion",
          },
        },
      ],
    },
    {
      id: "a3-cu-4",
      codigo: "CU-04",
      titulo: "Caso de Uso 4: <Registrar Baja por Avería o Merma>",
      resumen:
        "Actor principal y secundario (Supervisor), descripción, precondiciones, poscondiciones, flujos, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 4",
          items: [
            {
              etiqueta: "Actor principal y secundario",
              texto: "",
              lineas: [
                "1. Actor Principal: Operario de Producción.",
                "2. Actor Secundario: Supervisor (autoriza la baja).",
              ],
            },
            {
              etiqueta: "Descripción",
              texto:
                "El Operario de Producción solicita registrar el egreso de bolsas o fardos que sufrieron rotura, humedad, contaminación o que se convirtieron en azúcar de barrido. La baja requiere obligatoriamente la autorización del Supervisor mediante su legajo y PIN (Regla de Negocio 03). Este caso de uso puede iniciarse directamente o desde el caso de uso 3.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. El Operario se identifica y autentica en el sistema.",
                "2. Se detectó azúcar rota, húmeda, contaminada o de barrido.",
                "3. El lote afectado está registrado en el sistema con stock.",
                "4. El Supervisor está disponible para ingresar su legajo y PIN.",
              ],
            },
            {
              etiqueta: "Poscondiciones o garantías de éxito",
              texto: "",
              lineas: [
                "1. Se registra la baja por avería con fecha, motivo, cantidad en kg y legajo del Supervisor que la autorizó.",
                "2. Se descuenta definitivamente del stock la cantidad perdida, sin dejar stock negativo (RN-04).",
                "3. Se emite el comprobante de baja.",
              ],
            },
            {
              etiqueta: "Flujo de eventos – Escenario principal de éxito (flujo básico)",
              texto: "",
              lineas: [
                "1. Solicita declarar una baja por avería o merma.",
                "2. El Sistema presenta el formulario y solicita el lote afectado, el motivo (rotura, humedad, contaminación o barrido) y la cantidad en kg perdidos.",
                "3. Ingresa los datos de la baja.",
                "4. El Sistema verifica que la cantidad no supere el stock del lote y solicita la autorización del Supervisor.",
                "5. El Supervisor ingresa su legajo y su PIN de seguridad.",
                "6. El Sistema valida las credenciales, registra la baja, descuenta el stock y asocia el legajo del Supervisor.",
                "7. Emite el comprobante de baja y lo presenta al Operario.",
                "8. Finaliza registro de baja.",
              ],
            },
            {
              etiqueta: "Extensiones o flujos alternativos",
              texto: "",
              lineas: [
                "* a. Corte de energía o red en la planta: no registra la baja ni modifica el stock; reinicia desde evento 1.",
                "4a. Cantidad ingresada supera el stock del lote (RN-04): muestra error e impide continuar; corrige cantidad y retoma evento 3.",
                "6a. Legajo o PIN incorrectos: rechaza autorización y muestra error; reingresa credenciales y retoma evento 5.",
                "6b. Supervisor no autoriza la baja o el Operario cancela: descarta la baja y no modifica el stock; finaliza el caso de uso.",
              ],
            },
            {
              etiqueta: "Requisitos especiales",
              texto: "",
              lineas: [
                "1. El PIN del Supervisor se muestra enmascarado en pantalla.",
                "2. Queda registrado el legajo del Supervisor como respaldo de la autorización (RN-03).",
                "3. Tiempo de respuesta menor a 2 segundos.",
              ],
            },
            {
              etiqueta: "Restricciones de diseño – Lista de tecnología",
              texto: "",
              lineas: [
                "1. PC estándar o tablet en la planta, con teclado numérico para el PIN.",
                "2. Impresora de comprobantes (variación: comprobante digital en pantalla).",
                "3. Origen en materia prima (bolsa de 50 kg) o producto terminado (fardo de 10 kg); frecuencia eventual.",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "merma",
            hashDestino: "#merma",
          },
        },
      ],
    },
    {
      id: "a3-cu-5",
      codigo: "CU-05",
      titulo: "Caso de Uso 5: <Registrar Venta de Fardos de 10 kg>",
      resumen:
        "Actor principal y secundario, descripción, precondiciones, poscondiciones, flujos, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 5",
          items: [
            {
              etiqueta: "Actor principal y secundario",
              texto: "",
              lineas: [
                "1. Actor Principal: Personal de Finanzas.",
                "2. Actor Secundario: Cliente.",
              ],
            },
            {
              etiqueta: "Descripción",
              texto:
                "El Personal de Finanzas solicita registrar la venta de fardos de 10 kg a un cliente. El sistema valida la disponibilidad de stock en el depósito (evitando stock negativo según la regla de negocio), calcula el monto total, registra el ingreso económico y descuenta automáticamente el stock del producto terminado.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. Los fardos de 10 kg deben estar producidos y registrados con stock disponible en el depósito de la empresa.",
                "2. El cliente debe estar registrado o se deben ingresar sus datos comerciales básicos en el sistema.",
                "3. el Personal de Finanzas debe estar autenticado en el sistema.",
              ],
            },
            {
              etiqueta: "Poscondiciones o garantías de éxito",
              texto: "",
              lineas: [
                "1. Se registra formalmente la venta de fardos en el sistema.",
                "2. Se descuenta de forma definitiva la cantidad vendida del stock de producto terminado en el depósito (sin generar stock negativo).",
                "3. Se genera el comprobante de venta e ingreso económico para el área de finanzas.",
              ],
            },
            {
              etiqueta: "Flujo de Eventos - Escenario principal de éxito (Flujo Básico)",
              texto: "",
              lineas: [
                "1. Este caso de uso comienza cuando el Personal de Finanzas solicita iniciar el registro de una nueva venta de fardos.",
                "2. El Sistema presenta el formulario de venta solicitando los datos del cliente, la cantidad de fardos de 10 kg requeridos y la forma de pago.",
                "3. El personal de Finanzas ingresa los datos de la venta y la cantidad solicitada.",
                "4. El Sistema valida que la cantidad de fardos solicitada sea menor o igual al stock disponible en el depósito (evitando stock negativo).",
                "5. El Sistema calcula el importe total, registra el ingreso económico de la transacción, descuenta el stock de producto terminado y emite el comprobante de venta.",
                "6. El personal de Finanzas recibe la confirmación del registro y el comprobante impreso o digital.",
                "7. Finaliza registro de venta.",
              ],
            },
            {
              etiqueta: "Extensiones o Flujos Alternativos",
              texto: "",
              lineas: [
                "* a. Corte de energía o error de red: no registra la venta ni modifica el stock actual; reinicia la sesión desde el evento 1.",
                "4a. La cantidad de fardos solicitada supera el stock disponible en el depósito (Stock Insuficiente): muestra mensaje de error indicando que no hay suficiente stock disponible; modifica la cantidad y retoma el evento 3, o cancela la operación.",
              ],
            },
            {
              etiqueta: "Requisitos especiales",
              texto: "",
              lineas: [
                "1. El tiempo de respuesta del sistema al validar el stock y registrar la venta debe ser menor a 2 segundos.",
                "2. Interfaz visual intuitiva para agilizar la atención comercial y la registración contable.",
              ],
            },
            {
              etiqueta: "Restricciones de Diseño - Lista de diseño tecnología",
              texto: "",
              lineas: [
                "1. PC de escritorio estándar ubicada en el área de administración y finanzas.",
                "2. Impresora de tickets o comprobantes de venta.",
                "3. Frecuencia: continua, múltiples veces al día según la demanda comercial de los clientes.",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "ventas",
            hashDestino: "#ventas",
          },
        },
      ],
    },
    {
      id: "a3-cu-6",
      codigo: "CU-06",
      titulo: "Caso de Uso 6: <Emitir Reporte Estratégico>",
      resumen:
        "Actor, descripción, precondiciones, poscondiciones, flujos, requisitos, tecnología y prototipo.",
      bloques: [
        {
          subtitulo: "Especificación del Caso de Uso 6",
          items: [
            { etiqueta: "Actor principal", texto: "Gerente General." },
            {
              etiqueta: "Descripción",
              texto:
                "El Gerente General solicita emitir un reporte estratégico consolidado para la toma de decisiones. El sistema unifica en tiempo real el estado actual de la Materia Prima, el stock disponible de Producto Terminado, las Mermas (bajas por avería) registradas y el total de Ventas realizadas, presentando un resumen integral del negocio y permitiendo su impresión o exportación.",
            },
            {
              etiqueta: "Precondiciones",
              texto: "",
              lineas: [
                "1. Deben existir registros previos cargados en el sistema sobre recepciones de materia prima, órdenes de producción, bajas por avería o ventas de fardos.",
                "2. el Gerente General debe estar autenticado en el SGA Delmic Azucar con permisos de nivel directivo.",
              ],
            },
            {
              etiqueta: "Poscondiciones o garantías de éxito",
              texto: "",
              lineas: [
                "1. Se genera y visualiza en tiempo real el reporte estratégico unificando el estado de Materia Prima, Producto Terminado, Mermas y Ventas.",
                "2. Se emite el documento del reporte en formato digital (PDF/planilla) o impreso para la toma de decisiones del Gerente General.",
              ],
            },
            {
              etiqueta: "Flujo de Eventos - Escenario principal de éxito (Flujo Básico)",
              texto: "",
              lineas: [
                "1. Este caso de uso comienza cuando el Gerente General solicita iniciar la emisión de un nuevo reporte estratégico de stock y producción.",
                "2. El Sistema presenta el formulario solicitando el rango de fechas (el período a evaluar) y las opciones a seleccionar (Materia Prima, Producto Terminado, Mermas y Ventas).",
                "3. El Gerente General ingresa el período de consulta deseado y confirma la solicitud.",
                "4. El Sistema valida que el rango de fechas ingresado sea válido y que existan registros de movimientos en dicho período.",
                "5. El Sistema recopila y unifica en tiempo real el stock actual de bolsas de 50 kg (LoteMateriaPrima), la disponibilidad de fardos de 10 kg (LoteProductoTerminado), el total de kilogramos descartados por roturas (BajaPorAveria) y el monto total de ingresos comerciales (Venta), generando el informe consolidado.",
                "6. El Gerente General recibe el reporte estratégico en pantalla y obtiene el comprobante/informe impreso o digital.",
                "7. Finaliza emisión de reporte.",
              ],
            },
            {
              etiqueta: "Extensiones o Flujos Alternativos",
              texto: "",
              lineas: [
                "* a. Corte de energía o error de red: cancela la consulta sin afectar a los datos almacenados; reinicia la sesión desde el evento 1.",
                "4a. El período ingresado no posee movimientos registrados o las fechas son inválidas (Sin Datos para el Reporte): muestra mensaje de advertencia, modifica el rango de fechas y retoma el evento 3, o cancela la operación.",
              ],
            },
            {
              etiqueta: "Requisitos especiales",
              texto: "",
              lineas: [
                "1. El tiempo de respuesta del sistema al cruzar los datos en tiempo real y generar el reporte debe ser menor a 3 segundos.",
                "2. Interfaz visual clara con tablas de resumen y gráficos ejecutivos para facilitar la lectura y toma de decisiones.",
              ],
            },
            {
              etiqueta: "Restricciones de Diseño - Lista de diseño tecnología",
              texto: "",
              lineas: [
                "1. PC de escritorio o notebook ubicada en la oficina de la Gerencia General.",
                "2. Impresora ubicada en la oficina.",
                "3. Frecuencia: eventual, al cierre de cada turno o semanalmente según los requerimientos de control del Gerente General.",
              ],
            },
          ],
          prototipoEnlace: {
            textoBoton: "Ver prototipo funcional en vivo en el sistema",
            modulo: "reporte",
            hashDestino: "#reporte",
          },
        },
      ],
    },
    {
      id: "a3-dominio",
      codigo: "II.4",
      titulo: "Modelo del Dominio",
      resumen:
        "Diagrama del Modelo del Dominio y recuadro de clases conceptuales, atributos y descripción.",
      bloques: [
        {
          subtitulo: "4. Modelo del Dominio",
          parrafos: [
            "Clases conceptuales del mundo real, con atributos, asociaciones y cardinalidades. No llevan métodos.",
          ],
          imagenKey: "a3-dominio-img",
          labelImagen: "Diagrama del Modelo del Dominio",
          tabla: {
            encabezados: ["Clase Conceptual", "Atributos / Asociaciones Clave", "Descripción en el Dominio"],
            filas: [
              [
                "ProveedorIngenio",
                "cuit, razonSocial, domicilio, telefono, localidad",
                "Empresa ingenio que abastece bolsas de 50 kg y emite remitos.",
              ],
              [
                "RemitoRecepcion",
                "nroRemito, fechaEmision, fechaRecepcion, estadoRemito, observaciones",
                "Comprobante de ingreso de materia prima emitido por el proveedor.",
              ],
              [
                "ComprobanteRecepcion",
                "nroComprobante, fechaAsignacion, horaAsignacion, legajoOperario",
                "Respaldo interno de asignación de depósito al lote recepcionado.",
              ],
              [
                "LoteMateriaPrima",
                "nroLote, nroLoteOrigen, fechaIngreso, cantBolsas50kg, stockactualBolsas, pesoTotalkg, estadoLote",
                "Lotes de bolsas de 50 kg recibidos y controlados en el dominio.",
              ],
              [
                "Deposito",
                "idDeposito, nombre, sector, capacidadkg, responsable",
                "Espacio físico y sectores/pasillos con capacidad disponible para almacenar.",
              ],
              [
                "MaquinaFraccionadora",
                "codigoMaquina, estado",
                "Maquinaria encargada del fraccionamiento del azúcar en la planta.",
              ],
              [
                "OrdenProduccion",
                "nroOrden, fecha, turno, bolsas50kg",
                "Registro de fraccionamiento en 1 kg y armado de fardos de 10 kg por turno.",
              ],
              [
                "LoteProductoTerminado",
                "nroLoteFardo, fechaEnvasado, cantBolsas1kg, stockFardos, tipoDeProducto, pesoFardoKg",
                "Lotes de fardos de 10 kg (bolsas de 1 kg) disponibles por turno y lote.",
              ],
              [
                "BajaPorAveria",
                "idBaja, fecha, motivo, cantidadBajaKg, autorizadoPor",
                "Egreso de MP o PT por rotura, humedad, contaminación o barrido autorizado por Supervisor.",
              ],
              [
                "Clientes",
                "idCliente, razonSocial, tipoCliente",
                "Compradores de fardos de 10 kg o clientes especiales de barrido.",
              ],
              [
                "Venta",
                "nroVenta, fecha, hora, turno, montoTotal, tipoVenta, estadoVenta",
                "Operación comercial de salida de mercadería y registro de cobro/ingreso.",
              ],
              [
                "DetalleVenta",
                "cantidadVendida, precioUnitario, subtotal",
                "Desglose de cantidades, precio unitario y subtotal de cada venta.",
              ],
              [
                "Empleado",
                "legajo, nombre, rol",
                "Personal y usuarios del sistema con sus roles y legajos.",
              ],
              [
                "ReporteEstrategico",
                "nroReporte, fechaEmision, periodoDesde, periodoHasta, totalStockMP, totalFardosDisp, totalMermasKg, totalVentasMonto",
                "Informe gerencial consolidado de stock, producción, mermas y ventas.",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "a3-dss",
      codigo: "II.5",
      titulo: "Diagramas de Secuencia del Sistema (DSS)",
      resumen:
        "Diagramas de Secuencia del Sistema (DSS) de cada uno de los 6 casos de uso.",
      bloques: [
        {
          subtitulo: "5. Diagramas de Secuencia del Sistema (DSS)",
          parrafos: [
            "El sistema se trata como una caja negra: solo se muestran los eventos que el actor envía y las respuestas del sistema.",
          ],
          imagenKey: "a3-dss-cu1",
          labelImagen: "DSS Caso de Uso 1: Registrar Recepción de Materia Prima",
        },
        {
          subtitulo: "DSS – Caso de uso 2: Emitir Comprobante de Recepción y Asignar Depósito",
          soloImagen: true,
          imagenKey: "a3-dss-cu2",
          labelImagen: "DSS Caso de Uso 2: Emitir Comprobante de Recepción y Asignar Depósito",
        },
        {
          subtitulo: "DSS – Caso de uso 3: Registrar Fraccionamiento y Producción de Fardos",
          soloImagen: true,
          imagenKey: "a3-dss-cu3",
          labelImagen: "DSS Caso de Uso 3: Registrar Fraccionamiento y Producción de Fardos",
        },
        {
          subtitulo: "DSS – Caso de uso 4: Registrar Baja por Avería o Merma",
          soloImagen: true,
          imagenKey: "a3-dss-cu4",
          labelImagen: "DSS Caso de Uso 4: Registrar Baja por Avería o Merma",
        },
        {
          subtitulo: "DSS – Caso de Uso 5: <Registrar Venta de Fardos de 10 kg>",
          soloImagen: true,
          imagenKey: "a3-dss-cu5",
          labelImagen: "DSS Caso de Uso 5: Registrar Venta de Fardos de 10 kg",
        },
        {
          subtitulo: "DSS – Caso de Uso 6: <Emitir Reporte Estratégico>",
          soloImagen: true,
          imagenKey: "a3-dss-cu6",
          labelImagen: "DSS Caso de Uso 6: Emitir Reporte Estratégico",
        },
      ],
    },
    {
      id: "a3-contratos",
      codigo: "II.6",
      titulo: "Contratos de operación",
      resumen:
        "Contratos 1 a 11: operación, referencia cruzada, precondiciones y postcondiciones.",
      bloques: [
        {
          subtitulo: "6. Contratos de operación",
          parrafos: [
            "Describen qué cambió en los objetos del Modelo del Dominio después de ejecutar cada operación del sistema.",
          ],
          items: [
            {
              etiqueta: "Contrato 1 — confirmarRecepcion () [CU-01]",
              texto: "",
              lineas: [
                "Precondición: remito ingresado y validado.",
                'Postcondiciones: se crea instancia de RemitoRecepcion asociada a ProveedorIngenio; FechaRecepcion = fecha actual; se crea LoteMateriaPrima asociado a RemitoRecepcion con CantBolsas50kg, PesoTotalKg calculado y EstadoLote = "Pendiente de Ubicación".',
              ],
            },
            {
              etiqueta: "Contrato 2 — asignarUbicacion() [CU-02]",
              texto: "",
              lineas: [
                "Precondición: lote pendiente de ubicación y capacidad disponible en depósito.",
                'Postcondición: LoteMateriaPrima se asocia a Depósito; EstadoLote = "Almacenado"; se crea ComprobanteRecepcion asociado a LoteMateriaPrima con FechaAsignacion = fecha actual y LegajoOperario del operario de turno.',
              ],
            },
            {
              etiqueta: "Contrato 3 — ingresarDatos(turno, codigoLote, cantVolcada, cantFardos) [CU-03]",
              texto: "",
              lineas: [
                "Precondiciones: existe LoteMateriaPrima con nroLote = codigoLote y stockActualBolsas ≥ cantVolcada.",
                "Postcondiciones: se crea OrdenProduccion (op) con fecha actual, turno y bolsas50kgConsumidas = cantVolcada; se resta cantVolcada a LoteMateriaPrima.stockActualBolsas; se crea LoteProductoTerminado (lpt) con fechaEnvasado actual y cantFardosDisp10kg = cantFardos; op se asocia a LoteMateriaPrima, lpt y MaquinaFraccionadora.",
              ],
            },
            {
              etiqueta: "Contrato 4 — ingresarDatosBaja(lote, cantidadKg, motivo) [CU-04]",
              texto: "",
              lineas: [
                "Precondiciones: existe lote indicado con stock ≥ cantidadKg.",
                "Postcondiciones: se crea instancia b de BajaPorAveria pendiente de autorización con fecha actual, motivo y cantidadBajaKg, asociada al lote afectado.",
              ],
            },
            {
              etiqueta: "Contrato 5 — ingresarCredenciales(legajo, pin) [CU-04]",
              texto: "",
              lineas: [
                "Precondiciones: existe instancia b de BajaPorAveria pendiente y legajo/PIN corresponden a Supervisor habilitado.",
                "Postcondiciones: b.autorizadoPor = legajo; se descuenta cantidadBajaKg del stock del lote afectado sin quedar negativo; baja b registrada definitivamente.",
              ],
            },
            {
              etiqueta: "Contrato 6 — iniciarRegistroVenta() [CU-05]",
              texto: "",
              lineas: [
                "Precondiciones: Personal de Finanzas autenticado.",
                "Postcondiciones: se crea instancia de Venta con FechaVenta = Fecha Actual y asociada a PersonalFinanzas.",
              ],
            },
            {
              etiqueta: "Contrato 7 — ingresarDatosVenta(datosCliente, cantidadFardos10Kg, formaPago) [CU-05]",
              texto: "",
              lineas: [
                "Precondiciones: venta en curso.",
                "Postcondiciones: Venta se asocia con Cliente (existente o nuevo); CantidadFardos10Kg y FormaPago actualizados; Venta asociada con ProductoTerminado (fardos de 10 kg).",
              ],
            },
            {
              etiqueta: "Contrato 8 — registrarVenta() [CU-05]",
              texto: "",
              lineas: [
                "Precondiciones: venta en curso con cliente, cantidad y forma de pago ingresados, y cantidad solicitada ≤ stock disponible.",
                "Postcondiciones: ImporteTotal = cantidadFardos10Kg × precio por fardo; se crea IngresoEconomico asociado a Venta; StockFardos disminuye según cantidad vendida; FechaUltimaActualizacion de Inventario = Fecha Actual; se crea ComprobanteVenta asociado a Venta.",
              ],
            },
            {
              etiqueta: "Contrato 9 — ingresarParametrosConsulta(fechaDesde, fechaHasta, indicadores) [CU-06]",
              texto: "",
              lineas: [
                "Precondiciones: Gerente General autenticado y existen registros en el rango de fechas.",
                'Postcondiciones: se crea PlanillaAdministrativa con TipoOperacion = "Reporte Estratégico Unificado", Observaciones con resumen de LoteMateriaPrima, LoteProductoTerminado, BajaPorAveria y Venta, asociada a dichas entidades.',
              ],
            },
            {
              etiqueta: "Contrato 10 — emitirDocumentoReporte(formatoSalida) [CU-06]",
              texto: "",
              lineas: [
                "Precondiciones: reporte estratégico unificado en curso.",
                "Postcondiciones: Fecha de PlanillaAdministrativa = Fecha Actual; se asocia con Empleado (Gerente General) e Inventario; FechaActualizacion de Inventario = Fecha Actual.",
              ],
            },
            {
              etiqueta: "Contrato 11 — generarReporteEstrategico(fechaDesde, fechaHasta, indicadores, formatoSalida) [CU-06]",
              texto: "",
              lineas: [
                "Precondiciones: Gerente General autenticado y existen movimientos en las fechas ingresadas.",
                'Postcondiciones: se crea PlanillaAdministrativa con Fecha = Fecha Actual, TipoOperacion = "Reporte Estratégico Consolidado", Observaciones con resumen consolidado, asociada a Empleado (Gerente General) e Inventario, y FechaActualizacion de Inventario = Fecha Actual.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: "a3-estados",
      codigo: "II.7",
      titulo: "Diagrama de Transición de Estados",
      resumen:
        "Diagramas de transición de estados arriba y tablas de estados/transiciones debajo para LoteMateriaPrima, LoteProductoTerminado, Registro de Venta y Reporte Estratégico.",
      bloques: [
        {
          subtitulo: "7. Diagrama de Transición de Estados — LoteMateriaPrima",
          imagenKey: "a3-estados-mp",
          labelImagen: "Diagrama de Transición de Estados (LoteMateriaPrima)",
          tabla: {
            encabezados: ["Estado Actual", "Transición"],
            filas: [
              ["Creación", "1. El operario ingresa el detalle"],
              ["Registrado", "2. El sistema confirma el remito"],
              ["Pendiente de Ubicación", "3. El operario asigna la ubicación y genera el comprobante"],
              ["Almacenado", "4. Se finaliza la operación"],
            ],
          },
        },
        {
          subtitulo: "Ciclo de vida del objeto LoteProductoTerminado",
          imagenKey: "a3-estados-pt",
          labelImagen: "Diagrama de Estados: LoteProductoTerminado",
          tabla: {
            encabezados: ["Estado", "Significado", "Evento que lo origina"],
            filas: [
              [
                "En Producción / Fraccionando",
                "Se está realizando el fraccionamiento en bolsas de 1 kg y el armado de fardos de 10 kg en el turno.",
                "1. Se inicia el registro de producción del turno",
              ],
              [
                "Generado / Disponible",
                "El lote de fardos de 10 kg ya fue registrado y está disponible en stock para su despacho o venta.",
                "2. El sistema valida y registra el lote de producto terminado",
              ],
              [
                "Descontado / Vendido",
                "Las unidades del lote fueron vendidas o dadas de baja y descontadas del inventario disponible.",
                "3. Se confirma la venta o baja del lote",
              ],
              [
                "Agotado / Finalizado",
                "El stock disponible del lote llegó a cero y se cierra su ciclo operativo.",
                "4. Se completa el egreso total del lote",
              ],
            ],
          },
        },
        {
          subtitulo: "Ciclo de vida del Registro de Venta",
          imagenKey: "a3-estados-venta",
          labelImagen: "Diagrama de Estados: Registro de Venta",
          tabla: {
            encabezados: ["Estado", "Significado", "Evento que lo origina"],
            filas: [
              [
                "Iniciada",
                "El personal de finanzas abre el registro de venta e ingresa los datos del cliente y la cantidad solicitada.",
                "1. Se inicia el registro de venta",
              ],
              [
                "En Validación",
                "El sistema verifica que exista stock suficiente de fardos de 10 kg en el depósito sin generar stock negativo.",
                "2. Se valida disponibilidad de stock",
              ],
              [
                "Registrada",
                "La venta es aprobada, se calcula el importe total, se descuenta el stock y se emite el comprobante.",
                "3. Se confirma la venta y se emite comprobante",
              ],
              [
                "Cancelada / Finalizada",
                "La operación concluye o se anula si no hay stock suficiente o se cancela antes de confirmar.",
                "4. Se finaliza o cancela la operación",
              ],
            ],
          },
        },
        {
          subtitulo: "Ciclo de Reporte Estratégico",
          imagenKey: "a3-estados-reporte",
          labelImagen: "Diagrama de Estados: Reporte Estratégico",
          tabla: {
            encabezados: ["Estado", "Significado", "Evento que lo origina"],
            filas: [
              [
                "Gerente solicita Reporte",
                "El Gerente General solicita el reporte estratégico y define los parámetros.",
                "1. Gerente solicita reporte",
              ],
              [
                "Consultando Datos",
                "El sistema valida los datos y consolida la información en tiempo real.",
                "2. Sistema unifica información",
              ],
              [
                "Generado",
                "El reporte estratégico ya fue procesado y se muestra en pantalla listo para su emisión.",
                "3. Se emite documento digital o impreso",
              ],
              [
                "Estado final",
                "Se completó la emisión y se entregó el comprobante o archivo al gerente.",
                "4. Se confirma la emisión final",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "a3-analisis",
      codigo: "II.8",
      titulo: "Modelo de Análisis",
      resumen:
        "Diagramas del Modelo de Análisis (Boundary, Control y Entity) para los 6 casos de uso.",
      bloques: [
        {
          subtitulo: "8. Modelo de Análisis — Caso de Uso 1",
          parrafos: [
            "Clases Boundary, Control y Entity del Caso de Uso 1 <Registrar Recepción de Materia Prima>.",
          ],
          imagenKey: "a3-analisis-cu1",
          labelImagen: "Modelo de Análisis – Caso de Uso 1 (MA1)",
        },
        {
          subtitulo: "Modelo de Análisis – Caso de Uso 2",
          soloImagen: true,
          imagenKey: "a3-analisis-cu2",
          labelImagen: "Modelo de Análisis – Caso de Uso 2 (MA2)",
        },
        {
          subtitulo: "Modelo de Análisis – Caso de Uso 3",
          soloImagen: true,
          imagenKey: "a3-analisis-cu3",
          labelImagen: "Modelo de Análisis – Caso de Uso 3 (MA3)",
        },
        {
          subtitulo: "Modelo de Análisis – Caso de Uso 4",
          soloImagen: true,
          imagenKey: "a3-analisis-cu4",
          labelImagen: "Modelo de Análisis – Caso de Uso 4 (MA4)",
        },
        {
          subtitulo: "Modelo de Análisis – Caso de Uso 5",
          soloImagen: true,
          imagenKey: "a3-analisis-cu5",
          labelImagen: "Modelo de Análisis – Caso de Uso 5 (MA5)",
        },
        {
          subtitulo: "Modelo de Análisis – Caso de Uso 6",
          soloImagen: true,
          imagenKey: "a3-analisis-cu6",
          labelImagen: "Modelo de Análisis – Caso de Uso 6 (MA6)",
        },
      ],
    },
  ],

  "avance-4": [
    {
      id: "a4-1",
      codigo: "1",
      titulo: "Introducción",
      resumen:
        "Historial de revisiones, 1.1. Descripción de la organización, 1.2. Situación actual y problema y 1.3. Objetivo y alcance del sistema.",
      bloques: [
        {
          subtitulo: "Historial de revisiones",
          tabla: {
            encabezados: ["Fecha", "Versión", "Descripción", "Autor"],
            filas: [
              ["08/07/2026", "1.0", "Relevamiento inicial de la organización y definición del problema", "Grupo de trabajo"],
              ["23/09/2026", "1.0", "Documentación del alcance y los requisitos del sistema", "Grupo de trabajo"],
              ["29/10/2026", "1.0", "Análisis funcional y modelado del sistema", "Grupo de trabajo"],
              ["Noviembre de 2026", "1.0", "Informe de viabilidad, glosario, conclusión, referencias y anexos", "Grupo de trabajo"],
            ],
          },
        },
        {
          subtitulo: "1. Introducción",
          parrafos: [
            "El presente documento desarrolla el análisis de viabilidad del proyecto “Sistema de Control de Stock y Ventas” para Delmic Azúcar. Se describen las características de la organización, la situación actual de sus procesos y la solución informática propuesta, junto con la evaluación técnica, económica y operacional, la planificación del proyecto, el glosario, las conclusiones y las referencias.",
          ],
        },
        {
          subtitulo: "1.1. Descripción de la organización",
          parrafos: [
            "Delmic Azúcar es una empresa que se dedica al fraccionamiento y comercialización de azúcar bajo su propia marca. El nombre combina “Del”, por Delfín, y “Mic”, por Micaela, en homenaje a los abuelos del dueño, quienes eran agricultores. La organización busca crecer de manera sostenida, ampliar clientes y fortalecer su presencia comercial, con la perspectiva de expandirse a nivel nacional. Su actividad se basa en ofrecer azúcar de calidad, cuidar la presentación del producto, mantener precios competitivos y construir buenas relaciones comerciales con clientes y proveedores. Entre sus objetivos se encuentran aprovechar la capacidad de las dos máquinas fraccionadoras, incrementar las ventas y modernizar progresivamente sus procesos internos.",
            "La actividad comprende la recepción de bolsas de azúcar de 50 kg provenientes del ingenio, su fraccionamiento en bolsas de 1 kg, el armado de fardos de 10 kg para su almacenamiento y en algunos casos armado de Palets con fardos de 10kg para su posteriores comercializaciones. La empresa cuenta con dos máquinas fraccionadoras y un autoelevador denominado “Sampi”. Su estructura está integrada por 7 personas: el jefe, gerente general y cinco trabajadores vinculados con la producción y el movimiento de mercadería.",
          ],
        },
        {
          subtitulo: "1.2. Situación actual y problema",
          parrafos: [
            "Actualmente, el control de inventario y los movimientos de entrada y salida se realizan manualmente mediante registros en papel. El área de finanzas registra las cantidades ingresadas y vendidas, y actualiza las existencias descontando manualmente las ventas. Esto dificulta la consulta inmediata del stock, el seguimiento de los movimientos y la disponibilidad de información unificada para la toma de decisiones.",
          ],
        },
        {
          subtitulo: "1.3. Objetivo y alcance del sistema",
          parrafos: [
            "El sistema propuesto permitirá informatizar el registro de recepción de materia prima, la asignación de ID (Nro de identificación) en depósito, la producción de fardos, las bajas por avería o merma, las ventas y la emisión de reportes estratégicos.",
            "El alcance comprende los procesos internos de la organización desde la recepción de las bolsas de azúcar de 50 kg hasta el registro de la producción, el almacenamiento de los fardos de 10 kg y Palets, las bajas y las ventas.",
            "Quedando afuera del alcance la cosecha y recolección de la caña de azúcar, la fabricación del azúcar, su fraccionamiento inicial en bolsas de 50 kg y los controles de calidad y humedad realizados por el ingenio. Tampoco se contempla la distribución y el transporte externo hacia los clientes ni la comercialización externa del azúcar de barrido.",
          ],
        },
      ],
    },
    {
      id: "a4-2",
      codigo: "2",
      titulo: "Informe de viabilidad",
      resumen:
        "Viabilidad técnica, económica (recuadros de hardware, software, totales y personal), operacional, gestión, riesgos, Diagrama de Gantt (26 semanas) y Proceso Unificado.",
      bloques: [
        {
          subtitulo: "2.1. Viabilidad técnica — 2.1.1. Recursos de hardware",
          accesoRapidoGantt: true,
          tabla: {
            encabezados: ["Tecnología", "Recursos y características"],
            filas: [
              ["Tecnologías de entrada de datos", "2 Lectores de Código de Barra. 1 Maquina Contadora de Billetes."],
              ["Tecnologías de salida", "1 Impresora."],
              ["Tecnologías de procesamiento", "—"],
              ["Tecnologías de almacenamiento", "—"],
              ["Tecnologías de comunicaciones", "Red (tipo Wifi)"],
              ["Equipamiento operativo", "2 Máquinas fraccionadoras. 1 autoelevador / “Sampi”."],
              ["Puesto en red", "1 PC estándar conectadas en red"],
            ],
          },
        },
        {
          subtitulo: "2.1.2. Recursos de software",
          tabla: {
            encabezados: ["Recurso", "Descripción"],
            filas: [
              ["Sistema operativo", "La empresa cuenta con un Sistema Operativo Sin Licencia"],
              ["Lenguaje de programación", "—"],
              ["Antivirus y seguridad", "Antivirus instalado y actualizado en el equipo de la planta"],
              ["Base de datos", "—"],
            ],
          },
        },
        {
          subtitulo: "2.2. Viabilidad económica — 2.2.1. Estimación de costos de hardware",
          tabla: {
            encabezados: ["Recursos de hardware", "Costos ($)", "Proveedor", "Garantía / soporte"],
            filas: [
              ["Tecnologías de entrada (1 Lector de Codigo de Barra para repuesto)", "$52.000", "MercadoLibre", "—"],
              ["Tecnologías de salida (1 impresoras EcoTank, 1 Posnet)", "$550.000", "MercadoLibre", "1 Año"],
              ["Tecnologías de procesamiento ()", "—", "—", "—"],
              ["Tecnologías de almacenamiento ()", "—", "—", "—"],
              ["Tecnologías de comunicaciones ()", "—", "—", "—"],
              ["2 Tablets Intermedias", "$775.000 c/u", "MercadoLibre", "10 meses"],
              ["1 PCs Completas Intermedias con Sistema Operativo incluido", "$700.000", "MercadoLibre", "1 Año"],
              ["Costo total de hardware", "$2.852.000", "—", "—"],
            ],
          },
        },
        {
          subtitulo: "2.2.2. Estimación de costos del software a adquirir y 2.2.2.a - Costos totales",
          tabla: {
            encabezados: ["Software", "Licencia ($)", "Cantidad", "Tiempo / observaciones"],
            filas: [
              ["Sistema operativo", "$259.999", "1", "Vigente"],
              ["Lenguaje de Programacion", "—", "—", "—"],
              ["Antivirus / seguridad", "$0 (ya instalado)", "Equipo Existente", "Vigente"],
              ["Costo total de software", "$259.999", "—", "—"],
            ],
          },
        },
        {
          subtitulo: "2.2.2.a - Costos totales",
          tabla: {
            encabezados: ["Concepto", "Monto Total"],
            filas: [
              ["Costo Total de Hardware", "$2.852.000"],
              ["Costo Total de Software", "$259.999"],
            ],
          },
        },
        {
          subtitulo: "2.2.3. Estimación de costos del personal",
          tabla: {
            encabezados: ["Equipo de desarrollo / usuarios", "Costos ($)", "Cantidad", "Tiempo"],
            filas: [
              ["Gestor del proyecto", "$2.000.000", "1", "4 meses"],
              ["Ingenieros en Sistemas de Información", "$3.000.000", "1", "4 meses"],
              ["Analistas de Sistemas", "—", "—", "—"],
              ["Programadores", "$1.000.000 c/u", "2", "4 meses"],
              ["Arquitecto de Sistemas", "—", "—", "—"],
              ["Usuarios finales de la organización", "Sin costo adicional", "7", "—"],
              ["Costo total de personal", "$7.000.000", "11", "4 meses"],
            ],
          },
        },
        {
          subtitulo: "2.2.3.a - Costos del personal y Tiempo Total (5 días/sem · 4 meses)",
          tabla: {
            encabezados: [
              "Equipo de desarrollo / usuarios",
              "Costo por Hora",
              "Horas Semanales (6 hs x dia)",
              "Semanas",
              "Tiempo Total en Horas",
            ],
            filas: [
              ["Gestor del proyecto", "$4.166,67", "30hs", "16", "480 hs"],
              ["Ingenieros en Sistemas de Información", "$6.250,00", "30hs", "16", "480 hs"],
              ["Costo total de personal", "$5.000.000", "—", "—", "—"],
            ],
          },
        },
        {
          subtitulo: "2.2.3.a - Costos del personal y Tiempo Total (3 días/sem x 4 hs · 4 meses)",
          tabla: {
            encabezados: [
              "Equipo de desarrollo / usuarios",
              "Costo por Hora",
              "Horas Semanales (4 hs x dia)",
              "Semanas",
              "Tiempo Total en Horas",
            ],
            filas: [
              ["2 Programadores", "$5.208,33", "12 hs", "16", "192 hs"],
              ["Costo total de personal", "$2.000.000", "—", "—", "—"],
            ],
          },
        },
        {
          subtitulo: "2.3. Viabilidad operacional",
          parrafos: [
            "La organización está integrada por nueve personas: el jefe de la empresa, una encargada de finanzas y siete trabajadores que realizan tareas de producción y movimiento de mercadería. Una persona tiene asignada la operación del autoelevador “Sampi”, mientras que otras actividades, como el control de tolva y distintas tareas de producción, se realizan de manera rotativa.",
            "Usuarios y responsabilidades: Operario de Depósito (recepción de MP, asignación de ubicación a lotes, comprobante interno); Operario de Producción (fraccionamiento, producción de fardos, bajas por avería o merma); Supervisor (autoriza bajas mediante legajo y PIN); Personal de Finanzas (ventas de fardos de 10 kg y consulta comercial); Gerente General (reportes estratégicos de MP, PT, mermas y ventas).",
            "El gerente general concentra las decisiones finales relacionadas con la compra de insumos y supervisa el estado general de la producción y la distribución. Desde el punto de vista operacional, el sistema se integra con las tareas habituales y requiere demostraciones y capacitación.",
          ],
        },
        {
          subtitulo: "2.4. Gestión del proyecto",
          parrafos: [
            "La gestión del proyecto se organiza bajo las prácticas del Proceso Unificado (Inicio, Elaboración, Construcción y Transición) con seguimiento semanal, validación con los responsables de Delmic Azúcar y control de entregables del TFI.",
          ],
          tabla: {
            encabezados: ["Aspecto de Gestión", "Definición y Alcance en el Proyecto"],
            filas: [
              [
                "Marco de trabajo y fases",
                "Proceso Unificado (UP) estructurado en Inicio, Elaboración, Construcción y Transición, articulado con el cronograma general del TFI (Semana 1 a Semana 26) y el ciclo de desarrollo estimado de 4 meses.",
              ],
              [
                "Equipo y roles del proyecto",
                "Grupo 8 (Comisión 2KA01 – UTN FRT): Christian Matías Abregú, Valentina Medina, Rocío Candela Reinoso y Juan Pablo Valdez, bajo supervisión docente de la Ing. Adriana Sueldo y el Ing. Roberto Elías.",
              ],
              [
                "Coordinación con la organización",
                "Relevamiento, validación de circuitos y capacitación operativa con el Gerente General / Jefe, la Encargada de Finanzas, el Supervisor y el personal de planta y depósito (7 trabajadores).",
              ],
              [
                "Control de avance y entregables",
                "Seguimiento por hitos y entregables (Avances 1 a 4: Documento de la Empresa, Visión, Especificación Complementaria, Casos de Uso, Modelo del Dominio, DSS, Contratos, Estados, Modelo de Análisis, Viabilidad, Glosario y Gantt).",
              ],
              [
                "Comunicación y gestión de cambios",
                "Reuniones periódicas del equipo para revisar observaciones docentes, ajustar reglas de negocio (stock mínimo, FIFO, autorización de mermas y no stock negativo) y preparar la transición desde las planillas manuales.",
              ],
            ],
          },
        },
        {
          subtitulo: "2.5. Estudio de riesgos del proyecto",
          tabla: {
            encabezados: ["Tipo de riesgo", "Posible riesgo"],
            filas: [
              [
                "Tecnológico",
                "Inconsistencias en el descuento de inventario durante el registro de producción (consumo de bolsas de 50 kg) o ventas, permitiendo la generación de stock negativo. Asimismo, existe riesgo de pérdida de integridad de los datos ante cortes de suministro eléctrico o caídas del sistema durante el procesamiento de transacciones.",
              ],
              [
                "Personal",
                "Incumplimiento del cronograma de desarrollo por indisponibilidad de los stakeholders clave (Gerente, Supervisor u Operarios) al momento de validar los flujos de trabajo actuales (ej. circuitos de ventas y autorización de mermas).",
              ],
              [
                "Organizacional",
                "Resistencia al cambio por parte del personal de planta (operarios de depósito y producción), quienes podrían prolongar el uso del sistema obsoleto basado en planillas de papel debido a una falta de adaptación o desconfianza en el nuevo Sistema de Gestión Automatizado (SGA).",
              ],
              [
                "Requerimientos",
                "Ambigüedad u omisión de detalles en las reglas de negocio, como la falta de precisión técnica sobre el volumen de materia prima volcada por turno en las tolvas de las fraccionadoras o los criterios exactos para la contabilización y descarte del azúcar de barrido.",
              ],
              [
                "Herramientas",
                "Inestabilidad en la infraestructura de hardware y conectividad en el entorno industrial de la planta, incluyendo fallos de red en las tablets o PCs del sector de envasado, y errores de hardware en los periféricos (impresoras) al momento de emitir comprobantes físicos de baja o recepción.",
              ],
            ],
          },
        },
        {
          subtitulo: "2.6. Calendario del proyecto – Diagrama de Gantt",
          parrafos: [
            "Grupo 8 | Sistema de Gestión Logística y Distribución de Delmic Azúcar (Semana 1: 08/06/26 – Semana 26: 02/12/26 · 178 días). Tocá «Pantalla completa» para verlo grande sobre toda la pantalla.",
          ],
          seccionInternaGantt: true,
        },
        {
          subtitulo: "2.7. Marco de desarrollo – Proceso Unificado",
          parrafos: [
            "El proyecto adopta como marco de referencia el Proceso Unificado, organizado en las fases de Inicio, Elaboración, Construcción y Transición.",
          ],
          tabla: {
            encabezados: [
              "Disciplinas",
              "Disciplina / artefacto",
              "Inicio",
              "Elaboración",
              "Construcción",
              "Transición",
            ],
            filas: [
              ["Modelado del negocio", "Modelo del dominio", "—", "c", "—", "—"],
              [
                "Requisitos",
                "Modelo de caso de usos · Visión · Especificación complementaria · Glosario",
                "cccc",
                "rrrr",
                "—",
                "—",
              ],
              ["Análisis y diseño", "Modelo del análisis", "—", "c", "—", "—"],
              ["Implementación", "Modelo de implementación", "—", "c", "r", "r"],
              ["Gestion de proyecto", "Plan de desarrollo · Informe de viabilidad", "cc", "r", "r", "r"],
              ["Pruebas", "Modelo de Prueba", "—", "c", "r", "—"],
              ["Entorno", "Marco de Desarrollo", "c", "r", "—", "—"],
            ],
          },
        },
      ],
    },
    {
      id: "a4-3",
      codigo: "3",
      titulo: "Glosario",
      resumen:
        "3.1 Introducción (Propósito, Alcance, Referencias); 3.2 Definiciones; 3.3 Diccionario de Datos.",
      bloques: [
        {
          subtitulo: "3.1 Introducción",
          items: [
            {
              etiqueta: "Propósito",
              texto:
                "Proveer la estructura y definición estandarizada de los términos y entidades de negocio del SGA para Delmic Azúcar, estableciendo un lenguaje común entre stakeholders y equipo técnico.",
            },
            {
              etiqueta: "Alcance",
              texto:
                "Abarca todos los subsistemas del SGA: Gestión de Recepción de Materia Prima, Gestión de Producción, Gestión de Ventas y Finanzas, y Gestión de Reportes Gerenciales.",
            },
            {
              etiqueta: "Referencias",
              texto:
                "Documento Visión (Versión 1.0) - Delmic Azúcar; Especificación Complementaria (Versión 1.0) - Delmic Azúcar; Metodología del Proceso Unificado (Avance 3) - Modelo del Dominio.",
            },
          ],
        },
        {
          subtitulo: "3.2 Definiciones",
          tabla: {
            encabezados: ["Término", "Definición / Información", "Alias"],
            filas: [
              [
                "Azúcar de Barrido",
                "Azúcar que se derrama accidentalmente en la planta de producción o depósito. Se recoge por limpieza pero no es apta para la comercialización como producto de primera calidad, debiendo registrarse formalmente como una pérdida.",
                "Derrame, descarte.",
              ],
              [
                "Baja por Avería",
                "Procedimiento mediante el cual se registra el egreso definitivo de mercadería que ha sufrido daños (rotura, humedad, contaminación o barrido). Modifica el inventario y requiere obligatoriamente autorización de un Supervisor mediante PIN.",
                "Merma, descarte, baja.",
              ],
              [
                "Fardo de 10 kg",
                "Presentación final del producto terminado que comercializa la empresa. Consiste en un empaque mayor que agrupa exactamente 10 bolsas individuales de 1 kg de azúcar.",
                "Bulto, producto final.",
              ],
              [
                "Fraccionamiento",
                "Proceso industrial mediante el cual la materia prima a granel (bolsas de 50 kg) es volcada en la tolva de la maquinaria para ser dividida y envasada en bolsas menores (1 kg) y posteriormente agrupada en fardos.",
                "Envasado, producción.",
              ],
              [
                "Lote de Origen",
                "Agrupación de bolsas de materia prima provenientes del proveedor (Ingenio). Se identifican bajo un mismo código de trazabilidad ingresado al momento de validar el remito de recepción.",
                "Lote proveedor, lote MP.",
              ],
            ],
          },
        },
        {
          subtitulo: "3.3 Diccionario de Datos",
          tabla: {
            encabezados: [
              "Categoría",
              "Nombre del Atributo",
              "Descripción",
              "Formato",
              "Rango de Valores",
            ],
            filas: [
              [
                "Proveedor Ingenio",
                "cuit",
                "Clave Única de Identificación Tributaria del ingenio proveedor para su registro contable.",
                "Alfanumérico (13)",
                "Formato válido de AFIP (ej. 30-XXXXXXXX-X)",
              ],
              [
                "Proveedor Ingenio",
                "razonSocial",
                "Nombre legal o comercial oficial del ingenio al que se le realiza la compra.",
                "Alfanumérico (50)",
                "Cualquier texto válido.",
              ],
              [
                "Remito de Recepción",
                "nroRemito",
                "Número de comprobante comercial emitido por el ingenio que acompaña al cargamento físico.",
                "Alfanumérico (15)",
                "0000-00000000",
              ],
              [
                "Remito de Recepción",
                "estadoRemito",
                "Indicador de seguimiento para conocer si el documento ya fue auditado en el depósito.",
                "Alfanumérico (15)",
                "PENDIENTE / PROCESADO",
              ],
              [
                "Lote Materia Prima",
                "nroLoteOrigen",
                "Identificador original impreso en la bolsa por el ingenio proveedor.",
                "Alfanumérico (30)",
                "Único por proveedor.",
              ],
              [
                "Lote Materia Prima",
                "estadoLote",
                "Situación operativa en la que se encuentra la materia prima en la fraccionadora.",
                "Alfanumérico (25)",
                "PDTE UBICACIÓN / ALMACENADO / CONSUMIDO",
              ],
              [
                "Lote Materia Prima",
                "stockActualBolsas",
                "Cantidad física y real de bolsas de 50 kg disponibles en el depósito para fraccionar.",
                "Numérico Entero",
                ">= 0 (No admite stock negativo, regla 04).",
              ],
              [
                "Baja por Avería",
                "motivo",
                "Clasificación estandarizada del tipo de daño que sufrió la mercadería.",
                "Alfanumérico (25)",
                "ROTURA / HUMEDAD / CONTAMINACIÓN / BARRIDO",
              ],
              [
                "Baja por Avería",
                "autorizadoPor",
                "Registro del empleado con rango de Supervisor que validó y aprobó el descuento de inventario.",
                "Numérico (Legajo)",
                "Legajos con rol Supervisor en tabla de Empleados.",
              ],
              [
                "Lote Producto Terminado",
                "nroLoteFardo",
                "Código autogenerado que incluye datos de trazabilidad de la producción interna.",
                "Alfanumérico (20)",
                "Ej: LOTE-DDMM-TURNO",
              ],
              [
                "Lote Producto Terminado",
                "stockFardos",
                "Cantidad de fardos de 10 kg disponibles para su venta y despacho inmediato.",
                "Numérico Entero",
                ">= 0 (Controlado en Venta).",
              ],
              [
                "Venta",
                "nroVenta",
                "Identificador numérico autoincremental del comprobante de venta emitido.",
                "Alfanumérico (15)",
                "Ej: V-00000",
              ],
              [
                "Venta",
                "estadoVenta",
                "Etapa en la que se encuentra la operación respecto a la validación de stock y cobro.",
                "Alfanumérico (20)",
                "INICIADA / EN VALIDACIÓN / REGISTRADA / CANCELADA",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "a4-4",
      codigo: "4",
      titulo: "Conclusión final y observaciones",
      resumen:
        "Conclusión general de viabilidad del SGA y observaciones de puesta en marcha.",
      bloques: [
        {
          subtitulo: "4. Conclusión final y observaciones",
          parrafos: [
            "Delmic Azúcar recibe bolsas de azúcar de 50 kg, las fracciona en bolsas de 1 kg, arma fardos de 10 kg y los almacena hasta su venta. Lo que vimos en el relevamiento es que hoy todo se registra a mano en planillas de papel: las entradas, las salidas y el stock. Por eso es difícil saber cuánto hay disponible en el momento, seguir la trazabilidad de la mercadería y tener la información reunida para decidir.",
            "A lo largo de los avances analizamos cómo trabaja la empresa y propusimos un Sistema de Control de Stock y Ventas. Con él se registra la recepción de materia prima, la producción por turno, las bajas por avería o merma y las ventas de fardos. También valida las existencias, actualiza el stock automáticamente, emite comprobantes y genera reportes estratégicos para el gerente. Concluimos que el proyecto es viable: la organización es chica, los usuarios y sus responsabilidades están bien definidos y el sistema se adapta a las tareas que ya hacen todos los días.",
            "Creemos que implementar el sistema es una mejora real para la gestión interna de Delmic. Les va a permitir trabajar más ordenados, tener la información al día y tomar mejores decisiones. Además, acompaña lo que la empresa busca: crecer y modernizar sus procesos.",
          ],
          items: [
            {
              etiqueta: "Observación 1",
              texto:
                "Nos parece que el mayor desafío va a ser que el personal de planta deje las planillas de papel. Por eso la puesta en marcha tiene que incluir demostraciones y capacitación.",
            },
            {
              etiqueta: "Observación 2",
              texto:
                "Hay que definir con la empresa cómo se cuenta el azúcar de barrido y cuánta materia prima se vuelca por turno en la tolva, para que las reglas del sistema sean precisas.",
            },
            {
              etiqueta: "Observación 3",
              texto:
                "Antes de usarlo, hay que probar que las tablets, la red y las impresoras funcionen bien en el sector de envasado, porque la conectividad en la planta puede fallar.",
            },
            {
              etiqueta: "Observación 4",
              texto:
                "El análisis se complementa con el modelo de dominio, los diagramas de secuencia, los contratos de operación y el diagrama de estados, que sirven de base para la construcción.",
            },
          ],
        },
      ],
    },
    {
      id: "a4-5",
      codigo: "5",
      titulo: "Bibliografía y referencias",
      resumen:
        "Referencias académicas de análisis, ingeniería de software y modelado UML.",
      bloques: [
        {
          subtitulo: "5. Bibliografía y referencias",
          parrafos: [
            "Las referencias bibliográficas reúne material de análisis y diseño de sistemas, procesos de desarrollo de software, modelado UML, casos de uso, diagramas de secuencia, modelos de dominio y máquinas de estado.",
          ],
          items: [
            {
              texto:
                "Kendall, K. E. y Kendall, J. E. Análisis y diseño de sistemas. Prentice Hall, 8.ª edición. Capítulo 1: Sistemas, roles y metodologías de desarrollo.",
            },
            {
              texto:
                "Sommerville, I. Ingeniería del software. Prentice Hall, 9.ª edición. Capítulo 2: Procesos de software; capítulo 3: Desarrollo ágil de software.",
            },
            {
              texto:
                "Booch, G., Rumbaugh, J. y Jacobson, I. El Lenguaje Unificado de Modelado. Pearson Addison Wesley, 2.ª edición. Capítulo 2: Presentación del UML; capítulo 7: Diagramas; capítulo 22: Máquinas de estado.",
            },
            {
              texto:
                "Larman, C. UML y Patrones, 2.ª edición. Capítulo 6: Modelo de casos de uso; capítulo 9: Representación de los diagramas de secuencia del sistema; capítulo 10: Visualización de conceptos; capítulo 11: Añadir asociaciones; capítulo 12: Añadir atributos; capítulo 13: Añadir detalles con contratos de las operaciones.",
            },
          ],
        },
      ],
    },
    {
      id: "a4-6",
      codigo: "6",
      titulo: "Anexo",
      resumen:
        "6.1 Técnicas de recolección; 6.2 Entrevista realizada al responsable; 6.3 Observación directa; 6.4 Documentación relevante; 6.5 Documentos del proyecto.",
      bloques: [
        {
          subtitulo: "6.1 Técnicas de recolección de datos",
          items: [
            { texto: "Entrevista semiestructurada al responsable de la empresa (realizada en el 1er avance)." },
            { texto: "Observación directa de los procesos de recepción, fraccionamiento y almacenamiento." },
            { texto: "Relevamiento de la documentación utilizada por la organización (planillas de papel, remitos, registros de producción)." },
            { texto: "Consulta al personal involucrado en las actividades operativas." },
          ],
        },
        {
          subtitulo: "6.2 Entrevista realizada al responsable de la empresa",
          parrafos: [
            "La entrevista completa se encuentra documentada en el Anexo 1 del 1er Avance. A continuación se resumen los puntos más relevantes:",
          ],
          items: [
            { texto: "La empresa tiene 9 personas: el jefe, una encargada de finanzas, un encargado de las máquinas fraccionadoras, un operario del autoelevador “Sampi” y el resto rota en producción (incluido el control de la tolva)." },
            { texto: "Todo el registro de producción, stock y ventas se realiza manualmente en planillas de papel." },
            { texto: "El azúcar derramada (“barrido”) se junta y se vende de forma externa." },
            { texto: "La decisión final sobre compras de insumos la toma el jefe de la empresa." },
            { texto: "El objetivo del año es trabajar al 100% de capacidad con las dos máquinas fraccionadoras actuales." },
            {
              etiqueta: "Conclusión de la entrevista",
              texto:
                "Existen procesos definidos, pero la falta de registro digital genera riesgos de error y demoras en la consulta de stock. Esto justifica la necesidad del sistema propuesto.",
            },
          ],
        },
        {
          subtitulo: "6.3 Observación directa",
          parrafos: [
            "Durante el relevamiento se observó que las tareas de producción y depósito son en su mayoría rotativas, excepto el manejo del autoelevador “Sampi”. Los registros de producción por turno y las mermas se anotan a mano. Esto puede generar discrepancias entre el stock físico y el contable.",
          ],
        },
        {
          subtitulo: "6.4 Documentación relevante",
          tabla: {
            encabezados: ["Documento", "Uso en el proceso", "Observación"],
            filas: [
              ["Remito del proveedor (Ingenio)", "Acredita la recepción de bolsas de 50 kg", "Registro manual"],
              ["Planilla de producción por turno", "Registra bolsas volcadas, fardos armados y merma", "Registro manual"],
              ["Registro de stock / inventario", "Control de entradas y salidas", "Se actualiza restando las ventas a mano"],
              ["Comprobante de venta", "Detalla cantidad de fardos vendidos", "Registro manual"],
            ],
          },
        },
        {
          subtitulo: "6.5 Documentos del proyecto",
          tabla: {
            encabezados: ["Entrega", "Contenido principal", "Estado"],
            filas: [
              ["1.er avance", "Documento de la Empresa, organigrama, alcance del sistema, entrevista, diagrama de límite y BPD", "Entregado y revisado"],
              ["2.° avance", "Documento Visión y Especificación Complementaria", "Entregado"],
              ["3.er avance", "Casos de uso, modelo de dominio, DSS, contratos, estados y modelo de análisis", "Entregado"],
              ["4.° avance", "Informe de viabilidad, glosario, conclusión y anexos", "En curso"],
            ],
          },
        },
      ],
    },
  ],
};

function EscenaAnimadaCasoDeUso({ temaId }: { temaId: string }) {
  const [animando, setAnimando] = useState<boolean>(true);

  const metaEscena: Record<
    string,
    { badge: string; leyenda: string; paso: string }
  > = {
    "a3-cu-1": {
      badge: "Animación · CU-01",
      leyenda: "Camión del ingenio llega y el operario baja bolsas de 50 kg validando remito",
      paso: "50 kg → Remito → Lote",
    },
    "a3-cu-2": {
      badge: "Animación · CU-02",
      leyenda: "Operario y autoelevador 'Sampi' ubican el lote en depósito y emiten comprobante",
      paso: "Pdte. Ubicación → Almacenado",
    },
    "a3-cu-3": {
      badge: "Animación · CU-03",
      leyenda: "Tolva de 50 kg alimenta la fraccionadora para bolsas de 1 kg y fardos de 10 kg",
      paso: "50 kg → 1 kg → Fardo 10 kg",
    },
    "a3-cu-4": {
      badge: "Animación · CU-04 (<<extend>>)",
      leyenda: "Si hay merma o barrido, el Supervisor valida su PIN y se descuenta con control",
      paso: "Merma/Barrido → PIN Supervisor",
    },
    "a3-cu-5": {
      badge: "Animación · CU-05",
      leyenda: "Finanzas valida stock (sin negativo), calcula importe y salen fardos de 10 kg",
      paso: "Stock ≥ Venta → Comprobante",
    },
    "a3-cu-6": {
      badge: "Animación · CU-06",
      leyenda: "El sistema consolida MP, PT, mermas y ventas por rango de fechas para Gerencia",
      paso: "Rango Fechas → Reporte Gerencial",
    },
  };

  const info = metaEscena[temaId];
  if (!info) return null;

  const estadoAnim = animando ? "running" : "paused";

  return (
    <div className="rounded-2xl border border-[#8A5A1E]/25 bg-gradient-to-r from-[#FAF8F4] via-[#F5F1E8] to-[#E8F2FA]/70 p-3.5 sm:p-4">
      <style>{`
        @keyframes delmicCamionVa {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(18px); }
        }
        @keyframes delmicBolsaBaja {
          0% { transform: translate(0px, 0px) scale(1); opacity: 1; }
          65% { transform: translate(22px, 14px) scale(0.95); opacity: 1; }
          85% { transform: translate(22px, 16px) scale(0.9); opacity: 0.25; }
          100% { transform: translate(0px, 0px) scale(1); opacity: 1; }
        }
        @keyframes delmicOperarioCamina {
          0%, 100% { transform: translateX(0px) translateY(0px); }
          50% { transform: translateX(12px) translateY(-2px); }
        }
        @keyframes delmicSampiTraslada {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(26px); }
        }
        @keyframes delmicTolvaGota {
          0% { transform: translateY(0px); opacity: 0; }
          25% { opacity: 1; }
          85% { transform: translateY(20px); opacity: 1; }
          100% { transform: translateY(24px); opacity: 0; }
        }
        @keyframes delmicFardoSale {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(16px); }
        }
        @keyframes delmicPulsoSuave {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes delmicBarraCrece {
          0%, 100% { transform: scaleY(0.65); }
          50% { transform: scaleY(1); }
        }
      `}</style>

      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#102B50] px-3 py-0.5 font-mono text-[10px] font-extrabold tracking-wider text-[#E6C99B] uppercase">
            {info.badge}
          </span>
          <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-bold text-[#134E8E]">
            {info.paso}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAnimando((prev) => !prev)}
          className="cursor-pointer rounded-full border border-[#8A5A1E]/30 bg-[#FAF8F4] px-3 py-1 text-[11px] font-extrabold text-[#0F294A] transition-colors duration-150 hover:bg-[#102B50] hover:text-white"
        >
          {animando ? "⏸ Pausar escena" : "▶ Reproducir escena"}
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#8A5A1E]/20 bg-white/80 px-2 py-1.5">
        {temaId === "a3-cu-1" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de recepción de bolsas de 50 kg">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Camión */}
            <g style={{ animation: "delmicCamionVa 3.2s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <rect x="24" y="34" width="76" height="34" rx="5" fill="#102B50" />
              <rect x="100" y="42" width="26" height="26" rx="4" fill="#134E8E" />
              <rect x="108" y="46" width="12" height="10" rx="1.5" fill="#E0F2FE" />
              <circle cx="46" cy="70" r="8" fill="#0F294A" />
              <circle cx="46" cy="70" r="3.5" fill="#E6C99B" />
              <circle cx="112" cy="70" r="8" fill="#0F294A" />
              <circle cx="112" cy="70" r="3.5" fill="#E6C99B" />
            </g>
            {/* Bolsa 50 kg bajando */}
            <g style={{ animation: "delmicBolsaBaja 2.6s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "145px 38px" }}>
              <rect x="134" y="30" width="24" height="20" rx="5" fill="#8A5A1E" />
              <text x="146" y="43" textAnchor="middle" fill="#FAF8F4" fontSize="8" fontWeight="bold">50kg</text>
            </g>
            {/* Personita operario */}
            <g style={{ animation: "delmicOperarioCamina 2.2s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="215" cy="36" r="7" fill="#134E8E" />
              <path d="M215 43 V64 M205 50 L215 47 L225 50 M215 64 L207 80 M215 64 L223 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Remito y Stock */}
            <rect x="280" y="24" width="84" height="46" rx="8" fill="#F5F1E8" stroke="#8A5A1E" strokeWidth="1.5" />
            <text x="322" y="42" textAnchor="middle" fill="#102B50" fontSize="9.5" fontWeight="bold">REMITO OK</text>
            <text x="322" y="57" textAnchor="middle" fill="#8A5A1E" fontSize="8.5" fontWeight="bold">+ Stock MP</text>
            <rect x="395" y="24" width="102" height="46" rx="8" fill="#102B50" />
            <text x="446" y="44" textAnchor="middle" fill="#E6C99B" fontSize="9" fontWeight="bold">LOTE ALTA</text>
            <text x="446" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="8">Pdte. Ubicación</text>
          </svg>
        )}

        {temaId === "a3-cu-2" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de asignación de depósito y comprobante">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Autoelevador Sampi */}
            <g style={{ animation: "delmicSampiTraslada 3s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <rect x="34" y="42" width="54" height="26" rx="5" fill="#134E8E" />
              <rect x="88" y="32" width="7" height="40" rx="2" fill="#102B50" />
              <rect x="95" y="54" width="22" height="16" rx="3" fill="#8A5A1E" />
              <circle cx="48" cy="70" r="7.5" fill="#0F294A" />
              <circle cx="76" cy="70" r="7.5" fill="#0F294A" />
              <text x="61" y="58" textAnchor="middle" fill="#E6C99B" fontSize="7.5" fontWeight="bold">SAMPI</text>
            </g>
            {/* Operario */}
            <g style={{ animation: "delmicOperarioCamina 2.4s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="220" cy="36" r="7" fill="#102B50" />
              <path d="M220 43 V64 M210 51 L220 48 L230 51 M220 64 L212 80 M220 64 L228 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Estantería / Depósito */}
            <rect x="275" y="20" width="110" height="54" rx="8" fill="#F5F1E8" stroke="#102B50" strokeWidth="1.5" />
            <line x1="283" y1="38" x2="377" y2="38" stroke="#8A5A1E" strokeWidth="1.5" />
            <line x1="283" y1="56" x2="377" y2="56" stroke="#8A5A1E" strokeWidth="1.5" />
            <text x="330" y="32" textAnchor="middle" fill="#102B50" fontSize="8.5" fontWeight="bold">SECTOR A · PALLET 1</text>
            <text x="330" y="50" textAnchor="middle" fill="#134E8E" fontSize="8.5" fontWeight="bold">ALMACENADO</text>
            {/* Comprobante */}
            <rect x="408" y="24" width="90" height="46" rx="8" fill="#102B50" />
            <text x="453" y="44" textAnchor="middle" fill="#E6C99B" fontSize="8.5" fontWeight="bold">COMPROBANTE</text>
            <text x="453" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="8">Ubicación OK</text>
          </svg>
        )}

        {temaId === "a3-cu-3" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de fraccionamiento y producción">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Tolva 50 kg */}
            <polygon points="36,22 104,22 82,52 58,52" fill="#102B50" />
            <text x="70" y="36" textAnchor="middle" fill="#E6C99B" fontSize="8.5" fontWeight="bold">TOLVA 50kg</text>
            <circle cx="70" cy="58" r="3.5" fill="#8A5A1E" style={{ animation: "delmicTolvaGota 1.8s linear infinite", animationPlayState: estadoAnim }} />
            {/* Máquina fraccionadora */}
            <rect x="134" y="28" width="96" height="44" rx="7" fill="#134E8E" />
            <text x="182" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">FRACCIONADORA</text>
            <text x="182" y="61" textAnchor="middle" fill="#E6C99B" fontSize="8">Bolsas de 1 kg</text>
            {/* Operario */}
            <g style={{ animation: "delmicOperarioCamina 2.1s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="268" cy="36" r="7" fill="#102B50" />
              <path d="M268 43 V64 M258 50 L268 47 L278 50 M268 64 L260 80 M268 64 L276 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Fardos 10 kg */}
            <g style={{ animation: "delmicFardoSale 2.6s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <rect x="322" y="28" width="174" height="44" rx="8" fill="#F5F1E8" stroke="#8A5A1E" strokeWidth="1.5" />
              <text x="409" y="47" textAnchor="middle" fill="#102B50" fontSize="9.5" fontWeight="bold">FARDO 10 kg (10 × 1 kg)</text>
              <text x="409" y="61" textAnchor="middle" fill="#134E8E" fontSize="8" fontWeight="bold">Lote + Turno + Planilla</text>
            </g>
          </svg>
        )}

        {temaId === "a3-cu-4" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de baja por avería o merma con PIN de supervisor">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Operario */}
            <g style={{ animation: "delmicOperarioCamina 2.4s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="52" cy="36" r="7" fill="#134E8E" />
              <path d="M52 43 V64 M42 50 L52 47 L62 50 M52 64 L44 80 M52 64 L60 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Merma / Barrido */}
            <rect x="96" y="26" width="128" height="44" rx="8" fill="#F5F1E8" stroke="#8A5A1E" strokeWidth="1.5" />
            <text x="160" y="45" textAnchor="middle" fill="#8A5A1E" fontSize="9" fontWeight="bold">AVERÍA / BARRIDO</text>
            <text x="160" y="59" textAnchor="middle" fill="#0F294A" fontSize="8">Rotura · Humedad · Kg</text>
            {/* PIN Supervisor */}
            <g style={{ animation: "delmicPulsoSuave 2.2s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "305px 48px" }}>
              <rect x="248" y="24" width="114" height="48" rx="8" fill="#102B50" />
              <text x="305" y="44" textAnchor="middle" fill="#E6C99B" fontSize="9" fontWeight="bold">SUPERVISOR · PIN</text>
              <text x="305" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">Legajo + ••••</text>
            </g>
            {/* Descuento */}
            <rect x="386" y="26" width="114" height="44" rx="8" fill="#E8F2FA" stroke="#134E8E" strokeWidth="1.5" />
            <text x="443" y="45" textAnchor="middle" fill="#102B50" fontSize="9" fontWeight="bold">BAJA REGISTRADA</text>
            <text x="443" y="59" textAnchor="middle" fill="#134E8E" fontSize="8" fontWeight="bold">Stock ≥ 0 · Comprobante</text>
          </svg>
        )}

        {temaId === "a3-cu-5" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de venta de fardos de 10 kg">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Finanzas / Personita */}
            <g style={{ animation: "delmicOperarioCamina 2.2s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="52" cy="36" r="7" fill="#102B50" />
              <path d="M52 43 V64 M42 50 L52 47 L62 50 M52 64 L44 80 M52 64 L60 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Validación de Stock */}
            <rect x="96" y="24" width="144" height="48" rx="8" fill="#F5F1E8" stroke="#134E8E" strokeWidth="1.5" />
            <text x="168" y="44" textAnchor="middle" fill="#134E8E" fontSize="9" fontWeight="bold">VALIDA STOCK (RN-04)</text>
            <text x="168" y="59" textAnchor="middle" fill="#0F294A" fontSize="8">Fardos 10 kg disponibles</text>
            {/* Fardo en movimiento */}
            <g style={{ animation: "delmicFardoSale 2.5s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <rect x="262" y="28" width="114" height="40" rx="8" fill="#102B50" />
              <text x="319" y="46" textAnchor="middle" fill="#E6C99B" fontSize="9" fontWeight="bold">VENTA + INGRESO</text>
              <text x="319" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="8">Descuenta fardos</text>
            </g>
            {/* Comprobante */}
            <rect x="398" y="24" width="102" height="48" rx="8" fill="#E8F2FA" stroke="#8A5A1E" strokeWidth="1.5" />
            <text x="449" y="45" textAnchor="middle" fill="#102B50" fontSize="9" fontWeight="bold">COMPROBANTE</text>
            <text x="449" y="59" textAnchor="middle" fill="#8A5A1E" fontSize="8" fontWeight="bold">Cliente / Finanzas</text>
          </svg>
        )}

        {temaId === "a3-cu-6" && (
          <svg viewBox="0 0 520 96" className="h-24 w-full" aria-label="Escena animada de reporte estratégico para gerencia">
            <line x1="12" y1="82" x2="508" y2="82" stroke="#102B50" strokeWidth="2.5" strokeLinecap="round" />
            {/* Fuentes consolidándose */}
            <rect x="26" y="22" width="146" height="50" rx="8" fill="#F5F1E8" stroke="#8A5A1E" strokeWidth="1.5" />
            <text x="99" y="40" textAnchor="middle" fill="#102B50" fontSize="8.5" fontWeight="bold">MP · PT · MERMAS · VENTAS</text>
            <text x="99" y="56" textAnchor="middle" fill="#134E8E" fontSize="8">Rango de fechas validado</text>
            {/* Barras animadas del reporte */}
            <g style={{ animation: "delmicPulsoSuave 2.4s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "245px 48px" }}>
              <rect x="196" y="22" width="98" height="50" rx="8" fill="#102B50" />
              <rect x="212" y="44" width="10" height="18" rx="2" fill="#E6C99B" style={{ animation: "delmicBarraCrece 1.8s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "217px 62px" }} />
              <rect x="230" y="36" width="10" height="26" rx="2" fill="#7DD3FC" style={{ animation: "delmicBarraCrece 2.1s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "235px 62px" }} />
              <rect x="248" y="30" width="10" height="32" rx="2" fill="#E6C99B" style={{ animation: "delmicBarraCrece 1.6s ease-in-out infinite", animationPlayState: estadoAnim, transformOrigin: "253px 62px" }} />
              <text x="276" y="49" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="bold">KPIs</text>
            </g>
            {/* Gerente */}
            <g style={{ animation: "delmicOperarioCamina 2.4s ease-in-out infinite", animationPlayState: estadoAnim }}>
              <circle cx="336" cy="36" r="7" fill="#134E8E" />
              <path d="M336 43 V64 M326 50 L336 47 L346 50 M336 64 L328 80 M336 64 L344 80" stroke="#102B50" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Decisión / Exportar */}
            <rect x="374" y="24" width="126" height="48" rx="8" fill="#E8F2FA" stroke="#134E8E" strokeWidth="1.5" />
            <text x="437" y="44" textAnchor="middle" fill="#102B50" fontSize="9" fontWeight="bold">GERENTE GENERAL</text>
            <text x="437" y="59" textAnchor="middle" fill="#134E8E" fontSize="8" fontWeight="bold">PDF / Impresión / Decisión</text>
          </svg>
        )}
      </div>

      <p className="mt-2 text-xs font-semibold text-sky-950/80">{info.leyenda}</p>
    </div>
  );
}

function PanelPrototipoModulo({
  modulo,
  onCambiarModulo,
  onVolverOrigen,
  textoVolverOrigen,
}: {
  modulo: ModuloSistemaGestion;
  onCambiarModulo: (m: ModuloSistemaGestion) => void;
  onVolverOrigen: () => void;
  textoVolverOrigen: string;
}) {
  const info = INFO_MODULOS_SISTEMA[modulo] ?? INFO_MODULOS_SISTEMA.general;
  const modulosTabs: { id: ModuloSistemaGestion; etiqueta: string }[] = [
    { id: "recepcion", etiqueta: "CU-01 · Recepción" },
    { id: "deposito", etiqueta: "CU-02 · Depósito y Alcance" },
    { id: "produccion", etiqueta: "CU-03 · Producción" },
    { id: "merma", etiqueta: "CU-04 · Merma / Barrido" },
    { id: "ventas", etiqueta: "CU-05 · Ventas" },
    { id: "reporte", etiqueta: "CU-06 · Reportes" },
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-6 py-8 sm:px-8 lg:px-10">
      <div className="rounded-3xl border border-[#8A5A1E]/25 bg-[#F5F1E8] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8A5A1E]/20 pb-5">
          <div>
            <span className="inline-block rounded-full border border-[#8A5A1E]/30 bg-[#102B50] px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#E6C99B] uppercase">
              Prototipo en vivo · {info.codigoCU}
            </span>
            <h1 className="mt-2 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] sm:text-4xl">
              {info.titulo}
            </h1>
            <p className="mt-1 text-sm text-sky-950/80">{info.subtitulo}</p>
          </div>

          <button
            type="button"
            onClick={onVolverOrigen}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#102B50] px-5 py-2.5 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-[#134E8E] sm:text-sm"
          >
            <span aria-hidden="true">←</span>
            <span>{textoVolverOrigen}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {modulosTabs.map((tab) => {
            const activo = modulo === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onCambiarModulo(tab.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition-colors duration-150 ${
                  activo
                    ? "bg-[#134E8E] text-white"
                    : "border border-[#8A5A1E]/25 bg-[#FAF8F4] text-[#0F294A] hover:bg-[#E0F2FE]"
                }`}
              >
                {tab.etiqueta}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {info.resumenStock.map((dato, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-4"
            >
              <span className="block text-[11px] font-extrabold tracking-wider text-[#8A5A1E] uppercase">
                {dato.etiqueta}
              </span>
              <p className="mt-1 font-serif text-base font-extrabold text-[#0F294A]">
                {dato.valor}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-5">
            <h2 className="font-serif text-lg font-extrabold text-[#0F294A]">
              Flujo operativo del módulo ({info.actorPrincipal})
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-sky-950/90">
              {info.pasosOperativos.map((paso, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-[#8A5A1E]/15 bg-[#F5F1E8]/75 px-3.5 py-2.5"
                >
                  {paso}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-5">
            <h2 className="font-serif text-lg font-extrabold text-[#0F294A]">
              Reglas de negocio y alcance aplicados
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-sky-950/90">
              {info.reglasClave.map((regla, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-[#8A5A1E]/15 bg-[#F5F1E8]/75 px-3.5 py-2.5"
                >
                  {regla}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function IconoLupita({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.35" y2="16.35" />
    </svg>
  );
}

function IconoCanasAzucar({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 56 56"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21 48C20.2 36 18.2 24 15 11"
        stroke="#E6C99B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M18.3 39H23.7M17.1 29H22.5M15.8 19.5H21"
        stroke="#C88A2B"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M19.2 32C13.5 29.2 10 24.8 8.8 20C13.8 21.8 17.5 25.8 19.2 32Z"
        fill="#4D8B58"
      />
      <path
        d="M17.2 21.5C12.2 18.8 9.4 14.8 8.8 10.6C13.2 12.2 16 15.8 17.2 21.5Z"
        fill="#6BA874"
      />
      <path
        d="M15 11C13.5 7.5 14.5 4.8 17 3.8C16.6 6.8 16.2 9 15 11Z"
        fill="#F4DFB6"
      />

      <path
        d="M35 48C35.8 36 37.8 24 41 11"
        stroke="#E6C99B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M32.3 39H37.7M33.5 29H38.9M35 19.5H40.2"
        stroke="#C88A2B"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M36.8 32C42.5 29.2 46 24.8 47.2 20C42.2 21.8 38.5 25.8 36.8 32Z"
        fill="#4D8B58"
      />
      <path
        d="M38.8 21.5C43.8 18.8 46.6 14.8 47.2 10.6C42.8 12.2 40 15.8 38.8 21.5Z"
        fill="#6BA874"
      />
      <path
        d="M41 11C42.5 7.5 41.5 4.8 39 3.8C39.4 6.8 39.8 9 41 11Z"
        fill="#F4DFB6"
      />

      <path
        d="M22.5 46.5C25.5 44.5 30.5 44.5 33.5 46.5"
        stroke="#E6C99B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="28" cy="45.2" r="2.6" fill="#E6C99B" />
    </svg>
  );
}

function CarruselTituloHeader({ frases }: { frases: string[] }) {
  const [indice, setIndice] = useState<number>(0);
  const [visible, setVisible] = useState<boolean>(true);

  useEffect(() => {
    if (frases.length <= 1) return;

    let timeoutId: number | undefined;
    const intervalId = window.setInterval(() => {
      setVisible(false);
      timeoutId = window.setTimeout(() => {
        setIndice((prev) => (prev + 1) % frases.length);
        setVisible(true);
      }, 260);
    }, 3600);

    return () => {
      window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [frases.length]);

  return (
    <span className="relative block h-7 overflow-hidden sm:h-8">
      <span
        className={`block truncate font-serif text-lg font-extrabold tracking-tight text-white transition-all duration-300 sm:text-2xl ${
          visible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
        }`}
      >
        {frases[indice]}
      </span>
    </span>
  );
}

function BandaFlujoAzucar() {
  const pasos = [
    {
      paso: "01 · INGRESO",
      titulo: "Bolsas de 50 kg",
      detalle: "Recepción desde ingenio y control de remito",
    },
    {
      paso: "02 · PLANTA",
      titulo: "Fraccionado 1 kg",
      detalle: "Tolva, pesaje por turno y control de merma/barrido",
    },
    {
      paso: "03 · DESPACHO",
      titulo: "Fardos de 10 kg",
      detalle: "Depósito, stock en tiempo real y ventas",
    },
  ];

  return (
    <div className="mx-auto mt-8 max-w-[1380px] px-6 sm:px-8 lg:px-10">
      <div className="grid grid-cols-1 gap-4 rounded-3xl border border-[#8A5A1E]/30 bg-gradient-to-r from-[#F5F1E8] via-[#FAF8F4] to-[#F5F1E8] p-5 md:grid-cols-3">
        {pasos.map((item, idx) => (
          <div
            key={item.paso}
            className="flex items-start gap-3.5 rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-4"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#102B50] font-mono text-xs font-extrabold text-[#E6C99B]">
              0{idx + 1}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold tracking-[0.18em] text-[#8A5A1E] uppercase">
                {item.paso}
              </span>
              <p className="font-serif text-base font-extrabold text-[#0F294A]">
                {item.titulo}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-sky-950/75">
                {item.detalle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CarruselDosFotos({
  fotos,
  titulo,
  icono,
  intervaloMs = 3200,
  onAmpliar,
}: {
  fotos: string[];
  titulo: string;
  icono: string;
  intervaloMs?: number;
  onAmpliar: (imagen: ImagenModalData) => void;
}) {
  const [indiceActual, setIndiceActual] = useState<number>(0);
  const [pausado, setPausado] = useState<boolean>(false);

  useEffect(() => {
    setIndiceActual(0);
  }, [fotos.length]);

  useEffect(() => {
    if (fotos.length <= 1 || pausado) return;
    const timer = window.setInterval(() => {
      setIndiceActual((prev) => (prev + 1) % fotos.length);
    }, intervaloMs);
    return () => window.clearInterval(timer);
  }, [fotos.length, pausado, intervaloMs]);

  if (fotos.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-[#17466F]">
        <span className="text-5xl" aria-hidden="true">
          {icono}
        </span>
        <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3 py-1 text-[11px] font-bold tracking-wide text-[#0F294A]">
          Foto pendiente de agregar
        </span>
      </div>
    );
  }

  const fotoActiva = fotos[indiceActual % fotos.length];

  return (
    <div
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onClick={() =>
        onAmpliar({
          src: fotoActiva,
          titulo:
            fotos.length > 1
              ? `${titulo} (${(indiceActual % fotos.length) + 1}/${fotos.length})`
              : titulo,
        })
      }
      className="group relative h-full w-full cursor-zoom-in overflow-hidden"
    >
      {fotos.map((src, idx) => {
        const esActiva = idx === indiceActual % fotos.length;
        return (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt={`${titulo} - foto ${idx + 1}`}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-300 ${
              esActiva
                ? "scale-100 opacity-100 group-hover:scale-[1.03]"
                : "pointer-events-none scale-100 opacity-0"
            }`}
          />
        );
      })}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onAmpliar({
            src: fotoActiva,
            titulo:
              fotos.length > 1
                ? `${titulo} (${(indiceActual % fotos.length) + 1}/${fotos.length})`
                : titulo,
          });
        }}
        className="absolute top-3 right-3 z-10 inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E6C99B]/45 bg-[#102B50]/90 px-3 py-1 text-[11px] font-bold text-white transition-colors duration-150 group-hover:bg-[#134E8E]"
      >
        <IconoLupita className="h-3.5 w-3.5 text-[#E6C99B]" />
        <span>Pantalla completa</span>
      </button>

      {fotos.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#E6C99B]/35 bg-[#102B50]/90 px-2.5 py-1"
        >
          {fotos.map((_, idx) => {
            const activa = idx === indiceActual % fotos.length;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setIndiceActual(idx)}
                aria-label={`Ver foto ${idx + 1} de ${titulo}`}
                className={`h-2 cursor-pointer rounded-full transition-all duration-150 ${
                  activa ? "w-5 bg-[#E6C99B]" : "w-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function ModalVisorImagen({
  imagen,
  onCerrar,
}: {
  imagen: ImagenModalData | null;
  onCerrar: () => void;
}) {
  const [escala, setEscala] = useState<number>(1);
  const [lupaActiva, setLupaActiva] = useState<boolean>(true);
  const [arrastrando, setArrastrando] = useState<boolean>(false);
  const movioMouseRef = useRef<boolean>(false);
  const inicioArrastreRef = useRef<{
    mouseX: number;
    mouseY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const visorRef = useRef<HTMLDivElement | null>(null);
  const lienzoRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const MIN_ESCALA = 0.5;
  const MAX_ESCALA = 3.0;
  const PASO = 0.25;

  const centrarEnPuntoRelativo = (
    relX: number,
    relY: number,
    nuevaEscala: number
  ) => {
    const lienzo = lienzoRef.current;
    const img = imgRef.current;
    if (!lienzo || !img) return;

    requestAnimationFrame(() => {
      const baseW = img.offsetWidth;
      const baseH = img.offsetHeight;
      const scaledW = baseW * nuevaEscala;
      const scaledH = baseH * nuevaEscala;

      const offsetLeft = Math.max(0, (scaledW - lienzo.clientWidth) / 2);
      const offsetTop = Math.max(0, (scaledH - lienzo.clientHeight) / 2);

      const targetX = offsetLeft + relX * scaledW - lienzo.clientWidth / 2;
      const targetY = offsetTop + relY * scaledH - lienzo.clientHeight / 2;

      lienzo.scrollLeft = Math.max(0, targetX);
      lienzo.scrollTop = Math.max(0, targetY);
    });
  };

  const setEscalaSegura = (
    nuevaEscala: number,
    puntoCliente?: { clientX: number; clientY: number }
  ) => {
    const clamped = Math.min(
      MAX_ESCALA,
      Math.max(MIN_ESCALA, Number(nuevaEscala.toFixed(2)))
    );

    const img = imgRef.current;
    if (puntoCliente && img) {
      const rect = img.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const relX = Math.min(
          1,
          Math.max(0, (puntoCliente.clientX - rect.left) / rect.width)
        );
        const relY = Math.min(
          1,
          Math.max(0, (puntoCliente.clientY - rect.top) / rect.height)
        );
        setEscala(clamped);
        centrarEnPuntoRelativo(relX, relY, clamped);
        return;
      }
    }

    setEscala(clamped);
  };

  const aumentarZoom = () => setEscalaSegura(escala + PASO);
  const disminuirZoom = () => setEscalaSegura(escala - PASO);
  const reiniciarZoom = () => {
    setEscala(1);
    if (lienzoRef.current) {
      lienzoRef.current.scrollTop = 0;
      lienzoRef.current.scrollLeft = 0;
    }
  };

  const cerrarVisorCompleto = async () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignorar si ya no está en fullscreen nativo
      }
    }
    onCerrar();
  };

  useEffect(() => {
    setEscala(1);
    setLupaActiva(true);
    setArrastrando(false);
    if (lienzoRef.current) {
      lienzoRef.current.scrollTop = 0;
      lienzoRef.current.scrollLeft = 0;
    }

    if (!imagen) return;

    const elVisor = visorRef.current;
    if (elVisor?.requestFullscreen && !document.fullscreenElement) {
      elVisor.requestFullscreen().catch(() => {
        // Si el navegador bloquea fullscreen automático, queda a 100vw x 100vh
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const lienzo = lienzoRef.current;
      if (e.key === "Escape") {
        cerrarVisorCompleto();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setEscala((prev) =>
          Math.min(MAX_ESCALA, Number((prev + PASO).toFixed(2)))
        );
      } else if (e.key === "-") {
        e.preventDefault();
        setEscala((prev) =>
          Math.max(MIN_ESCALA, Number((prev - PASO).toFixed(2)))
        );
      } else if (e.key === "0") {
        e.preventDefault();
        setEscala(1);
        if (lienzo) {
          lienzo.scrollTop = 0;
          lienzo.scrollLeft = 0;
        }
      } else if (lienzo && escala > 1) {
        const pasoScroll = 90;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          lienzo.scrollLeft -= pasoScroll;
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          lienzo.scrollLeft += pasoScroll;
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          lienzo.scrollTop -= pasoScroll;
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          lienzo.scrollTop += pasoScroll;
        }
      }
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        onCerrar();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [imagen, escala]);

  if (!imagen) return null;

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const lienzo = lienzoRef.current;
    if (!lienzo) return;
    movioMouseRef.current = false;
    setArrastrando(true);
    inicioArrastreRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      scrollLeft: lienzo.scrollLeft,
      scrollTop: lienzo.scrollTop,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!arrastrando || !inicioArrastreRef.current || !lienzoRef.current) return;
    const dx = e.clientX - inicioArrastreRef.current.mouseX;
    const dy = e.clientY - inicioArrastreRef.current.mouseY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movioMouseRef.current = true;
    }
    lienzoRef.current.scrollLeft = inicioArrastreRef.current.scrollLeft - dx;
    lienzoRef.current.scrollTop = inicioArrastreRef.current.scrollTop - dy;
  };

  const handleMouseUp = () => {
    setArrastrando(false);
    inicioArrastreRef.current = null;
  };

  const handleClickImagen = (e: React.MouseEvent<HTMLImageElement>) => {
    e.stopPropagation();
    if (!lupaActiva || movioMouseRef.current) return;
    const siguienteEscala = escala < 1.5 ? 2 : 1;
    setEscalaSegura(siguienteEscala, {
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  return (
    <div
      ref={visorRef}
      className="fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#07152B]"
      role="dialog"
      aria-modal="true"
      aria-label={imagen.titulo}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#102B50] px-5 py-3 text-white">
        <div className="min-w-0">
          <p className="truncate font-serif text-sm font-bold tracking-tight sm:text-base">
            {imagen.titulo}
          </p>
          <p className="text-[11px] text-sky-200">
            Tocá cualquier zona con la lupa para acercarte ahí · Arrastrá o usá las flechas para moverte
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLupaActiva((prev) => !prev)}
            title="Activar o desactivar lupa al tocar la imagen"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-colors duration-150 ${
              lupaActiva
                ? "border-[#E6C99B] bg-[#134E8E] text-white"
                : "border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <IconoLupita className="h-3.5 w-3.5" />
            <span>Lupa {lupaActiva ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={disminuirZoom}
            disabled={escala <= MIN_ESCALA}
            title="Alejar (−)"
            className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>

          <span className="min-w-[64px] rounded-full border border-[#E6C99B]/35 bg-white/15 px-3 py-1.5 text-center font-mono text-xs font-extrabold text-[#E6C99B]">
            {Math.round(escala * 100)}%
          </span>

          <button
            type="button"
            onClick={aumentarZoom}
            disabled={escala >= MAX_ESCALA}
            title="Acercar (+)"
            className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>

          {escala !== 1 && (
            <button
              type="button"
              onClick={reiniciarZoom}
              title="Volver a 100% (Tecla 0)"
              className="cursor-pointer rounded-full border border-sky-200/40 bg-sky-500/25 px-3 py-1.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-sky-500/40"
            >
              100%
            </button>
          )}

          <button
            type="button"
            onClick={cerrarVisorCompleto}
            className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#102B50] transition-colors duration-150 hover:bg-sky-100"
          >
            Cerrar ✕
          </button>
        </div>
      </div>

      <div
        ref={lienzoRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative flex flex-1 overflow-auto bg-[#F5F1E8] p-4 select-none sm:p-6 ${
          arrastrando
            ? "cursor-grabbing"
            : escala > 1
            ? "cursor-grab"
            : lupaActiva
            ? "cursor-zoom-in"
            : "cursor-default"
        }`}
      >
        <div className="m-auto flex min-h-full min-w-full items-center justify-center">
          <img
            ref={imgRef}
            src={imagen.src}
            alt={imagen.titulo}
            draggable={false}
            onClick={handleClickImagen}
            style={{
              transform: `scale(${escala})`,
              transformOrigin: "center center",
            }}
            className="max-h-full w-auto max-w-full rounded-2xl border border-[#8A5A1E]/20 bg-white object-contain transition-transform duration-150"
          />
        </div>
      </div>
    </div>
  );
}

function EspacioImagen({
  label,
  src,
  onAmpliar,
}: {
  label: string;
  src?: string;
  onAmpliar?: (imagen: ImagenModalData) => void;
}) {
  if (src) {
    return (
      <figure className="group relative overflow-hidden rounded-2xl border border-[#8A5A1E]/25 bg-[#F5F1E8] p-3">
        <div className="relative">
          <img
            src={src}
            alt={label}
            onClick={() => onAmpliar?.({ src, titulo: label })}
            className="max-h-[480px] w-full cursor-zoom-in rounded-xl border border-sky-900/10 bg-white object-contain"
          />
          {onAmpliar && (
            <button
              type="button"
              onClick={() => onAmpliar({ src, titulo: label })}
              className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[#102B50]/90 px-3.5 py-1.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-[#134E8E]"
            >
              <IconoLupita className="h-3.5 w-3.5" />
              <span>Pantalla completa</span>
            </button>
          )}
        </div>
        <figcaption className="mt-2 text-center text-xs font-semibold text-sky-950/80">
          {label}
        </figcaption>
      </figure>
    );
  }

  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#8A5A1E]/35 bg-[#F5F1E8] px-6 py-8 text-center">
      <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-[#134E8E] uppercase">
        Espacio reservado para imagen
      </span>
      <p className="mt-2.5 text-sm font-bold text-[#0F294A]">{label}</p>
      <p className="mt-1 text-xs text-sky-950/70">
        Agregá aquí tu imagen o captura correspondiente a este apartado.
      </p>
    </div>
  );
}

function SeccionDiagramaGanttInterno() {
  const [mostrarGantt, setMostrarGantt] = useState(true);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const [zoomCompacto, setZoomCompacto] = useState(false);
  const [filtroEtapa, setFiltroEtapa] = useState<"todas" | "1" | "2" | "3">("todas");
  const [filaSeleccionada, setFilaSeleccionada] = useState<FilaGanttData | null>(null);
  const [semanaActiva, setSemanaActiva] = useState<number | null>(null);
  const ganttRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pantallaCompleta) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPantallaCompleta(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pantallaCompleta]);

  const filasFiltradas = useMemo(() => {
    if (filtroEtapa === "todas") return FILAS_GANTT_DELMIC;
    return FILAS_GANTT_DELMIC.filter(
      (f) => f.tipo === "proyecto" || f.etapaGrupo === filtroEtapa
    );
  }, [filtroEtapa]);

  const handleIrASeccionGantt = () => {
    setMostrarGantt(true);
    requestAnimationFrame(() => {
      ganttRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const obtenerColorBarra = (fila: FilaGanttData, resaltadaSemana: boolean) => {
    const base =
      fila.tipo === "proyecto"
        ? "bg-[#102B50]"
        : fila.estado === "Completado"
        ? "bg-emerald-700"
        : fila.estado === "En curso"
        ? "bg-amber-600"
        : "bg-[#134E8E]";
    return resaltadaSemana ? `${base} ring-2 ring-offset-1 ring-[#8A5A1E]` : base;
  };

  const obtenerBadgeEstado = (estado: EstadoGantt) => {
    if (estado === "Completado") {
      return "bg-emerald-100/90 text-emerald-950 ring-emerald-800/20";
    }
    if (estado === "En curso") {
      return "bg-amber-100/90 text-amber-950 ring-amber-800/25";
    }
    return "bg-sky-100/90 text-sky-950 ring-sky-800/25";
  };

  const contenidoTablaGantt = (enPantallaCompleta: boolean) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "todas", label: "Todas (26 semanas)" },
              { id: "1", label: "1. Inicio" },
              { id: "2", label: "2. Desarrollo" },
              { id: "3", label: "3. Finalización" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroEtapa(tab.id)}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                filtroEtapa === tab.id
                  ? "bg-[#102B50] text-white"
                  : "border border-[#8A5A1E]/20 bg-[#F5F1E8] text-[#0F294A] hover:bg-[#E0F2FE]"
              }`}
            >
              {tab.label}
            </button>
          ))}

          {semanaActiva !== null && (
            <button
              type="button"
              onClick={() => setSemanaActiva(null)}
              className="cursor-pointer rounded-full border border-[#134E8E]/30 bg-[#E0F2FE] px-3 py-1.5 text-xs font-extrabold text-[#134E8E] transition-colors duration-150 hover:bg-[#BAE6FD]"
            >
              Semana {semanaActiva} marcada ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-sky-950/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#102B50]" />
            Proyecto general (Sem 1–26)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-700" />
            Completado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
            En curso (hasta 25/11)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#134E8E]" />
            Pendiente (30/11 y defensa 02/12)
          </span>
        </div>
      </div>

      {filaSeleccionada && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8A5A1E]/30 bg-[#F5F1E8] px-4 py-2.5 text-xs text-[#0F294A]">
          <div className="space-y-0.5">
            <p className="font-extrabold">
              Actividad seleccionada: <span>{filaSeleccionada.actividad}</span>
            </p>
            <p className="text-[11px] text-sky-950/80">
              Inicio: <strong>{filaSeleccionada.inicio}</strong> · Fin:{" "}
              <strong>{filaSeleccionada.fin}</strong> · Duración:{" "}
              <strong>{filaSeleccionada.duracion}</strong> · Rango:{" "}
              <strong>
                Sem {filaSeleccionada.semInicio} a Sem {filaSeleccionada.semFin}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${obtenerBadgeEstado(
                filaSeleccionada.estado
              )}`}
            >
              {filaSeleccionada.estado}
            </span>
            <button
              type="button"
              onClick={() => setFilaSeleccionada(null)}
              className="cursor-pointer rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-bold text-[#102B50] transition-colors duration-150 hover:bg-[#E0F2FE]"
            >
              Limpiar
            </button>
          </div>
        </div>
      )}

      <div
        className={`overflow-x-auto rounded-xl border border-[#8A5A1E]/25 bg-[#FAF8F4] ${
          enPantallaCompleta ? "max-h-[calc(100vh-195px)] overflow-y-auto" : "max-h-[540px] overflow-y-auto"
        }`}
      >
        <table className="w-max min-w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20">
            <tr className="border-b border-sky-900/15 bg-[#102B50] text-white">
              <th
                className={`sticky left-0 z-30 bg-[#102B50] px-3 py-2.5 font-extrabold ${
                  enPantallaCompleta ? "min-w-[330px] max-w-[420px]" : "min-w-[270px] max-w-[330px]"
                }`}
              >
                Actividad (tocá una fila o barra)
              </th>
              <th className="whitespace-nowrap px-2.5 py-2.5 font-bold">Inicio</th>
              <th className="whitespace-nowrap px-2.5 py-2.5 font-bold">Fin</th>
              <th className="whitespace-nowrap px-2.5 py-2.5 font-bold">Duración</th>
              <th className="whitespace-nowrap px-2.5 py-2.5 font-bold">Estado</th>
              {SEMANAS_GANTT.map((sem, idx) => {
                const numSemana = idx + 1;
                const marcada = semanaActiva === numSemana;
                return (
                  <th
                    key={idx}
                    onClick={() =>
                      setSemanaActiva((prev) => (prev === numSemana ? null : numSemana))
                    }
                    title={`Tocar para resaltar Semana ${numSemana}`}
                    className={`cursor-pointer border-l border-white/15 px-1.5 py-2 text-center text-[10px] font-semibold transition-colors duration-150 ${
                      zoomCompacto ? "min-w-[54px]" : enPantallaCompleta ? "min-w-[78px]" : "min-w-[66px]"
                    } ${marcada ? "bg-[#134E8E] text-[#E6C99B]" : "hover:bg-white/15"}`}
                  >
                    {sem}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8A5A1E]/15">
            {filasFiltradas.map((fila, idx) => {
              const esDestacada = fila.tipo === "proyecto" || fila.tipo === "etapa";
              const estaSeleccionada = filaSeleccionada?.actividad === fila.actividad;
              const bgFila = estaSeleccionada
                ? "bg-[#E0F2FE] text-[#0F294A]"
                : fila.tipo === "proyecto"
                ? "bg-[#E8F2FA] font-extrabold text-[#0F294A]"
                : fila.tipo === "etapa"
                ? "bg-[#F5F1E8] font-bold text-[#0F294A]"
                : "bg-[#FAF8F4] text-sky-950/90 hover:bg-[#F5F1E8]";

              const bgSticky = estaSeleccionada
                ? "bg-[#E0F2FE]"
                : fila.tipo === "proyecto"
                ? "bg-[#E8F2FA]"
                : fila.tipo === "etapa"
                ? "bg-[#F5F1E8]"
                : "bg-[#FAF8F4]";

              return (
                <tr
                  key={idx}
                  onClick={() => setFilaSeleccionada(fila)}
                  className={`cursor-pointer transition-colors duration-150 ${bgFila}`}
                >
                  <td
                    className={`sticky left-0 z-10 border-r border-[#8A5A1E]/15 px-3 py-2 leading-snug ${bgSticky} ${
                      enPantallaCompleta ? "min-w-[330px] max-w-[420px]" : "min-w-[270px] max-w-[330px]"
                    } ${esDestacada ? "" : "pl-5"}`}
                  >
                    {fila.actividad}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[11px]">
                    {fila.inicio}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[11px]">
                    {fila.fin}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 font-mono text-[11px]">
                    {fila.duracion}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${obtenerBadgeEstado(
                        fila.estado
                      )}`}
                    >
                      {fila.estado}
                    </span>
                  </td>
                  {SEMANAS_GANTT.map((_, sIdx) => {
                    const numSemana = sIdx + 1;
                    const activa =
                      numSemana >= fila.semInicio && numSemana <= fila.semFin;
                    const columnaResaltada = semanaActiva === numSemana;
                    return (
                      <td
                        key={sIdx}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFilaSeleccionada(fila);
                          setSemanaActiva((prev) =>
                            prev === numSemana ? null : numSemana
                          );
                        }}
                        className={`border-l border-[#8A5A1E]/15 p-1 text-center ${
                          columnaResaltada ? "bg-[#E0F2FE]/70" : ""
                        }`}
                      >
                        {activa && (
                          <div
                            title={`${fila.actividad} · ${SEMANAS_GANTT[sIdx]} (${fila.estado})`}
                            className={`mx-auto rounded-xs ${
                              enPantallaCompleta ? "h-4" : "h-3.5"
                            } w-full ${obtenerColorBarra(fila, columnaResaltada)}`}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-sky-950/70">
        Tocá cualquier fila para ver sus fechas exactas o tocá el encabezado de una semana para resaltarla.
      </p>
    </div>
  );

  return (
    <>
      <div
        id="seccion-diagrama-gantt"
        ref={ganttRef}
        onClick={() => {
          if (!mostrarGantt) setMostrarGantt(true);
        }}
        className="scroll-mt-28 rounded-2xl border border-[#8A5A1E]/25 bg-[#FAF8F4] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8A5A1E]/15 pb-4">
          <div>
            <span className="inline-block rounded-full border border-[#8A5A1E]/30 bg-[#102B50] px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
              Diagrama de Gantt - TFI Delmic Azúcar · Grupo 8
            </span>
            <p className="mt-1.5 text-xs font-semibold text-sky-950/85">
              Semana 1 (08/06/26) – Semana 26 (02/12/26) · Duración total: 178 días
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMostrarGantt(true);
                setPantallaCompleta(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#102B50] px-4 py-2 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-[#134E8E]"
            >
              <span>Pantalla completa</span>
              <span aria-hidden="true">⛶</span>
            </button>
            <button
              type="button"
              onClick={handleIrASeccionGantt}
              className="cursor-pointer rounded-full bg-[#134E8E] px-3.5 py-2 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-[#0D3B6E]"
            >
              Centrar aquí
            </button>
            <button
              type="button"
              onClick={() => setMostrarGantt((prev) => !prev)}
              className="cursor-pointer rounded-full border border-[#8A5A1E]/25 bg-[#F5F1E8] px-3.5 py-2 text-xs font-bold text-[#0F294A] transition-colors duration-150 hover:bg-[#E0F2FE]"
            >
              {mostrarGantt ? "Ocultar tabla" : "Mostrar tabla"}
            </button>
          </div>
        </div>

        {mostrarGantt && <div className="mt-4">{contenidoTablaGantt(false)}</div>}
      </div>

      {pantallaCompleta && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F4] p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Diagrama de Gantt a pantalla completa"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8A5A1E]/25 bg-[#102B50] px-4 py-3 text-white">
            <div>
              <p className="font-serif text-sm font-extrabold tracking-tight sm:text-lg">
                Diagrama de Gantt — TFI Delmic Azúcar (Grupo 8)
              </p>
              <p className="text-[11px] text-sky-200">
                Semana 1 (08/06/26) a Semana 26 (02/12/26) · 178 días · Tocá una fila o semana para inspeccionar
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomCompacto((prev) => !prev)}
                className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-white/20"
              >
                {zoomCompacto ? "Columnas amplias" : "Ver 26 semanas compactas"}
              </button>
              <button
                type="button"
                onClick={() => setPantallaCompleta(false)}
                className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#102B50] transition-colors duration-150 hover:bg-sky-100"
              >
                Salir de pantalla completa ✕
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-hidden rounded-2xl border border-[#8A5A1E]/25 bg-[#FAF8F4] p-3 sm:p-4">
            {contenidoTablaGantt(true)}
          </div>
        </div>
      )}
    </>
  );
}

export default function Inicio({
  seccionInicial = "inicio",
  moduloSistemaInicial = "general",
  temaInicialId = null,
  origenExterno = null,
  onSeleccionarSeccion,
  rutaVideoPortada = `${BASE_URL}videos/portada-delmic.mp4`,
  rutaLogoDelmic = `${BASE_URL}fotos/logo.png`,
  fotosAvances = {},
  espaciosImagenes: espaciosImagenesProp = {},
  integrantes = [
    "Abregu Christian Matias (64.802)",
    "Medina Valentina (64.854)",
    "Reinoso Rocio Candela (64.840)",
    "Valdez Juan Pablo (64.801)",
  ],
  profesores = ["Ing. Adriana Sueldo", "Ing. Roberto Elías"],
  renderContenidoDetalle,
}: InicioProps) {
  const espaciosImagenes = useMemo<Record<string, string | undefined>>(
    () => ({
      ...ESPACIOS_IMAGENES_POR_DEFECTO,
      ...espaciosImagenesProp,
    }),
    [espaciosImagenesProp]
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const grillaRef = useRef<HTMLElement | null>(null);
  const buscadorRef = useRef<HTMLDivElement | null>(null);
  const inputBuscadorRef = useRef<HTMLInputElement | null>(null);

  const [silenciado, setSilenciado] = useState<boolean>(true);
  const [faseHero, setFaseHero] = useState<FaseHero>("institucional");
  const [seccionActiva, setSeccionActiva] =
    useState<SeccionActivaInicio>(seccionInicial);
  const [moduloSistema, setModuloSistema] =
    useState<ModuloSistemaGestion>(moduloSistemaInicial);
  const [temaSeleccionadoId, setTemaSeleccionadoId] = useState<string | null>(temaInicialId);
  const [origenRetorno, setOrigenRetorno] = useState<OrigenRetorno | null>(
    origenExterno ?? null
  );
  const [irAIndiceAlVolver, setIrAIndiceAlVolver] = useState<boolean>(false);

  const [buscadorAbierto, setBuscadorAbierto] = useState<boolean>(false);
  const [consultaBusqueda, setConsultaBusqueda] = useState<string>("");
  const [imagenModal, setImagenModal] = useState<ImagenModalData | null>(null);

  const portadaEsImagen = esImagenPorExtension(rutaVideoPortada);

  useEffect(() => {
    setSeccionActiva(seccionInicial);
    setTemaSeleccionadoId(temaInicialId ?? null);
    if (origenExterno !== undefined) {
      setOrigenRetorno(origenExterno);
    }
  }, [seccionInicial, temaInicialId, origenExterno]);

  useEffect(() => {
    setModuloSistema(moduloSistemaInicial);
  }, [moduloSistemaInicial]);

  useEffect(() => {
    if (portadaEsImagen) {
      setFaseHero("institucional");
    }
  }, [portadaEsImagen]);

  useEffect(() => {
    if (seccionActiva !== "inicio" || !irAIndiceAlVolver) return;
    setIrAIndiceAlVolver(false);
    requestAnimationFrame(() => {
      grillaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [seccionActiva, irAIndiceAlVolver]);

  useEffect(() => {
    const handleKeyGlobal = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const esInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setBuscadorAbierto(true);
        setTimeout(() => inputBuscadorRef.current?.focus(), 30);
      } else if (!esInput && e.key === "/") {
        e.preventDefault();
        setBuscadorAbierto(true);
        setTimeout(() => inputBuscadorRef.current?.focus(), 30);
      } else if (e.key === "Escape" && buscadorAbierto) {
        setBuscadorAbierto(false);
      }
    };

    const handleClickAfuera = (e: MouseEvent) => {
      if (
        buscadorRef.current &&
        !buscadorRef.current.contains(e.target as Node)
      ) {
        setBuscadorAbierto(false);
      }
    };

    window.addEventListener("keydown", handleKeyGlobal);
    document.addEventListener("mousedown", handleClickAfuera);
    return () => {
      window.removeEventListener("keydown", handleKeyGlobal);
      document.removeEventListener("mousedown", handleClickAfuera);
    };
  }, [buscadorAbierto]);

  const resultadosBusqueda = useMemo<ResultadoBusqueda[]>(() => {
    const q = normalizarTexto(consultaBusqueda.trim());
    if (!q) return [];

    const encontrados: ResultadoBusqueda[] = [];

    (Object.keys(INDICES_TFI) as AvanceKey[]).forEach((avanceKey) => {
      const infoAvance = TARJETAS_TFI.find((t) => t.id === avanceKey);
      const seccionTitulo = infoAvance?.titulo ?? avanceKey.toUpperCase();

      INDICES_TFI[avanceKey].forEach((tema) => {
        const textosBloques = tema.bloques
          .flatMap((b) => [
            b.subtitulo,
            ...(b.parrafos ?? []),
            ...(b.items?.flatMap((i) => [
              i.etiqueta ?? "",
              i.texto,
              ...(i.lineas ?? []),
            ]) ?? []),
            ...(b.tabla?.filas.flat() ?? []),
          ])
          .join(" ");

        const corpus = normalizarTexto(
          `${seccionTitulo} ${tema.codigo} ${tema.titulo} ${tema.resumen} ${textosBloques}`
        );

        if (corpus.includes(q)) {
          encontrados.push({
            id: `${avanceKey}-${tema.id}`,
            seccion: avanceKey,
            seccionTitulo,
            temaId: tema.id,
            codigo: tema.codigo,
            titulo: tema.titulo,
            extracto: tema.resumen,
          });
        }
      });
    });

    const corpusSistema = normalizarTexto(
      "sistema de gestion control de stock ventas recepcion deposito produccion merma barrido reportes"
    );
    if (corpusSistema.includes(q)) {
      encontrados.push({
        id: "sistema-gestion-directo",
        seccion: "sistema-gestion",
        seccionTitulo: "SISTEMA DE GESTIÓN",
        temaId: null,
        codigo: "SGA",
        titulo: "Sistema de Control de Stock y Ventas",
        extracto:
          "Acceso directo a los módulos funcionales: Recepción, Depósito, Producción, Merma, Ventas y Reportes.",
      });
    }

    return encontrados.slice(0, 12);
  }, [consultaBusqueda]);

  const handleSeleccionarResultadoBusqueda = (res: ResultadoBusqueda) => {
    setSeccionActiva(res.seccion);
    setTemaSeleccionadoId(res.temaId);
    setOrigenRetorno(null);
    setBuscadorAbierto(false);
    setConsultaBusqueda("");
    onSeleccionarSeccion?.(res.seccion, moduloSistema, null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTimeUpdateVideo = () => {
    const video = videoRef.current;
    if (!video || !video.duration || Number.isNaN(video.duration)) return;
    const restante = video.duration - video.currentTime;
    if (restante <= SEG_CIERRE_LIMPIO) setFaseHero("limpio");
    else if (video.currentTime < SEG_FIN_INSTITUCIONAL) setFaseHero("institucional");
    else setFaseHero("descripcion");
  };

  const handleToggleSonido = () => {
    const siguiente = !silenciado;
    setSilenciado(siguiente);
    if (videoRef.current) {
      videoRef.current.muted = siguiente;
      if (!siguiente) videoRef.current.play().catch(() => {});
    }
  };

  const handleVolverAlInicio = () => {
    const veniaDeAvance = esKeyAvance(seccionActiva);
    setSeccionActiva("inicio");
    setTemaSeleccionadoId(null);
    setOrigenRetorno(null);
    onSeleccionarSeccion?.("inicio", moduloSistema, null);

    if (veniaDeAvance) {
      setIrAIndiceAlVolver(true);
      requestAnimationFrame(() => {
        grillaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleVolverAIndice = () => {
    setTemaSeleccionadoId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAbrirSeccion = (id: SeccionActivaInicio) => {
    setSeccionActiva(id);
    setTemaSeleccionadoId(null);
    setOrigenRetorno(null);
    setIrAIndiceAlVolver(false);
    onSeleccionarSeccion?.(id, moduloSistema, null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAbrirPrototipoEnSistema = (
    modulo: ModuloSistemaGestion,
    hashDestino: string
  ) => {
    const origen: OrigenRetorno = {
      seccionOrigen: seccionActiva,
      temaOrigenId: temaSeleccionadoId,
      moduloSistema: modulo,
    };
    setOrigenRetorno(origen);
    if (typeof window !== "undefined") {
      window.location.hash = hashDestino;
    }
    setSeccionActiva("sistema-gestion");
    setModuloSistema(modulo);
    setTemaSeleccionadoId(null);
    onSeleccionarSeccion?.("sistema-gestion", modulo, origen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleIrAlGanttEnPagina = () => {
    const el = document.getElementById("seccion-diagrama-gantt");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const origenActivo = origenRetorno ?? origenExterno ?? null;

  const handleVolverAlOrigen = () => {
    if (!origenActivo) {
      handleVolverAlInicio();
      return;
    }
    const o = origenActivo;
    setSeccionActiva(o.seccionOrigen);
    setTemaSeleccionadoId(o.temaOrigenId);
    setModuloSistema(o.moduloSistema);
    setOrigenRetorno(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    onSeleccionarSeccion?.(o.seccionOrigen, o.moduloSistema, null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tarjetasConFotos = TARJETAS_TFI.map((t) => ({
    ...t,
    fotoInstagram: fotosAvances[t.id] ?? t.fotoInstagram,
  }));

  const esAvance = esKeyAvance(seccionActiva);

  const detalleSistema =
    seccionActiva === "sistema-gestion" && renderContenidoDetalle
      ? renderContenidoDetalle("sistema-gestion", moduloSistema)
      : null;

  const mostrarSistemaInterno = seccionActiva === "sistema-gestion";

  const temasActuales: TemaIndice[] = esAvance ? INDICES_TFI[seccionActiva] : [];
  const indiceTemaActual = temaSeleccionadoId
    ? temasActuales.findIndex((t) => t.id === temaSeleccionadoId)
    : -1;
  const temaActivo: TemaIndice | null =
    indiceTemaActual >= 0 ? temasActuales[indiceTemaActual] : null;
  const esUltimoTema = indiceTemaActual >= 0 && indiceTemaActual === temasActuales.length - 1;

  const handleIrAlProximo = () => {
    if (!esAvance || temasActuales.length === 0) return;
    if (indiceTemaActual < 0) setTemaSeleccionadoId(temasActuales[0].id);
    else if (esUltimoTema) setTemaSeleccionadoId(null);
    else setTemaSeleccionadoId(temasActuales[indiceTemaActual + 1].id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleIrAlAnterior = () => {
    if (!esAvance || indiceTemaActual < 0) return;
    setTemaSeleccionadoId(
      indiceTemaActual === 0 ? null : temasActuales[indiceTemaActual - 1].id
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClickDerechoProximo = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    handleIrAlProximo();
  };

  useEffect(() => {
    if (!temaActivo) return;
    const onKey = (e: KeyboardEvent) => {
      if (buscadorAbierto || imagenModal) return;
      if (e.key === "ArrowRight") handleIrAlProximo();
      if (e.key === "ArrowLeft") handleIrAlAnterior();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [temaActivo, indiceTemaActual, temasActuales.length, esUltimoTema, buscadorAbierto, imagenModal]);

  const temaOrigen =
    origenActivo && esKeyAvance(origenActivo.seccionOrigen)
      ? INDICES_TFI[origenActivo.seccionOrigen].find(
          (t) => t.id === origenActivo.temaOrigenId
        )
      : undefined;

  const textoVolverOrigen = temaOrigen
    ? `Volver a ${temaOrigen.codigo} · ${
        tarjetasConFotos.find((t) => t.id === origenActivo!.seccionOrigen)?.titulo ?? ""
      }`
    : "Volver al inicio";

  return (
    <div
      style={{
        backgroundImage:
          "radial-gradient(rgba(138, 90, 30, 0.08) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
      className="min-h-screen bg-[#FAF8F4] text-[#0F294A] antialiased"
    >
      <ModalVisorImagen imagen={imagenModal} onCerrar={() => setImagenModal(null)} />

      {seccionActiva !== "sistema-gestion" && (
        <header className="sticky top-0 z-40 border-b-2 border-[#E6C99B]/55 bg-[#102B50] text-white">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-8 lg:px-10">
            <button
              type="button"
              onClick={handleVolverAlInicio}
              className="flex cursor-pointer items-center gap-3 text-left"
            >
              <img
                src={rutaLogoDelmic}
                alt="Logo Delmic Azúcar"
                className="h-14 w-auto max-w-[150px] object-contain sm:h-16"
              />
              <span className="flex flex-col">
                <CarruselTituloHeader frases={FRASES_TITULO_CARRUSEL} />
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#E6C99B] uppercase sm:text-xs">
                  <span>Delmic · Sistema de gestión</span>
                </span>
              </span>
            </button>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <div ref={buscadorRef} className="relative">
                {buscadorAbierto ? (
                  <div className="flex items-center gap-2 rounded-full border border-[#E6C99B]/45 bg-[#07152B] px-3.5 py-1.5 text-white">
                    <IconoLupita className="h-4 w-4 shrink-0 text-[#E6C99B]" />
                    <input
                      ref={inputBuscadorRef}
                      type="text"
                      value={consultaBusqueda}
                      onChange={(e) => setConsultaBusqueda(e.target.value)}
                      placeholder="Buscar CU, Gantt, FIFO, stock..."
                      className="w-40 bg-transparent text-xs text-white placeholder-sky-200/60 focus:outline-none sm:w-64 sm:text-sm"
                    />
                    {consultaBusqueda && (
                      <button
                        type="button"
                        onClick={() => setConsultaBusqueda("")}
                        className="cursor-pointer text-xs text-sky-200 transition-colors duration-150 hover:text-white"
                        aria-label="Limpiar búsqueda"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setBuscadorAbierto(true);
                      setTimeout(() => inputBuscadorRef.current?.focus(), 30);
                    }}
                    title="Buscar en todo el TFI (atajo: /)"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-extrabold text-white transition-colors duration-150 hover:border-[#E6C99B]/60 hover:bg-white/15 sm:text-sm"
                  >
                    <IconoLupita className="h-4 w-4 text-[#E6C99B]" />
                    <span className="hidden sm:inline">Buscar</span>
                  </button>
                )}

                {buscadorAbierto && consultaBusqueda.trim() !== "" && (
                  <div className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-[#8A5A1E]/30 bg-[#FAF8F4] text-[#0F294A] sm:w-[420px]">
                    <div className="border-b border-[#8A5A1E]/15 bg-[#F5F1E8] px-4 py-2 text-[11px] font-extrabold tracking-wider text-[#134E8E] uppercase">
                      {resultadosBusqueda.length > 0
                        ? `${resultadosBusqueda.length} coincidencia(s) encontrada(s)`
                        : "Sin coincidencias"}
                    </div>

                    {resultadosBusqueda.length > 0 ? (
                      <ul className="max-h-80 divide-y divide-[#8A5A1E]/15 overflow-y-auto">
                        {resultadosBusqueda.map((res) => (
                          <li key={res.id}>
                            <button
                              type="button"
                              onClick={() => handleSeleccionarResultadoBusqueda(res)}
                              className="flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#E0F2FE]/65"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-[#102B50] px-2.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
                                  {res.seccionTitulo} · {res.codigo}
                                </span>
                                <span className="text-xs font-bold text-[#134E8E]">Ir →</span>
                              </div>
                              <p className="font-serif text-sm font-extrabold text-[#0F294A]">
                                {res.titulo}
                              </p>
                              <p className="line-clamp-2 text-xs text-sky-950/75">
                                {res.extracto}
                              </p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-4 py-5 text-center text-xs text-sky-950/70">
                        No encontramos “{consultaBusqueda}”. Probá con palabras como{" "}
                        <strong>Gantt</strong>, <strong>CU-03</strong>, <strong>FIFO</strong> o{" "}
                        <strong>barrido</strong>.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {seccionActiva !== "inicio" && (
                <button
                  type="button"
                  onClick={handleVolverAlInicio}
                  className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-5 py-2 text-xs font-extrabold text-white transition-colors duration-150 hover:border-[#E6C99B]/60 hover:bg-white/15 sm:text-sm"
                >
                  ← Volver al inicio
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {mostrarSistemaInterno ? (
        <section className="bg-[#FAF8F4]">
          {detalleSistema ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8A5A1E]/20 bg-[#F5F1E8] px-6 py-3 sm:px-8 lg:px-10">
                <button
                  type="button"
                  onClick={handleVolverAlOrigen}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#134E8E] px-5 py-2 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-[#0D3B6E] sm:text-sm"
                >
                  <span aria-hidden="true">←</span>
                  <span>{textoVolverOrigen}</span>
                </button>

                {temaOrigen && (
                  <span className="text-xs font-semibold text-sky-950/75">
                    Abierto desde {temaOrigen.titulo}
                  </span>
                )}
              </div>
              {detalleSistema}
            </>
          ) : (
            <PanelPrototipoModulo
              modulo={moduloSistema}
              onCambiarModulo={(nuevoModulo) => {
                setModuloSistema(nuevoModulo);
                if (typeof window !== "undefined") {
                  window.location.hash = `#${nuevoModulo}`;
                }
                onSeleccionarSeccion?.("sistema-gestion", nuevoModulo, origenActivo);
              }}
              onVolverOrigen={handleVolverAlOrigen}
              textoVolverOrigen={textoVolverOrigen}
            />
          )}
        </section>
      ) : esAvance ? (
        temaActivo ? (
          <section
            onContextMenu={handleClickDerechoProximo}
            title="Click derecho para ir al próximo apartado"
            className="mx-auto max-w-[1380px] px-6 py-10 sm:px-8 lg:px-10"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleIrAlAnterior}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#8A5A1E]/25 bg-[#F5F1E8] px-4 py-2 text-xs font-bold text-[#0F294A] transition-colors duration-150 hover:bg-[#E0F2FE]"
                >
                  <span aria-hidden="true">←</span>
                  <span>{indiceTemaActual === 0 ? "Volver al índice" : "Anterior"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleVolverAIndice}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#8A5A1E]/25 bg-[#F5F1E8] px-4 py-2 text-xs font-bold text-[#0F294A] transition-colors duration-150 hover:bg-[#E0F2FE]"
                >
                  <span>Índice</span>
                </button>
              </div>

              <span className="rounded-full border border-[#8A5A1E]/20 bg-[#F5F1E8] px-3.5 py-1 text-xs font-semibold text-sky-950/80">
                Clic derecho o → : próximo · ← :{" "}
                {indiceTemaActual === 0 ? "volver al índice" : "anterior"} · Apartado{" "}
                {indiceTemaActual + 1} de {temasActuales.length}
              </span>

              <button
                type="button"
                onClick={handleIrAlProximo}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#134E8E] px-4 py-2 text-xs font-bold text-white transition-colors duration-150 hover:bg-[#0D3B6E]"
              >
                <span>{esUltimoTema ? "Volver al índice" : "Próximo"}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <article className="rounded-3xl border border-[#8A5A1E]/25 bg-[#F5F1E8] p-6 sm:p-8 lg:p-10">
              <div className="border-b border-[#8A5A1E]/20 pb-5">
                <span className="inline-block rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#134E8E] uppercase">
                  {tarjetasConFotos.find((t) => t.id === seccionActiva)?.titulo} ·{" "}
                  {temaActivo.codigo}
                </span>
                <h1 className="mt-3 font-serif text-3xl font-extrabold tracking-tight text-[#0F294A] sm:text-4xl">
                  {temaActivo.titulo}
                </h1>
                <div className="mt-3">
                  <EscenaAnimadaCasoDeUso temaId={temaActivo.id} />
                </div>
                <p className="mt-3 max-w-4xl text-sm text-sky-950/80 sm:text-base">{temaActivo.resumen}</p>
              </div>

              <div className="mt-7 space-y-8 text-sm leading-relaxed text-sky-950/90 sm:text-[15px]">
                {temaActivo.bloques.map((bloque, idx) => (
                  <div key={idx} className="space-y-3.5">
                    <h2 className="flex items-center gap-3 font-serif text-xl font-extrabold tracking-tight text-[#0F294A] sm:text-2xl">
                      <span className="h-6 w-1.5 shrink-0 rounded-full bg-[#8A5A1E]" />
                      <span>{bloque.subtitulo}</span>
                    </h2>

                    {bloque.accesoRapidoGantt && (
                      <div>
                        <button
                          type="button"
                          onClick={handleIrAlGanttEnPagina}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#134E8E]/35 bg-[#FAF8F4] px-4 py-2 text-xs font-extrabold text-[#134E8E] transition-colors duration-150 hover:bg-[#134E8E] hover:text-white"
                        >
                          <span>Ir al Diagrama de Gantt (2.6) en esta página</span>
                          <span aria-hidden="true">↓</span>
                        </button>
                      </div>
                    )}

                    {bloque.parrafos?.map((p, pIdx) => (
                      <p key={pIdx} className="max-w-5xl whitespace-pre-line">
                        {p}
                      </p>
                    ))}

                    {bloque.items && bloque.items.length > 0 && (
                      <ul className="space-y-3">
                        {bloque.items.map((it, iIdx) => (
                          <li
                            key={iIdx}
                            className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] px-5 py-3.5"
                          >
                            {it.etiqueta && (
                              <strong className="block font-bold text-[#0F294A]">
                                {it.etiqueta}
                              </strong>
                            )}
                            {it.texto && (
                              <span className={it.etiqueta ? "mt-1 block" : ""}>
                                {it.texto}
                              </span>
                            )}
                            {it.lineas && it.lineas.length > 0 && (
                              <div className="mt-2 space-y-1.5 border-t border-[#8A5A1E]/15 pt-2.5 text-sky-950/90">
                                {it.lineas.map((linea, lIdx) => (
                                  <p key={lIdx} className="leading-snug">
                                    {linea}
                                  </p>
                                ))}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {(bloque.soloImagen || bloque.imagenKey) && (
                      <EspacioImagen
                        label={bloque.labelImagen ?? bloque.subtitulo}
                        src={
                          bloque.imagenKey
                            ? espaciosImagenes[bloque.imagenKey]
                            : undefined
                        }
                        onAmpliar={setImagenModal}
                      />
                    )}

                    {bloque.tabla && (
                      <div className="overflow-x-auto rounded-2xl border border-[#8A5A1E]/25 bg-[#FAF8F4]">
                        <table className="w-full border-collapse text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-[#8A5A1E]/20 bg-[#E8F2FA] text-[#0C4A6E]">
                              {bloque.tabla.encabezados.map((enc, eIdx) => (
                                <th key={eIdx} className="px-4 py-2.5 font-bold">
                                  {enc}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#8A5A1E]/15 bg-[#FAF8F4]">
                            {bloque.tabla.filas.map((fila, fIdx) => (
                              <tr key={fIdx} className="align-top">
                                {fila.map((celda, cIdx) => (
                                  <td key={cIdx} className="whitespace-pre-line px-4 py-3">
                                    {celda}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {bloque.seccionInternaGantt && <SeccionDiagramaGanttInterno />}

                    {bloque.prototipoEnlace && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleAbrirPrototipoEnSistema(
                              bloque.prototipoEnlace!.modulo,
                              bloque.prototipoEnlace!.hashDestino
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#134E8E] bg-[#FAF8F4] px-5 py-3 text-xs font-extrabold tracking-wide text-[#0F294A] uppercase transition-colors duration-150 hover:bg-[#134E8E] hover:text-white sm:text-sm"
                        >
                          <span>{bloque.prototipoEnlace.textoBoton}</span>
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-[#8A5A1E]/20 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleIrAlAnterior}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-5 py-2.5 text-xs font-bold text-[#0F294A] transition-colors duration-150 hover:bg-[#E0F2FE]"
                  >
                    <span aria-hidden="true">←</span>
                    <span>{indiceTemaActual === 0 ? "Volver al índice" : "Anterior"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleVolverAIndice}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-5 py-2.5 text-xs font-bold text-[#0F294A] transition-colors duration-150 hover:bg-[#E0F2FE]"
                  >
                    <span>Volver al índice</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleIrAlProximo}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#134E8E] px-5 py-2.5 text-xs font-extrabold text-white transition-colors duration-150 hover:bg-[#0D3B6E]"
                >
                  <span>{esUltimoTema ? "Terminar y volver al índice" : "Ir al próximo apartado"}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          </section>
        ) : (
          <section className="mx-auto max-w-[1380px] px-6 py-10 sm:px-8 lg:px-10">
            <div className="mb-8 rounded-3xl border border-[#8A5A1E]/25 bg-[#F5F1E8] p-6 sm:p-8">
              <span className="text-xs font-extrabold tracking-widest text-[#8A5A1E] uppercase">
                TFI Unificado · Delmic Azúcar
              </span>
              <h1 className="mt-1 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] uppercase sm:text-4xl">
                {tarjetasConFotos.find((t) => t.id === seccionActiva)?.titulo} — Índice
              </h1>
              <p className="mt-1.5 text-sm text-sky-950/80">
                Tocá un apartado para abrir su contenido completo.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {temasActuales.map((tema) => (
                <button
                  key={tema.id}
                  type="button"
                  onClick={() => {
                    setTemaSeleccionadoId(tema.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-[28px] border border-[#8A5A1E]/25 bg-[#F5F1E8] p-6 text-left transition-colors duration-150 hover:border-[#134E8E] hover:bg-[#FAF8F4]"
                >
                  <div>
                    <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-[#8A5A1E]/30 bg-[#FAF8F4] px-3 font-mono text-sm font-extrabold text-[#134E8E]">
                      {tema.codigo}
                    </span>
                    <h2 className="mt-3 font-serif text-xl font-extrabold tracking-tight text-[#0F294A] group-hover:text-[#134E8E] sm:text-2xl">
                      {tema.titulo}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-sky-950/85 sm:text-base">
                      {tema.resumen}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between pt-2">
                    <span className="rounded-full border border-[#8A5A1E]/20 bg-[#FAF8F4] px-3.5 py-1 text-xs font-bold tracking-wider text-[#0C4A6E] uppercase transition-colors duration-150 group-hover:border-[#134E8E] group-hover:bg-[#134E8E] group-hover:text-white">
                      Abrir tema
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-sm font-bold text-[#134E8E]"
                    >
                      →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )
      ) : (
        <>
          <section className="w-full pt-4">
            <div className="mx-auto max-w-[1380px] px-6 sm:px-8 lg:px-10">
              <div className="relative h-[540px] w-full overflow-hidden rounded-3xl border-2 border-[#8A5A1E]/35 bg-[#102B50] sm:h-[600px]">
                {portadaEsImagen ? (
                  <img
                    src={rutaVideoPortada}
                    alt="Portada Delmic Azúcar"
                    onClick={() =>
                      setImagenModal({
                        src: rutaVideoPortada,
                        titulo: "Portada Delmic Azúcar",
                      })
                    }
                    className="h-full w-full cursor-zoom-in object-cover object-center"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    src={rutaVideoPortada}
                    autoPlay
                    loop
                    muted={silenciado}
                    playsInline
                    onTimeUpdate={handleTimeUpdateVideo}
                    className="h-full w-full object-cover object-center"
                  />
                )}

                <div
                  className={`pointer-events-none absolute inset-0 bg-[#07152B]/55 transition-opacity duration-200 ${
                    faseHero === "limpio" ? "opacity-0" : "opacity-100"
                  }`}
                />

                <div
                  className={`pointer-events-none relative z-10 flex h-full flex-col justify-end p-6 text-white transition-opacity duration-200 sm:p-10 ${
                    faseHero === "limpio" ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-4xl rounded-3xl border border-[#E6C99B]/40 bg-[#102B50]/92 p-5 text-center sm:p-7">
                    <span className="inline-flex rounded-full border border-[#E6C99B]/45 bg-[#07152B]/65 px-4 py-1.5 text-[10px] font-extrabold tracking-[0.18em] text-[#E6C99B] uppercase sm:text-xs">
                      UTN · FRT · Comisión 2KA01
                    </span>
                    <h1 className="mt-3 font-serif text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                      Delmic Azúcar
                    </h1>
                    <p className="mt-1 text-xs font-bold tracking-[0.18em] text-sky-200 uppercase sm:text-sm">
                      {ETIQUETA_FRACCIONADORA}
                    </p>
                    {faseHero === "institucional" ? (
                      <div className="mx-auto mt-5 grid w-full max-w-3xl grid-cols-1 gap-4 border-t border-white/20 pt-4 text-left sm:grid-cols-2 sm:gap-8">
                        <div className="rounded-2xl border border-white/15 bg-[#07152B]/70 px-4 py-3">
                          <h2 className="mb-2 text-center text-sm font-extrabold tracking-wider text-[#E6C99B] uppercase sm:text-base">
                            Docentes a cargo:
                          </h2>
                          <ul className="space-y-2 text-center text-sm font-semibold leading-relaxed text-white sm:text-base">
                            {profesores.map((nombre, i) => (
                              <li key={`profesor-${i}`}>• {nombre}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-[#07152B]/70 px-4 py-3">
                          <h2 className="mb-2 text-center text-sm font-extrabold tracking-wider text-[#E6C99B] uppercase sm:text-base">
                            Integrantes:
                          </h2>
                          <ul className="space-y-2 text-center text-sm font-semibold leading-relaxed text-white sm:text-base">
                            {integrantes.map((nombre, i) => (
                              <li key={`integrante-${i}`}>• {nombre}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <p className="mx-auto mt-5 max-w-3xl text-sm leading-relaxed text-sky-50 sm:text-base">
                        “{DESCRIPCION_HERO}”
                      </p>
                    )}
                  </div>
                </div>

                {!portadaEsImagen && (
                  <button
                    type="button"
                    onClick={handleToggleSonido}
                    className="fixed right-6 bottom-6 z-50 cursor-pointer rounded-full border border-[#8A5A1E]/40 bg-[#FAF8F4] px-4 py-2.5 text-xs font-extrabold text-[#0F294A] transition-colors duration-150 hover:bg-[#F5F1E8]"
                  >
                    {silenciado ? "🔇 Activar sonido" : "🔊 Silenciar"}
                  </button>
                )}
              </div>
            </div>
          </section>

          <BandaFlujoAzucar />

          {/* Bloque debajo del video: Integrantes (con legajos) y Profesores a cargo */}
          <section className="mx-auto max-w-[1380px] px-6 pt-10 sm:px-8 lg:px-10">
            <div className="relative rounded-3xl border border-[#8A5A1E]/30 bg-[#F5F1E8] p-6 pt-8 sm:p-8 sm:pt-9">
              <div className="mx-auto -mt-12 mb-3 flex w-fit items-center gap-2.5 rounded-full border border-[#E6C99B]/50 bg-[#102B50] px-4 py-1.5 text-[#E6C99B]">
                <IconoCanasAzucar className="h-7 w-7" />
                <span className="text-[10px] font-extrabold tracking-[0.2em] text-[#E6C99B] uppercase">
                  Legado Azucarero · Delmic
                </span>
              </div>

              <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#8A5A1E]/20 pb-4">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.2em] text-[#8A5A1E] uppercase">
                    Equipo Académico y del Proyecto
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] sm:text-3xl">
                    Integrantes y Docentes a Cargo
                  </h2>
                </div>
                <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3.5 py-1 text-xs font-extrabold text-[#134E8E]">
                  Grupo 8 · Comisión 2KA01
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-extrabold text-[#0F294A] sm:text-xl">
                      Integrantes
                    </h3>
                    <span className="rounded-full bg-[#102B50] px-3 py-0.5 text-[11px] font-bold text-[#E6C99B]">
                      {integrantes.length} alumnos
                    </span>
                  </div>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {integrantes.map((nombre, i) => (
                      <li
                        key={`bloque-integrante-${i}`}
                        className="rounded-xl border border-[#8A5A1E]/15 bg-[#F5F1E8]/75 px-3.5 py-2.5 text-xs font-bold text-[#0F294A] sm:text-sm"
                      >
                        • {nombre}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#8A5A1E]/20 bg-[#FAF8F4] p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-extrabold text-[#0F294A] sm:text-xl">
                      Profesores a cargo
                    </h3>
                    <span className="rounded-full bg-[#134E8E] px-3 py-0.5 text-[11px] font-bold text-white">
                      Cátedra
                    </span>
                  </div>
                  <ul className="space-y-2.5">
                    {profesores.map((nombre, i) => (
                      <li
                        key={`bloque-profesor-${i}`}
                        className="rounded-xl border border-[#8A5A1E]/15 bg-[#F5F1E8]/75 px-4 py-3 text-xs font-bold text-[#0F294A] sm:text-sm"
                      >
                        • {nombre}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Secciones de Avance 1 a Avance 4 + Sistema de Gestión */}
          <section
            ref={grillaRef}
            className="mx-auto max-w-[1380px] scroll-mt-24 px-6 py-10 sm:px-8 lg:px-10"
          >
            <div className="relative rounded-3xl border border-[#8A5A1E]/30 bg-[#F5F1E8] p-6 pt-8 sm:p-8 sm:pt-9">
              <div className="mx-auto -mt-12 mb-3 flex w-fit items-center gap-2.5 rounded-full border border-[#E6C99B]/50 bg-[#102B50] px-4 py-1.5 text-[#E6C99B]">
                <IconoCanasAzucar className="h-7 w-7" />
                <span className="text-[10px] font-extrabold tracking-[0.2em] text-[#E6C99B] uppercase">
                  Cosecha del Conocimiento · TFI
                </span>
              </div>

              <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#8A5A1E]/20 pb-4">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.2em] text-[#8A5A1E] uppercase">
                    Estructura del Trabajo Final Integrador
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] sm:text-3xl">
                    Avances del Proyecto y Sistema de Gestión
                  </h2>
                </div>
                <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3.5 py-1 text-xs font-extrabold text-[#134E8E]">
                  Avances 1–4 + SGA
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {tarjetasConFotos.map((item) => {
                  const esSistema = Boolean(item.destacada);
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleAbrirSeccion(item.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleAbrirSeccion(item.id);
                        }
                      }}
                      className={`group flex cursor-pointer flex-col justify-between rounded-[28px] p-6 text-left transition-colors duration-150 ${
                        esSistema
                          ? "border-2 border-[#134E8E] bg-[#E8F2FA] hover:bg-[#DCEBFA]"
                          : "border border-[#8A5A1E]/25 bg-[#FAF8F4] hover:border-[#134E8E] hover:bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase ${
                              esSistema
                                ? "bg-[#134E8E] text-white"
                                : "border border-[#8A5A1E]/25 bg-[#F5F1E8] text-[#102B50]"
                            }`}
                          >
                            {esSistema ? "Aplicación en vivo" : "Documentación TFI"}
                          </span>
                          <span className="text-xs font-extrabold text-[#8A5A1E]">
                            {item.id.toUpperCase()}
                          </span>
                        </div>

                        <h3 className="mt-3 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] group-hover:text-[#134E8E]">
                          {item.titulo}
                        </h3>
                        <p className="mt-2 text-sm italic leading-relaxed text-[#17466F]">
                          {item.frase}
                        </p>
                        <p className="mt-2.5 text-xs font-semibold text-sky-950/75">
                          {item.subtitulo}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#8A5A1E]/15 pt-4">
                        <span className="text-xs font-extrabold text-[#134E8E] uppercase">
                          {esSistema ? "Abrir sistema" : "Ver índice y temas"}
                        </span>
                        <span
                          aria-hidden="true"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#102B50] text-xs font-extrabold text-white transition-colors duration-150 group-hover:bg-[#134E8E]"
                        >
                          →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-[1380px] px-6 py-10 sm:px-8 lg:px-10">
            <div className="relative rounded-3xl border border-[#8A5A1E]/30 bg-[#F5F1E8] p-6 pt-8 sm:p-8 sm:pt-9">
              <div className="mx-auto -mt-12 mb-3 flex w-fit items-center gap-2.5 rounded-full border border-[#E6C99B]/50 bg-[#102B50] px-4 py-1.5 text-[#E6C99B]">
                <IconoCanasAzucar className="h-7 w-7" />
                <span className="text-[10px] font-extrabold tracking-[0.2em] text-[#E6C99B] uppercase">
                  Raíces de Concepción · Tucumán
                </span>
              </div>

              <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-[#8A5A1E]/20 pb-4">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.2em] text-[#8A5A1E] uppercase">
                    Identidad y Operación
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-extrabold tracking-tight text-[#0F294A] sm:text-3xl">
                    Quiénes Somos y Cómo Trabajamos
                  </h2>
                </div>
                <span className="rounded-full border border-[#8A5A1E]/25 bg-[#FAF8F4] px-3.5 py-1 text-xs font-extrabold text-[#134E8E]">
                  Legado Delfín &amp; Micaela
                </span>
              </div>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                <div className="flex flex-col justify-between rounded-3xl border border-[#8A5A1E]/25 bg-[#FAF8F4] p-6">
                  <div>
                    <h3 className="font-serif text-xl font-extrabold text-[#0F294A]">
                      Nuestro Equipo
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-sky-950/85">
                      Un equipo comprometido que une el trabajo de campo y la operación diaria en
                      planta con el orden administrativo de la fraccionadora.
                    </p>
                  </div>
                  <div className="mt-5 h-56 overflow-hidden rounded-2xl border border-[#8A5A1E]/20 bg-[#F5F1E8]">
                    <CarruselDosFotos
                      fotos={
                        [
                          espaciosImagenes["foto-equipo"],
                          espaciosImagenes["foto-equipo-2"],
                        ].filter((x): x is string => Boolean(x))
                      }
                      titulo="Nuestro Equipo"
                      icono="👥"
                      intervaloMs={3000}
                      onAmpliar={setImagenModal}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-3xl border border-[#8A5A1E]/25 bg-[#FAF8F4] p-6">
                  <div>
                    <h3 className="font-serif text-xl font-extrabold text-[#0F294A]">
                      Nuestro Establecimiento
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-sky-950/85">
                      En Concepción, Tucumán, honramos la historia de Delfín y Micaela cuidando
                      cada etapa desde la recepción hasta el despacho.
                    </p>
                  </div>
                  <div className="mt-5 h-56 overflow-hidden rounded-2xl border border-[#8A5A1E]/20 bg-[#F5F1E8]">
                    <CarruselDosFotos
                      fotos={
                        [
                          espaciosImagenes["foto-establecimiento"],
                          espaciosImagenes["foto-establecimiento-2"],
                        ].filter((x): x is string => Boolean(x))
                      }
                      titulo="Nuestro Establecimiento"
                      icono="🏭"
                      intervaloMs={3400}
                      onAmpliar={setImagenModal}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-3xl border border-[#8A5A1E]/25 bg-[#FAF8F4] p-6">
                  <div>
                    <h3 className="font-serif text-xl font-extrabold text-[#0F294A]">
                      Nuestro Proceso
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-sky-950/85">
                      Recepción en bolsas de 50 kg, fraccionamiento en bolsas de 1 kg, armado de
                      fardos de 10 kg, control de mermas y registro de ventas.
                    </p>
                  </div>
                  <div className="mt-5 h-56 overflow-hidden rounded-2xl border border-[#8A5A1E]/20 bg-[#F5F1E8]">
                    <CarruselDosFotos
                      fotos={
                        [
                          espaciosImagenes["foto-proceso"],
                          espaciosImagenes["foto-proceso-2"],
                        ].filter((x): x is string => Boolean(x))
                      }
                      titulo="Nuestro Proceso"
                      icono="📦"
                      intervaloMs={3800}
                      onAmpliar={setImagenModal}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      <footer className="mt-10 border-t-2 border-[#E6C99B]/55 bg-[#102B50] text-white">
        <div className="mx-auto flex max-w-[1380px] flex-col items-center justify-between gap-4 px-6 py-7 text-center sm:flex-row sm:px-8 sm:text-left lg:px-10">
          <div className="flex items-center gap-3">
            <img
              src={rutaLogoDelmic}
              alt="Logo Delmic Azúcar"
              className="h-11 w-auto max-w-[120px] object-contain"
            />
            <div>
              <p className="font-serif text-base font-extrabold tracking-tight text-white">
                Delmic Azúcar
              </p>
              <p className="text-xs text-sky-200">
                Concepción, Tucumán · Fraccionadora de Azúcar
              </p>
            </div>
          </div>

          <p className="text-xs text-sky-200/85">
            Trabajo Final Integrador · Grupo 8 · Comisión 2KA01 · UTN FRT
          </p>
        </div>
      </footer>
    </div>
  );
}
