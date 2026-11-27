import { useState } from "react";
import { fmtKg, fmtN, ROLES, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, DataTable, Field, inputClass, Td, Th, Window } from "./chrome";

export function Cu2() {
  const lotes = useDelmic((s) => s.lotesMP);
  const depositos = useDelmic((s) => s.depositos);
  const comprobantes = useDelmic((s) => s.comprobantes);
  const rol = useDelmic((s) => s.rol);
  const asignar = useDelmic((s) => s.asignar);
  const pendientes = lotes.filter((l) => l.estadoLote === "Pendiente de Ubicación");
  const [nroLote, setNroLote] = useState(pendientes[0]?.nroLote ?? "");
  const [idDeposito, setIdDeposito] = useState(depositos[0]?.idDeposito ?? "");
  const deposito = depositos.find((d) => d.idDeposito === idDeposito) ?? depositos[0];
  const [sector, setSector] = useState(deposito?.sectores[0] ?? "");
  const [turno, setTurno] = useState("Mañana");
  const [error, setError] = useState("");
  const [sugerencia, setSugerencia] = useState("");
  const [ok, setOk] = useState("");

  const elegirDep = (id: string) => {
    setIdDeposito(id);
    const d = depositos.find((x) => x.idDeposito === id);
    setSector(d?.sectores[0] ?? "");
    setError("");
    setSugerencia("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = asignar({
      nroLote,
      idDeposito,
      sector,
      turno,
      operario: ROLES[rol].nombre,
    });
    if (!res.ok) {
      setOk("");
      setError(res.error);
      setSugerencia(res.sugerencia ?? "");
      return;
    }
    setError("");
    setSugerencia("");
    setOk(`${res.mensaje} Comprobante ${res.comprobante.nroComprobante}.`);
    const next = useDelmic.getState().lotesMP.find((l) => l.estadoLote === "Pendiente de Ubicación");
    setNroLote(next?.nroLote ?? "");
  };

  const ultimo = comprobantes[0];

  return (
    <div>
      <Window title="Ubicar lote y emitir comprobante">
        <form onSubmit={submit}>
          <h2 className="text-2xl text-cane">Asignar depósito</h2>
          <p className="mb-4 text-sm text-muted">Elegí un lote recién ingresado y un sector con lugar.</p>
          {ok ? <Banner tone="ok">{ok}</Banner> : null}
          {error ? (
            <Banner tone="danger">
              {error} {sugerencia}
            </Banner>
          ) : null}
          {pendientes.length === 0 ? (
            <p className="text-muted">No hay lotes esperando ubicación. Cargá uno en Recepción.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {pendientes.map((l) => (
                <button
                  key={l.nroLote}
                  type="button"
                  onClick={() => setNroLote(l.nroLote)}
                  className={`rounded-md border px-3 py-3 text-left ${nroLote === l.nroLote ? "border-cane bg-cane-soft" : "border-line bg-surface"}`}
                >
                  <strong>{l.nroLote}</strong>
                  <span className="mt-1 block text-sm text-muted">
                    {l.proveedorNombre} · {fmtN(l.stockActualBolsas)} bolsas · {fmtKg(l.pesoTotalKg)} · remito {l.nroRemito}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {depositos.map((d) => {
              const libre = d.capacidadKg - d.ocupadoKg;
              const pct = Math.round((d.ocupadoKg / d.capacidadKg) * 100);
              const activo = d.idDeposito === idDeposito;
              return (
                <button
                  key={d.idDeposito}
                  type="button"
                  onClick={() => elegirDep(d.idDeposito)}
                  className={`rounded-md border p-3 text-left ${activo ? "border-cane bg-cane-soft" : "border-line bg-surface"}`}
                >
                  <span className="font-bold">{d.nombre}</span>
                  <span className="mt-1 block text-sm">
                    Libre {fmtKg(libre)} · {pct}% ocupado
                  </span>
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-line">
                    <span className="block h-full bg-cane" style={{ width: `${Math.min(100, pct)}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Sector">
              <select className={inputClass} value={sector} onChange={(e) => setSector(e.target.value)}>
                {(deposito?.sectores ?? []).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Turno">
              <select className={inputClass} value={turno} onChange={(e) => setTurno(e.target.value)}>
                <option>Mañana</option>
                <option>Tarde</option>
                <option>Noche</option>
              </select>
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Btn kind="primary" type="submit" disabled={!nroLote}>
              Guardar ubicación y emitir comprobante
            </Btn>
          </div>
        </form>
        {ultimo ? (
          <article className="mt-5 rounded-lg border border-dashed border-cane p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg text-cane">{ultimo.nroComprobante}</h3>
              <Btn onClick={() => window.print()}>Imprimir</Btn>
            </div>
            <p className="text-sm">
              {ultimo.fechaAsignacion} {ultimo.horaAsignacion} · {ultimo.turno} · {ultimo.operario}
            </p>
            <p className="text-sm">
              {ultimo.nroLote} ({ultimo.nroLoteOrigen}) · {fmtN(ultimo.cantBolsas50kg)} bolsas · {fmtKg(ultimo.pesoTotalKg)}
            </p>
            <p className="text-sm">
              {ultimo.depositoNombre} — {ultimo.sector}
            </p>
          </article>
        ) : null}
      </Window>
      <DataTable>
        <thead>
          <tr>
            <Th>Comprobante</Th>
            <Th>Fecha</Th>
            <Th>Lote</Th>
            <Th>Destino</Th>
            <Th>Peso</Th>
          </tr>
        </thead>
        <tbody>
          {comprobantes.map((c) => (
            <tr key={c.nroComprobante}>
              <Td>{c.nroComprobante}</Td>
              <Td>
                {c.fechaAsignacion} {c.horaAsignacion}
              </Td>
              <Td>{c.nroLote}</Td>
              <Td>
                {c.depositoNombre} · {c.sector}
              </Td>
              <Td>{fmtKg(c.pesoTotalKg)}</Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
