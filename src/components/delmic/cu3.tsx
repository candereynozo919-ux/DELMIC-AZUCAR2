import { useMemo, useState } from "react";
import { ahora, fmtN, ROLES, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, DataTable, Field, inputClass, Section, Td, Th, Window } from "./chrome";

export function Cu3() {
  const lotes = useDelmic((s) => s.lotesMP);
  const ordenes = useDelmic((s) => s.ordenes);
  const terminados = useDelmic((s) => s.lotesPT);
  const rol = useDelmic((s) => s.rol);
  const producir = useDelmic((s) => s.producir);
  const setVista = useDelmic((s) => s.setVista);
  const setMermaPrefill = useDelmic((s) => s.setMermaPrefill);
  const disponibles = lotes.filter((l) => l.estadoLote === "Almacenado" && l.pesoTotalKg >= 50);
  const [fecha] = useState(ahora().fecha);
  const [turno, setTurno] = useState("Mañana");
  const [maquina, setMaquina] = useState("MAQ-01");
  const [nroLote, setNroLote] = useState(disponibles[0]?.nroLote ?? "");
  const [bolsas, setBolsas] = useState("");
  const [fardos, setFardos] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const lote = disponibles.find((l) => l.nroLote === nroLote);
  const enteras = lote ? Math.floor(lote.pesoTotalKg / 50) : 0;
  const teorico = Number(bolsas) > 0 ? Number(bolsas) * 5 : 0;
  const diff = teorico > 0 && Number(fardos) > 0 ? teorico - Number(fardos) : 0;

  const planilla = useMemo(() => ordenes[0], [ordenes]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = producir({
      operario: ROLES[rol].nombre,
      fecha,
      turno,
      codigoMaquina: maquina,
      nroLote,
      cantBolsasVolcadas: Number(bolsas),
      cantFardosReales: Number(fardos),
    });
    if (!res.ok) {
      setOk("");
      setError(res.error);
      return;
    }
    setError("");
    setOk(res.mensaje);
    if (res.orden.rendimientoTeorico > res.orden.fardosReales) {
      setMermaPrefill({
        nroLote: res.orden.nroLoteMP,
        kg: (res.orden.rendimientoTeorico - res.orden.fardosReales) * 10,
        origen: "proceso",
        nota: `Diferencia de la orden ${res.orden.nroOrden}. El azúcar ya salió de la bolsa; esta baja solo la documenta.`,
      });
    }
    setBolsas("");
    setFardos("");
  };

  return (
    <div>
      <Window
        title="Fraccionamiento"
        badge={<span className="rounded-full bg-ok-soft px-3 py-1 text-xs font-bold text-ok">{disponibles.length} lotes listos</span>}
      >
        <form onSubmit={submit}>
          <h2 className="text-2xl text-cane">Alta de producción del turno</h2>
          <p className="mb-4 text-sm text-muted">Cada bolsa de 50 kg rinde, en teoría, 5 fardos de 10 kg.</p>
          {ok ? <Banner tone="ok">{ok}</Banner> : null}
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Operario">
              <input className={inputClass} readOnly value={ROLES[rol].nombre} />
            </Field>
            <Field label="Fecha y turno">
              <select className={inputClass} value={turno} onChange={(e) => setTurno(e.target.value)}>
                <option value="Mañana">{fecha} · Mañana</option>
                <option value="Tarde">{fecha} · Tarde</option>
                <option value="Noche">{fecha} · Noche</option>
              </select>
            </Field>
            <Field label="Máquina">
              <select className={inputClass} value={maquina} onChange={(e) => setMaquina(e.target.value)}>
                <option value="MAQ-01">Fraccionadora 01</option>
                <option value="MAQ-02">Fraccionadora 02</option>
              </select>
            </Field>
          </div>
          <Section tone="info" title="Bolsa que entra a la tolva">
            <Field label="Lote almacenado">
              <select className={inputClass} value={nroLote} onChange={(e) => setNroLote(e.target.value)}>
                <option value="">Elegir lote</option>
                {disponibles.map((l) => (
                  <option key={l.nroLote} value={l.nroLote}>
                    {l.nroLote} · {Math.floor(l.pesoTotalKg / 50)} bolsas · {l.ubicacion?.depositoNombre}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Bolsas volcadas">
              <div className="flex flex-wrap items-center gap-3">
                <input className={`${inputClass} sm:max-w-40`} type="number" min={1} value={bolsas} onChange={(e) => setBolsas(e.target.value)} />
                {lote ? <span className="text-sm">Máximo {enteras} bolsas enteras</span> : null}
              </div>
            </Field>
          </Section>
          <Section tone="ok" title="Fardos que salen">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p>
                Rendimiento teórico: <strong>{teorico || "—"} fardos</strong>
              </p>
              <Field label="Fardos armados">
                <input className={`${inputClass} sm:max-w-40`} type="number" min={1} value={fardos} onChange={(e) => setFardos(e.target.value)} />
              </Field>
            </div>
            {diff > 0 ? (
              <Banner tone="warn">
                Faltan {diff} fardos ({diff * 10} kg) respecto del teórico. Podés dejarlo asentado como merma de proceso, con PIN del supervisor, sin descontar la bolsa otra vez.
              </Banner>
            ) : null}
          </Section>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Btn
              kind="ghost"
              onClick={() => {
                if (nroLote && diff > 0) {
                  setMermaPrefill({
                    nroLote,
                    kg: diff * 10,
                    origen: "proceso",
                    nota: "Diferencia declarada antes de cerrar la orden. Si todavía no guardaste la producción, guardala primero.",
                  });
                }
                setVista("merma");
              }}
            >
              Ir a merma
            </Btn>
            <Btn kind="primary" type="submit">
              Guardar y generar lote
            </Btn>
          </div>
        </form>
        {planilla ? (
          <article className="mt-5 rounded-lg border border-dashed border-cane p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg text-cane">Planilla {planilla.nroOrden}</h3>
              <Btn onClick={() => window.print()}>Imprimir</Btn>
            </div>
            <p>
              {planilla.fecha} · {planilla.turno} · {planilla.codigoMaquina}
            </p>
            <p>
              Consumió {planilla.bolsas50kgConsumidas} bolsas de {planilla.nroLoteMP}. Teórico {planilla.rendimientoTeorico}, real {planilla.fardosReales}.
            </p>
            <p>Lote de fardos: {planilla.nroLoteFardo}</p>
          </article>
        ) : null}
      </Window>
      <DataTable>
        <thead>
          <tr>
            <Th>Lote fardo</Th>
            <Th>Fecha</Th>
            <Th>Turno</Th>
            <Th>Origen MP</Th>
            <Th>Fardos</Th>
          </tr>
        </thead>
        <tbody>
          {terminados.map((l) => (
            <tr key={l.nroLoteFardo}>
              <Td>{l.nroLoteFardo}</Td>
              <Td>{l.fechaEnvasado}</Td>
              <Td>{l.turno}</Td>
              <Td>{l.loteMateriaPrimaOrigen}</Td>
              <Td>{fmtN(l.stockFardos)}</Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
