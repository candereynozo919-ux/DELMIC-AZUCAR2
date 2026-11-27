import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Vista =
  | "inicio"
  | "recepcion"
  | "deposito"
  | "produccion"
  | "merma"
  | "ventas"
  | "reporte";

export type Rol = "deposito" | "produccion" | "finanzas" | "gerencia";

export const ROLES: Record<Rol, { label: string; actor: string; nombre: string }> = {
  deposito: { label: "Depósito", actor: "Operario de Depósito", nombre: "Christian Abregú" },
  produccion: { label: "Producción", actor: "Operario de Producción", nombre: "Martín Quiroga" },
  finanzas: { label: "Finanzas", actor: "Personal de Finanzas", nombre: "Encargada de Finanzas" },
  gerencia: { label: "Gerencia", actor: "Gerente General", nombre: "Gerente General" },
};

export type Proveedor = { id: number; cuit: string; razonSocial: string; localidad: string };
export type Deposito = {
  idDeposito: string;
  nombre: string;
  sectores: string[];
  capacidadKg: number;
  ocupadoKg: number;
  responsable: string;
};
export type Supervisor = { legajo: string; nombre: string; pin: string; rol: string };
export type Cliente = { idCliente: number; razonSocial: string; tipoCliente: "Mayorista" | "Minorista" };
export type Remito = {
  nroRemito: string;
  idProveedor: number;
  fechaRecepcion: string;
  estadoRemito: string;
  operario: string;
};
export type Ubicacion = { idDeposito: string; depositoNombre: string; sector: string };
export type LoteMP = {
  nroLote: string;
  nroLoteOrigen: string;
  nroRemito: string;
  idProveedor: number;
  proveedorNombre: string;
  fechaIngreso: string;
  cantBolsas50kg: number;
  stockActualBolsas: number;
  pesoTotalKg: number;
  estadoLote: "Pendiente de Ubicación" | "Almacenado";
  ubicacion: Ubicacion | null;
};
export type Comprobante = {
  nroComprobante: string;
  fechaAsignacion: string;
  horaAsignacion: string;
  turno: string;
  operario: string;
  nroLote: string;
  nroLoteOrigen: string;
  cantBolsas50kg: number;
  pesoTotalKg: number;
  depositoNombre: string;
  sector: string;
};
export type OrdenProduccion = {
  nroOrden: string;
  fecha: string;
  turno: string;
  operario: string;
  codigoMaquina: string;
  nroLoteMP: string;
  bolsas50kgConsumidas: number;
  rendimientoTeorico: number;
  fardosReales: number;
  nroLoteFardo: string;
};
export type LotePT = {
  nroLoteFardo: string;
  fechaEnvasado: string;
  turno: string;
  cantBolsas1kg: number;
  stockFardos: number;
  tipoDeProducto: string;
  pesoFardoKg: number;
  loteMateriaPrimaOrigen: string;
};
export type Baja = {
  idBaja: string;
  fecha: string;
  hora: string;
  origen: string;
  nroLote: string;
  motivo: string;
  cantidadBajaKg: number;
  autorizadoPor: string;
  supervisorNombre: string;
  operario: string;
  soloDocumental: boolean;
};
export type Venta = {
  nroVenta: string;
  nroRemitoSalida: string;
  fecha: string;
  hora: string;
  cliente: string;
  tipoCliente: string;
  nroLoteFardo: string;
  cantidadFardos: number;
  precioUnitario: number;
  montoTotal: number;
  formaPago: string;
  estadoVenta: string;
  operario: string;
};
export type Actividad = { id: string; fecha: string; hora: string; texto: string; vista: Vista };
export type Umbral = { mpBolsas: number; ptFardos: number };
export type MermaPrefill = {
  nroLote: string;
  kg: number;
  origen: "proceso";
  nota: string;
};

export type Ok<T> = { ok: true } & T;
export type Err = { ok: false; error: string; sugerencia?: string };
export type Result<T> = Ok<T> | Err;

type Data = {
  seq: number;
  contadorVentas: number;
  rol: Rol;
  vista: Vista;
  proveedores: Proveedor[];
  depositos: Deposito[];
  supervisores: Supervisor[];
  clientes: Cliente[];
  remitos: Remito[];
  lotesMP: LoteMP[];
  comprobantes: Comprobante[];
  ordenes: OrdenProduccion[];
  lotesPT: LotePT[];
  bajas: Baja[];
  ventas: Venta[];
  actividad: Actividad[];
  umbral: Umbral;
  mermaPrefill: MermaPrefill | null;
};

