import { useEffect, useState } from "react";
import { ROLES, useDelmic, type Rol, type Vista } from "../../lib/delmic/store";
import Inicio, {
  type ModuloSistemaGestion,
  type OrigenRetorno,
  type SeccionActivaInicio,
} from "./inicio";
import { Cu1 } from "./cu1";
import { Cu2 } from "./cu2";
import { Cu3 } from "./cu3";
import { Cu4 } from "./cu4";
import { Cu5 } from "./cu5";
import { Cu6 } from "./cu6";

type VistaModulo = Exclude<Vista, "inicio">;

const TABS: { id: VistaModulo; label: string }[] = [
  { id: "recepcion", label: "Recepción" },
  { id: "deposito", label: "Depósito" },
  { id: "produccion", label: "Producción" },
  { id: "merma", label: "Merma" },
  { id: "ventas", label: "Ventas" },
  { id: "reporte", label: "Reporte" },
];

const ETIQUETAS_CU: Record<string, string> = {
  "a3-cu-1": "Caso de Uso 1 (CU-01)",
  "a3-cu-2": "Caso de Uso 2 (CU-02)",
  "a3-cu-3": "Caso de Uso 3 (CU-03)",
  "a3-cu-4": "Caso de Uso 4 (CU-04)",
  "a3-cu-5": "Caso de Uso 5 (CU-05)",
  "a3-cu-6": "Caso de Uso 6 (CU-06)",
};

function esVistaModulo(valor: string): valor is VistaModulo {
  return TABS.some((t) => t.id === valor);
}

export function Boot() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sga-delmic-v1");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          state?: Partial<{ vista: Vista; rol: Rol }>;
        };
        if (parsed.state) {
          useDelmic.setState(parsed.state);
        }
      }
    } catch {
      /* datos viejos: se sigue con el ejemplo */
    }

    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash === "inicio" || esVistaModulo(hash)) {
        useDelmic.setState({ vista: hash });
      }
    };

    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return <App />;
}

function SistemaGestionEmbebido({
  moduloInicial,
  origenPrototipo,
  onVolverACasoDeUso,
}: {
  moduloInicial?: ModuloSistemaGestion;
  origenPrototipo?: OrigenRetorno | null;
  onVolverACasoDeUso?: () => void;
}) {
  const vista = useDelmic((s) => s.vista);
  const setVista = useDelmic((s) => s.setVista);
  const rol = useDelmic((s) => s.rol);
  const setRol = useDelmic((s) => s.setRol);

  useEffect(() => {
    if (moduloInicial && moduloInicial !== "general") {
      setVista(moduloInicial);
    } else if (vista === "inicio") {
      setVista("recepcion");
    }
  }, [moduloInicial, vista, setVista]);

  const ir = (id: VistaModulo) => {
    setVista(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  const moduloActual: VistaModulo =
    vista === "inicio" ? "recepcion" : vista;

  const etiquetaCasoDeUso = origenPrototipo?.temaOrigenId
    ? ETIQUETAS_CU[origenPrototipo.temaOrigenId] ?? "Caso de Uso"
    : null;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0F294A]">
      <header className="no-print border-b border-amber-950/15 bg-[#0F294A] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            {origenPrototipo && onVolverACasoDeUso && (
              <button
                type="button"
                onClick={onVolverACasoDeUso}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-sky-400/20 px-4 py-2 text-xs font-extrabold text-sky-100 ring-1 ring-sky-300/40 transition hover:bg-sky-400/30 hover:text-white"
              >
                <span aria-hidden="true">←</span>
                <span>
                  Volver a {etiquetaCasoDeUso ?? "Caso de Uso"}
                </span>
              </button>
            )}

            <div>
              <p className="font-serif text-lg font-extrabold leading-none">
                Sistema de Control de Stock y Ventas
              </p>
              <p className="mt-1 text-xs text-sky-200">
                {ROLES[rol].nombre} · podés cambiar de puesto para recorrer recepción,
                producción, finanzas y gerencia.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <span className="text-xs font-bold text-sky-200 uppercase">Puesto</span>
            <select
              className="h-10 rounded-xl border border-sky-300/30 bg-[#134E8E] px-3 text-sm font-semibold text-white"
              value={rol}
              onChange={(e) => setRol(e.target.value as Rol)}
            >
              {(Object.keys(ROLES) as Rol[]).map((k) => (
                <option key={k} value={k}>
                  {ROLES[k].actor}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <nav className="no-print sticky top-[72px] z-20 flex gap-1 overflow-x-auto border-b border-amber-950/15 bg-[#F5F1E8] px-4">
        <div className="mx-auto flex w-full max-w-6xl gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => ir(t.id)}
              className={`shrink-0 cursor-pointer border-b-2 px-4 py-3 text-sm font-bold transition ${
                moduloActual === t.id
                  ? "border-[#134E8E] text-[#134E8E]"
                  : "border-transparent text-sky-950/70 hover:text-[#0F294A]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {moduloActual === "recepcion" && <Cu1 />}
        {moduloActual === "deposito" && <Cu2 />}
        {moduloActual === "produccion" && <Cu3 />}
        {moduloActual === "merma" && <Cu4 />}
        {moduloActual === "ventas" && <Cu5 />}
        {moduloActual === "reporte" && <Cu6 />}
      </main>

      <footer className="no-print mx-auto max-w-6xl px-4 pb-8 text-xs text-sky-950/70">
        Fraccionadora Delmic · Concepción, Tucumán. Delmic, por Delfín y Micaela.
        Lo que cargues queda en este navegador hasta que restaures el ejemplo.
      </footer>
    </div>
  );
}

export default function App() {
  const [origenPrototipo, setOrigenPrototipo] = useState<OrigenRetorno | null>(null);
  const [seccionForzada, setSeccionForzada] =
    useState<SeccionActivaInicio>("inicio");
  const [temaForzadoId, setTemaForzadoId] = useState<string | null>(null);
  const [claveReinicio, setClaveReinicio] = useState(0);

  const handleSeleccionarSeccion = (
    seccion: SeccionActivaInicio,
    modulo?: ModuloSistemaGestion,
    origen?: OrigenRetorno | null
  ) => {
    if (seccion === "sistema-gestion") {
      setOrigenPrototipo(origen ?? null);
      setSeccionForzada("sistema-gestion");
      setTemaForzadoId(null);
      if (modulo && modulo !== "general") {
        useDelmic.getState().setVista(modulo);
        window.history.replaceState(null, "", `#${modulo}`);
      }
      return;
    }

    setOrigenPrototipo(null);
    setSeccionForzada(seccion);
    setTemaForzadoId(null);
    useDelmic.getState().setVista("inicio");
    if (seccion === "inicio") {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
  };

  const handleVolverACasoDeUso = () => {
    const origen = origenPrototipo;
    setOrigenPrototipo(null);
    useDelmic.getState().setVista("inicio");
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
    if (origen) {
      setSeccionForzada(origen.seccionOrigen);
      setTemaForzadoId(origen.temaOrigenId);
      setClaveReinicio((prev) => prev + 1);
    } else {
      setSeccionForzada("inicio");
      setTemaForzadoId(null);
      setClaveReinicio((prev) => prev + 1);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Inicio
      key={claveReinicio}
      seccionInicial={seccionForzada}
      temaInicialId={temaForzadoId}
      onSeleccionarSeccion={handleSeleccionarSeccion}
      renderContenidoDetalle={(seccion, modulo) => {
        if (seccion === "sistema-gestion") {
          return (
            <SistemaGestionEmbebido
              moduloInicial={modulo}
              origenPrototipo={origenPrototipo}
              onVolverACasoDeUso={handleVolverACasoDeUso}
            />
          );
        }
        return null;
      }}
    />
  );
}