type RecepcionIn = {
  operario: string;
  fechaRecepcion: string;
  idProveedor: number;
  nroRemito: string;
  nroLoteOrigen: string;
  cantBolsas50kg: number;
};
type AsignarIn = {
  nroLote: string;
  idDeposito: string;
  sector: string;
  operario: string;
  turno: string;
};
type ProduccionIn = {
  operario: string;
  fecha: string;
  turno: string;
  codigoMaquina: string;
  nroLote: string;
  cantBolsasVolcadas: number;
  cantFardosReales: number;
};
type BajaIn = {
  operario: string;
  origen: "mp" | "pt" | "proceso";
  nroLote: string;
  motivo: string;
  cantidadKg: number;
  legajo: string;
  pin: string;
  soloDocumental: boolean;
};
type VentaIn = {
  operario: string;
  idCliente: number;
  nroLoteFardo: string;
  cantidadFardos: number;
  precioUnitario: number;
  formaPago: string;
};

type Actions = {
  setRol: (rol: Rol) => void;
  setVista: (vista: Vista) => void;
  setMermaPrefill: (p: MermaPrefill | null) => void;
  setUmbral: (u: Umbral) => void;
  recepcionar: (input: RecepcionIn) => Result<{ lote: LoteMP; mensaje: string }>;
  asignar: (input: AsignarIn) => Result<{ comprobante: Comprobante; mensaje: string }>;
  producir: (input: ProduccionIn) => Result<{ orden: OrdenProduccion; mensaje: string }>;
  registrarBaja: (input: BajaIn) => Result<{ baja: Baja; mensaje: string }>;
  vender: (input: VentaIn) => Result<{ venta: Venta; mensaje: string }>;
  reset: () => void;
};

const TIPO_FARDO = "Fardo Delmic de 10 kg (10 bolsas de 1 kg)";

function pad(n: number, w = 2) {
  return String(n).padStart(w, "0");
}

export function ahora() {
  const d = new Date();
  return {
    fecha: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hora: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function log(data: Data, texto: string, vista: Vista): Actividad {
  const t = ahora();
  return { id: `ACT-${data.seq}`, fecha: t.fecha, hora: t.hora, texto, vista };
}

function seed(): Data {
  return {
    seq: 40,
    contadorVentas: 128,
    rol: "deposito",
    vista: "inicio",
    proveedores: [
      { id: 1, cuit: "30-50001234-9", razonSocial: "Ingenio Providencia", localidad: "Río Seco, Tucumán" },
      { id: 2, cuit: "30-50005678-2", razonSocial: "Ingenio Concepción", localidad: "Banda del Río Salí, Tucumán" },
      { id: 3, cuit: "30-50009012-5", razonSocial: "Ingenio La Florida", localidad: "La Florida, Tucumán" },
      { id: 4, cuit: "30-50003456-8", razonSocial: "Ingenio Leales", localidad: "Leales, Tucumán" },
    ],
    depositos: [
      {
        idDeposito: "DEP-01",
        nombre: "Depósito Central",
        sectores: ["Sector 1", "Sector 2", "Sector 3"],
        capacidadKg: 50000,
        ocupadoKg: 12500,
        responsable: "Christian Abregú",
      },
      {
        idDeposito: "DEP-02",
        nombre: "Depósito Auxiliar Norte",
        sectores: ["Pasillo A", "Pasillo B"],
        capacidadKg: 30000,
        ocupadoKg: 3500,
        responsable: "Christian Abregú",
      },
      {
        idDeposito: "DEP-03",
        nombre: "Depósito Sur",
        sectores: ["Sector Único"],
        capacidadKg: 10000,
        ocupadoKg: 10000,
        responsable: "Christian Abregú",
      },
    ],
    supervisores: [
      { legajo: "1025", nombre: "Carlos Gómez", pin: "1234", rol: "Supervisor de Planta" },
      { legajo: "1050", nombre: "Laura Méndez", pin: "4321", rol: "Supervisora de Calidad" },
    ],
    clientes: [
      { idCliente: 1, razonSocial: "Distribuidora Norte", tipoCliente: "Mayorista" },
      { idCliente: 2, razonSocial: "Supermercado El Sol", tipoCliente: "Mayorista" },
      { idCliente: 3, razonSocial: "Almacén San Martín", tipoCliente: "Minorista" },
      { idCliente: 4, razonSocial: "Autoservicio Tucumán", tipoCliente: "Minorista" },
    ],
    remitos: [
      { nroRemito: "0001-00000001", idProveedor: 1, fechaRecepcion: "2026-11-12", estadoRemito: "Procesado", operario: "Christian Abregú" },
      { nroRemito: "0001-00000018", idProveedor: 2, fechaRecepcion: "2026-11-16", estadoRemito: "Procesado", operario: "Christian Abregú" },
      { nroRemito: "0001-00000022", idProveedor: 3, fechaRecepcion: "2026-11-19", estadoRemito: "Procesado", operario: "Christian Abregú" },
      { nroRemito: "0001-00000031", idProveedor: 1, fechaRecepcion: "2026-11-24", estadoRemito: "Procesado", operario: "Christian Abregú" },
    ],
    lotesMP: [
      {
        nroLote: "LOTE-50K-8894",
        nroLoteOrigen: "LOT-ORIG-8894",
        nroRemito: "0001-00000001",
        idProveedor: 1,
        proveedorNombre: "Ingenio Providencia",
        fechaIngreso: "2026-11-12",
        cantBolsas50kg: 200,
        stockActualBolsas: 160,
        pesoTotalKg: 8000,
        estadoLote: "Almacenado",
        ubicacion: { idDeposito: "DEP-01", depositoNombre: "Depósito Central", sector: "Sector 1" },
      },
      {
        nroLote: "LOTE-50K-7741",
        nroLoteOrigen: "LOT-ORIG-7741",
        nroRemito: "0001-00000018",
        idProveedor: 2,
        proveedorNombre: "Ingenio Concepción",
        fechaIngreso: "2026-11-16",
        cantBolsas50kg: 110,
        stockActualBolsas: 90,
        pesoTotalKg: 4500,
        estadoLote: "Almacenado",
        ubicacion: { idDeposito: "DEP-01", depositoNombre: "Depósito Central", sector: "Sector 2" },
      },
      {
        nroLote: "LOTE-50K-4410",
        nroLoteOrigen: "LOT-ORIG-4410",
        nroRemito: "0001-00000022",
        idProveedor: 3,
        proveedorNombre: "Ingenio La Florida",
        fechaIngreso: "2026-11-19",
        cantBolsas50kg: 80,
        stockActualBolsas: 70,
        pesoTotalKg: 3500,
        estadoLote: "Almacenado",
        ubicacion: { idDeposito: "DEP-02", depositoNombre: "Depósito Auxiliar Norte", sector: "Pasillo A" },
      },
      {
        nroLote: "LOTE-50K-9954",
        nroLoteOrigen: "LOT-ORIG-9954",
        nroRemito: "0001-00000031",
        idProveedor: 1,
        proveedorNombre: "Ingenio Providencia",
        fechaIngreso: "2026-11-24",
        cantBolsas50kg: 100,
        stockActualBolsas: 100,
        pesoTotalKg: 5000,
        estadoLote: "Pendiente de Ubicación",
        ubicacion: null,
      },
    ],
    comprobantes: [
      {
        nroComprobante: "COMP-REC-0001",
        fechaAsignacion: "2026-11-12",
        horaAsignacion: "09:40",
        turno: "Mañana",
        operario: "Christian Abregú",
        nroLote: "LOTE-50K-8894",
        nroLoteOrigen: "LOT-ORIG-8894",
        cantBolsas50kg: 200,
        pesoTotalKg: 10000,
        depositoNombre: "Depósito Central",
        sector: "Sector 1",
      },
    ],
    ordenes: [
      {
        nroOrden: "OP-0018",
        fecha: "2026-11-18",
        turno: "Mañana",
        operario: "Martín Quiroga",
        codigoMaquina: "MAQ-01",
        nroLoteMP: "LOTE-50K-8894",
        bolsas50kgConsumidas: 24,
        rendimientoTeorico: 120,
        fardosReales: 118,
        nroLoteFardo: "FARD-20261118-001",
      },
      {
        nroOrden: "OP-0019",
        fecha: "2026-11-20",
        turno: "Tarde",
        operario: "Martín Quiroga",
        codigoMaquina: "MAQ-02",
        nroLoteMP: "LOTE-50K-7741",
        bolsas50kgConsumidas: 16,
        rendimientoTeorico: 80,
        fardosReales: 78,
        nroLoteFardo: "FARD-20261120-002",
      },
      {
        nroOrden: "OP-0021",
        fecha: "2026-11-24",
        turno: "Mañana",
        operario: "Martín Quiroga",
        codigoMaquina: "MAQ-01",
        nroLoteMP: "LOTE-50K-4410",
        bolsas50kgConsumidas: 10,
        rendimientoTeorico: 50,
        fardosReales: 50,
        nroLoteFardo: "FARD-20261124-003",
      },
    ],
    lotesPT: [
      {
        nroLoteFardo: "FARD-20261118-001",
        fechaEnvasado: "2026-11-18",
        turno: "Mañana",
        cantBolsas1kg: 1180,
        stockFardos: 88,
        tipoDeProducto: TIPO_FARDO,
        pesoFardoKg: 10,
        loteMateriaPrimaOrigen: "LOTE-50K-8894",
      },
      {
        nroLoteFardo: "FARD-20261120-002",
        fechaEnvasado: "2026-11-20",
        turno: "Tarde",
        cantBolsas1kg: 780,
        stockFardos: 62,
        tipoDeProducto: TIPO_FARDO,
        pesoFardoKg: 10,
        loteMateriaPrimaOrigen: "LOTE-50K-7741",
      },
      {
        nroLoteFardo: "FARD-20261124-003",
        fechaEnvasado: "2026-11-24",
        turno: "Mañana",
        cantBolsas1kg: 500,
        stockFardos: 50,
        tipoDeProducto: TIPO_FARDO,
        pesoFardoKg: 10,
        loteMateriaPrimaOrigen: "LOTE-50K-4410",
      },
    ],
    bajas: [
      {
        idBaja: "BAJ-0001",
        fecha: "2026-11-18",
        hora: "13:10",
        origen: "Merma de proceso",
        nroLote: "LOTE-50K-8894",
        motivo: "Diferencia de rendimiento en tolva",
        cantidadBajaKg: 20,
        autorizadoPor: "1025",
        supervisorNombre: "Carlos Gómez",
        operario: "Martín Quiroga",
        soloDocumental: true,
      },
      {
        idBaja: "BAJ-0002",
        fecha: "2026-11-21",
        hora: "16:05",
        origen: "Materia prima",
        nroLote: "LOTE-50K-8894",
        motivo: "Azúcar de barrido (derrame)",
        cantidadBajaKg: 50,
        autorizadoPor: "1050",
        supervisorNombre: "Laura Méndez",
        operario: "Martín Quiroga",
        soloDocumental: false,
      },
    ],
    ventas: [
      {
        nroVenta: "V-00126",
        nroRemitoSalida: "RS-00126",
        fecha: "2026-11-19",
        hora: "11:20",
        cliente: "Supermercado El Sol",
        tipoCliente: "Mayorista",
        nroLoteFardo: "FARD-20261118-001",
        cantidadFardos: 30,
        precioUnitario: 18500,
        montoTotal: 555000,
        formaPago: "Transferencia",
        estadoVenta: "Despachada",
        operario: "Encargada de Finanzas",
      },
      {
        nroVenta: "V-00127",
        nroRemitoSalida: "RS-00127",
        fecha: "2026-11-22",
        hora: "10:05",
        cliente: "Distribuidora Norte",
        tipoCliente: "Mayorista",
        nroLoteFardo: "FARD-20261120-002",
        cantidadFardos: 16,
        precioUnitario: 18500,
        montoTotal: 296000,
        formaPago: "Cuenta corriente",
        estadoVenta: "Despachada",
        operario: "Encargada de Finanzas",
      },
    ],
    actividad: [
      { id: "ACT-1", fecha: "2026-11-24", hora: "08:30", texto: "Ingresó el lote LOTE-50K-9954, pendiente de ubicación.", vista: "deposito" },
      { id: "ACT-2", fecha: "2026-11-24", hora: "14:15", texto: "Producción OP-0021: 50 fardos en MAQ-01.", vista: "produccion" },
      { id: "ACT-3", fecha: "2026-11-22", hora: "10:05", texto: "Venta V-00127 a Distribuidora Norte, 16 fardos.", vista: "ventas" },
      { id: "ACT-4", fecha: "2026-11-21", hora: "16:05", texto: "Baja por barrido de 50 kg en LOTE-50K-8894.", vista: "merma" },
    ],
    umbral: { mpBolsas: 120, ptFardos: 40 },
    mermaPrefill: null,
  };
}

function remitoTomado(data: Data, nroRemito: string, idProveedor: number) {
  const nro = nroRemito.trim().toLowerCase();
  return data.remitos.some(
    (r) => r.nroRemito.trim().toLowerCase() === nro && r.idProveedor === idProveedor,
  );
}

export function loteFifo(lotes: LotePT[]) {
  return lotes
    .filter((l) => l.stockFardos > 0)
    .slice()
    .sort((a, b) => a.fechaEnvasado.localeCompare(b.fechaEnvasado))[0];
}

export const useDelmic = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...seed(),
      setRol: (rol) => set({ rol }),
      setVista: (vista) => set({ vista }),
      setMermaPrefill: (mermaPrefill) => set({ mermaPrefill }),
      setUmbral: (umbral) => set({ umbral }),
      recepcionar: (input) => {
        const s = get();
        if (!input.fechaRecepcion || !input.nroRemito.trim() || !input.nroLoteOrigen.trim()) {
          return { ok: false, error: "Completá fecha, remito y lote de origen." };
        }
        if (!Number.isFinite(input.cantBolsas50kg) || input.cantBolsas50kg <= 0) {
          return { ok: false, error: "La cantidad de bolsas de 50 kg tiene que ser mayor a cero." };
        }
        if (remitoTomado(s, input.nroRemito, input.idProveedor)) {
          return { ok: false, error: `El remito ${input.nroRemito.trim()} ya está registrado para este ingenio.` };
        }
        const proveedor = s.proveedores.find((p) => p.id === input.idProveedor);
        if (!proveedor) return { ok: false, error: "Elegí un ingenio de la lista." };
        const seq = s.seq + 1;
        const lote: LoteMP = {
          nroLote: `LOTE-50K-${pad(seq, 4)}`,
          nroLoteOrigen: input.nroLoteOrigen.trim(),
          nroRemito: input.nroRemito.trim(),
          idProveedor: proveedor.id,
          proveedorNombre: proveedor.razonSocial,
          fechaIngreso: input.fechaRecepcion,
          cantBolsas50kg: input.cantBolsas50kg,
          stockActualBolsas: input.cantBolsas50kg,
          pesoTotalKg: input.cantBolsas50kg * 50,
          estadoLote: "Pendiente de Ubicación",
          ubicacion: null,
        };
        const remito: Remito = {
          nroRemito: lote.nroRemito,
          idProveedor: proveedor.id,
          fechaRecepcion: input.fechaRecepcion,
          estadoRemito: "Procesado",
          operario: input.operario,
        };
        const base = { ...s, seq };
        const mensaje = `Recepción registrada. El lote ${lote.nroLote} quedó pendiente de ubicación.`;
        set({
          ...base,
          remitos: [remito, ...s.remitos],
          lotesMP: [lote, ...s.lotesMP],
          actividad: [log(base, mensaje, "recepcion"), ...s.actividad].slice(0, 24),
        });
        return { ok: true, lote, mensaje };
      },
      asignar: (input) => {
        const s = get();
        const lote = s.lotesMP.find((l) => l.nroLote === input.nroLote && l.estadoLote === "Pendiente de Ubicación");
        if (!lote) return { ok: false, error: "Ese lote no está pendiente de ubicación." };
        const deposito = s.depositos.find((d) => d.idDeposito === input.idDeposito);
        if (!deposito) return { ok: false, error: "Elegí un depósito." };
        if (!input.sector) return { ok: false, error: "Elegí el sector donde se deja el pallet." };
        const libre = deposito.capacidadKg - deposito.ocupadoKg;
        if (lote.pesoTotalKg > libre) {
          const alt = s.depositos.find((d) => d.capacidadKg - d.ocupadoKg >= lote.pesoTotalKg);
          return {
            ok: false,
            error: `${deposito.nombre} no alcanza: hay ${libre.toLocaleString("es-AR")} kg libres y el lote pesa ${lote.pesoTotalKg.toLocaleString("es-AR")} kg.`,
            sugerencia: alt
              ? `Hay lugar en ${alt.nombre} (${alt.sectores[0]}).`
              : "Ningún depósito tiene lugar para este lote.",
          };
        }
        const t = ahora();
        const seq = s.seq + 1;
        const comprobante: Comprobante = {
          nroComprobante: `COMP-REC-${pad(s.comprobantes.length + 1, 4)}`,
          fechaAsignacion: t.fecha,
          horaAsignacion: t.hora,
          turno: input.turno,
          operario: input.operario,
          nroLote: lote.nroLote,
          nroLoteOrigen: lote.nroLoteOrigen,
          cantBolsas50kg: lote.cantBolsas50kg,
          pesoTotalKg: lote.pesoTotalKg,
          depositoNombre: deposito.nombre,
          sector: input.sector,
        };
        const mensaje = `${lote.nroLote} quedó almacenado en ${deposito.nombre}, ${input.sector}.`;
        const base = { ...s, seq };
        set({
          ...base,
          depositos: s.depositos.map((d) =>
            d.idDeposito === deposito.idDeposito ? { ...d, ocupadoKg: d.ocupadoKg + lote.pesoTotalKg } : d,
          ),
          lotesMP: s.lotesMP.map((l) =>
            l.nroLote === lote.nroLote
              ? {
                  ...l,
                  estadoLote: "Almacenado" as const,
                  ubicacion: { idDeposito: deposito.idDeposito, depositoNombre: deposito.nombre, sector: input.sector },
                }
              : l,
          ),
          comprobantes: [comprobante, ...s.comprobantes],
          actividad: [log(base, mensaje, "deposito"), ...s.actividad].slice(0, 24),
        });
        return { ok: true, comprobante, mensaje };
      },
      producir: (input) => {
        const s = get();
        const bolsas = input.cantBolsasVolcadas;
        const fardos = input.cantFardosReales;
        if (!input.nroLote || !input.turno || !Number.isFinite(bolsas) || bolsas <= 0 || !Number.isFinite(fardos) || fardos <= 0) {
          return { ok: false, error: "Completá lote, turno y cantidades mayores a cero." };
        }
        const lote = s.lotesMP.find((l) => l.nroLote.toLowerCase() === input.nroLote.trim().toLowerCase());
        if (!lote) return { ok: false, error: `El lote ${input.nroLote} no existe.` };
        if (lote.estadoLote !== "Almacenado" || !lote.ubicacion) {
          return { ok: false, error: "Ese lote todavía no está ubicado en un depósito." };
        }
        const enteras = Math.floor(lote.pesoTotalKg / 50);
        if (bolsas > enteras) {
          return { ok: false, error: `No alcanza el stock de ${lote.nroLote}. Hay ${enteras} bolsas enteras.` };
        }
        const kg = bolsas * 50;
        const seq = s.seq + 1;
        const nroOrden = `OP-${pad(s.ordenes.length + 1, 4)}`;
        const nroLoteFardo = `FARD-${input.fecha.replaceAll("-", "")}-${pad(s.lotesPT.length + 1, 3)}`;
        const orden: OrdenProduccion = {
          nroOrden,
          fecha: input.fecha,
          turno: input.turno,
          operario: input.operario,
          codigoMaquina: input.codigoMaquina,
          nroLoteMP: lote.nroLote,
          bolsas50kgConsumidas: bolsas,
          rendimientoTeorico: bolsas * 5,
          fardosReales: fardos,
          nroLoteFardo,
        };
        const terminado: LotePT = {
          nroLoteFardo,
          fechaEnvasado: input.fecha,
          turno: input.turno,
          cantBolsas1kg: fardos * 10,
          stockFardos: fardos,
          tipoDeProducto: TIPO_FARDO,
          pesoFardoKg: 10,
          loteMateriaPrimaOrigen: lote.nroLote,
        };
        const mensaje = `Orden ${nroOrden} lista. Lote ${nroLoteFardo}: ${fardos} fardos.`;
        const base = { ...s, seq };
        const ubicacion = lote.ubicacion;
        set({
          ...base,
          lotesMP: s.lotesMP.map((l) =>
            l.nroLote === lote.nroLote
              ? { ...l, pesoTotalKg: l.pesoTotalKg - kg, stockActualBolsas: (l.pesoTotalKg - kg) / 50 }
              : l,
          ),
          depositos: s.depositos.map((d) =>
            d.idDeposito === ubicacion.idDeposito ? { ...d, ocupadoKg: Math.max(0, d.ocupadoKg - kg) } : d,
          ),
          ordenes: [orden, ...s.ordenes],
          lotesPT: [terminado, ...s.lotesPT],
          actividad: [log(base, mensaje, "produccion"), ...s.actividad].slice(0, 24),
        });
        return { ok: true, orden, mensaje };
      },
      registrarBaja: (input) => {
        const s = get();
        const sup = s.supervisores.find((x) => x.legajo === input.legajo);
        if (!sup || sup.pin !== input.pin.trim()) {
          return { ok: false, error: "La baja necesita el legajo y el PIN del supervisor." };
        }
        if (!input.motivo.trim()) return { ok: false, error: "Indicá el motivo." };
        if (!Number.isFinite(input.cantidadKg) || input.cantidadKg <= 0) {
          return { ok: false, error: "La cantidad tiene que ser mayor a cero." };
        }
        const seq = s.seq + 1;
        const t = ahora();
        const baja: Baja = {
          idBaja: `BAJ-${pad(s.bajas.length + 1, 4)}`,
          fecha: t.fecha,
          hora: t.hora,
          origen: input.origen === "mp" ? "Materia prima" : input.origen === "pt" ? "Producto terminado" : "Merma de proceso",
          nroLote: input.nroLote,
          motivo: input.motivo.trim(),
          cantidadBajaKg: input.cantidadKg,
          autorizadoPor: sup.legajo,
          supervisorNombre: sup.nombre,
          operario: input.operario,
          soloDocumental: input.soloDocumental,
        };
        if (input.soloDocumental) {
          const mensaje = `${baja.idBaja} registrada como merma de proceso, sin volver a descontar stock.`;
          const base = { ...s, seq };
          set({
            ...base,
            bajas: [baja, ...s.bajas],
            mermaPrefill: null,
            actividad: [log(base, mensaje, "merma"), ...s.actividad].slice(0, 24),
          });
          return { ok: true, baja, mensaje };
        }
        if (input.origen === "mp") {
          const lote = s.lotesMP.find((l) => l.nroLote === input.nroLote);
          if (!lote) return { ok: false, error: "No encuentro ese lote de materia prima." };
          if (input.cantidadKg > lote.pesoTotalKg) {
            return { ok: false, error: `Solo hay ${lote.pesoTotalKg.toLocaleString("es-AR")} kg en ${lote.nroLote}.` };
          }
          const peso = lote.pesoTotalKg - input.cantidadKg;
          const base = { ...s, seq };
          const mensaje = `${baja.idBaja}: se descontaron ${input.cantidadKg.toLocaleString("es-AR")} kg de ${lote.nroLote}.`;
          set({
            ...base,
            lotesMP: s.lotesMP.map((l) =>
              l.nroLote === lote.nroLote ? { ...l, pesoTotalKg: peso, stockActualBolsas: peso / 50 } : l,
            ),
            depositos:
              lote.ubicacion == null
                ? s.depositos
                : s.depositos.map((d) =>
                    d.idDeposito === lote.ubicacion?.idDeposito
                      ? { ...d, ocupadoKg: Math.max(0, d.ocupadoKg - input.cantidadKg) }
                      : d,
                  ),
            bajas: [baja, ...s.bajas],
            mermaPrefill: null,
            actividad: [log(base, mensaje, "merma"), ...s.actividad].slice(0, 24),
          });
          return { ok: true, baja, mensaje };
        }
        const pt = s.lotesPT.find((l) => l.nroLoteFardo === input.nroLote);
        if (!pt) return { ok: false, error: "No encuentro ese lote de fardos." };
        const fardos = input.cantidadKg / 10;
        if (!Number.isInteger(fardos)) {
          return { ok: false, error: "En producto terminado la baja se anota en fardos de 10 kg." };
        }
        if (fardos > pt.stockFardos) {
          return { ok: false, error: `Hay ${pt.stockFardos} fardos en ${pt.nroLoteFardo}.` };
        }
        const base = { ...s, seq };
        const mensaje = `${baja.idBaja}: se dieron de baja ${fardos} fardos de ${pt.nroLoteFardo}.`;
        set({
          ...base,
          lotesPT: s.lotesPT.map((l) =>
            l.nroLoteFardo === pt.nroLoteFardo
              ? { ...l, stockFardos: l.stockFardos - fardos, cantBolsas1kg: (l.stockFardos - fardos) * 10 }
              : l,
          ),
          bajas: [baja, ...s.bajas],
          mermaPrefill: null,
          actividad: [log(base, mensaje, "merma"), ...s.actividad].slice(0, 24),
        });
        return { ok: true, baja, mensaje };
      },
      vender: (input) => {
        const s = get();
        const cliente = s.clientes.find((c) => c.idCliente === input.idCliente);
        if (!cliente) return { ok: false, error: "Elegí un cliente." };
        const lote = s.lotesPT.find((l) => l.nroLoteFardo === input.nroLoteFardo);
        if (!lote) return { ok: false, error: "Elegí un lote de fardos." };
        if (!Number.isFinite(input.cantidadFardos) || input.cantidadFardos <= 0) {
          return { ok: false, error: "La cantidad de fardos tiene que ser mayor a cero." };
        }
        if (input.cantidadFardos > lote.stockFardos) {
          return { ok: false, error: `No hay stock suficiente. ${lote.nroLoteFardo} tiene ${lote.stockFardos} fardos.` };
        }
        if (!Number.isFinite(input.precioUnitario) || input.precioUnitario <= 0) {
          return { ok: false, error: "El precio tiene que ser mayor a cero." };
        }
        const t = ahora();
        const nro = s.contadorVentas;
        const venta: Venta = {
          nroVenta: `V-${pad(nro, 5)}`,
          nroRemitoSalida: `RS-${pad(nro, 5)}`,
          fecha: t.fecha,
          hora: t.hora,
          cliente: cliente.razonSocial,
          tipoCliente: cliente.tipoCliente,
          nroLoteFardo: lote.nroLoteFardo,
          cantidadFardos: input.cantidadFardos,
          precioUnitario: input.precioUnitario,
          montoTotal: input.cantidadFardos * input.precioUnitario,
          formaPago: input.formaPago,
          estadoVenta: "Despachada",
          operario: input.operario,
        };
        const seq = s.seq + 1;
        const mensaje = `${venta.nroVenta} registrada. Remito de salida ${venta.nroRemitoSalida}.`;
        const base = { ...s, seq, contadorVentas: nro + 1 };
        set({
          ...base,
          lotesPT: s.lotesPT.map((l) =>
            l.nroLoteFardo === lote.nroLoteFardo
              ? {
                  ...l,
                  stockFardos: l.stockFardos - input.cantidadFardos,
                  cantBolsas1kg: (l.stockFardos - input.cantidadFardos) * 10,
                }
              : l,
          ),
          ventas: [venta, ...s.ventas],
          actividad: [log(base, mensaje, "ventas"), ...s.actividad].slice(0, 24),
        });
        return { ok: true, venta, mensaje };
      },
      reset: () => {
        const rol = get().rol;
        set({ ...seed(), rol, vista: get().vista });
      },
    }),
    {
      name: "sga-delmic-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        seq: s.seq,
        contadorVentas: s.contadorVentas,
        rol: s.rol,
        proveedores: s.proveedores,
        depositos: s.depositos,
        supervisores: s.supervisores,
        clientes: s.clientes,
        remitos: s.remitos,
        lotesMP: s.lotesMP,
        comprobantes: s.comprobantes,
        ordenes: s.ordenes,
        lotesPT: s.lotesPT,
        bajas: s.bajas,
        ventas: s.ventas,
        actividad: s.actividad,
        umbral: s.umbral,
        mermaPrefill: s.mermaPrefill,
      }),
    },
  ),
);

export function stockMpBolsas(lotes: LoteMP[]) {
  return lotes.reduce((a, l) => a + l.stockActualBolsas, 0);
}
export function stockMpKg(lotes: LoteMP[]) {
  return lotes.reduce((a, l) => a + l.pesoTotalKg, 0);
}
export function stockFardos(lotes: LotePT[]) {
  return lotes.reduce((a, l) => a + l.stockFardos, 0);
}

export function fmtN(n: number) {
  return n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}
export function fmtKg(n: number) {
  return `${fmtN(n)} kg`;
}
export function fmtArs(n: number) {
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}
