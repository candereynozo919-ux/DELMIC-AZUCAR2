import { useEffect, useState } from "react";
import { fmtKg, ROLES, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, DataTable, Field, inputClass, Section, Td, Th, Window } from "./chrome";

const MOTIVOS = ["Bolsa rota", "Humedad", "Azúcar de barrido (derrame)", "Diferencia de rendimiento en tolva", "Otro"];

export function Cu4() {
  const lotesMP = useDelmic((s) => s.lotesMP);
  const lotesPT = useDelmic((s) => s.lotesPT);
  const supervisores = useDelmic((s) => s.supervisores);
  const bajas = useDelmic((s) => s.bajas);
  const prefill = useDelmic((s) => s.mermaPrefill);
  const setMermaPrefill = useDelmic((s) => s.setMermaPrefill);
  const registrar = useDelmic((s) => s.registrarBaja);
  const rol = useDelmic((s) => s.rol);
  const [origen, setOrigen] = useState<"mp" | "pt" | "proceso">("mp");
  const [nroLote, setNroLote] = useState("");
  const [motivo, setMotivo] = useState(MOTIVOS[2]);
  const [cantidad, setCantidad] = useState("");
  const [legajo, setLegajo] = useState(supervisores[0]?.legajo ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    if (!prefill) return;
    setOrigen("proceso");
    setNroLote(prefill.nroLote);
    setMotivo("Diferencia de rendimiento en tolva");
    setCantidad(String(prefill.kg));
  }, [prefill]);

  const lotes = origen === "pt" ? lotesPT.map((l) => l.nroLoteFardo) : lotesMP.filter((l) => l.pesoTotalKg > 0).map((l) => l.nroLote);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const kg = origen === "pt" ? Number(cantidad) * 10 : Number(cantidad);
    const res = registrar({
      operario: ROLES[rol].nombre,
      origen,
      nroLote,
      motivo,
      cantidadKg: kg,
      legajo,
      pin,
      soloDocumental: origen === "proceso",
    });
    if (!res.ok) {
      setOk("");
      setError(res.error);
      return;
    }
    setError("");
    setOk(res.mensaje);
    setPin("");
    setCantidad("");
    setMermaPrefill(null);
  };

  return (
    <div>
      <Window title="Baja por avería o merma">
        <form onSubmit={submit}>
          <h2 className="text-2xl text-cane">Sacar del stock lo que no se vende</h2>
          <p className="mb-4 text-sm text-muted">
            Rotura, humedad o barrido necesitan la autorización del supervisor. PIN de demostración: Carlos Gómez 1234, Laura Méndez 4321.
          </p>
          {prefill ? <Banner tone="warn">{prefill.nota}</Banner> : null}
          {ok ? <Banner tone="ok">{ok}</Banner> : null}
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <Field label="Qué se da de baja">
            <select
              className={inputClass}
              value={origen}
              onChange={(e) => {
                setOrigen(e.target.value as "mp" | "pt" | "proceso");
                setNroLote("");
                setCantidad("");
              }}
            >
              <option value="mp">Materia prima (kilos)</option>
              <option value="pt">Fardos terminados</option>
              <option value="proceso">Merma de proceso (solo deja constancia)</option>
            </select>
          </Field>
          <Section tone="danger" title="Datos de la baja">
            <Field label="Lote">
              <select className={inputClass} value={nroLote} onChange={(e) => setNroLote(e.target.value)}>
                <option value="">Elegir</option>
                {lotes.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </Field>
            <Field label="Motivo">
              <select className={inputClass} value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                {MOTIVOS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label={origen === "pt" ? "Fardos" : "Kilos"}>
              <input className={`${inputClass} sm:max-w-40`} type="number" min={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </Field>
          </Section>
          <section className="mt-4 rounded-lg bg-cane p-4 text-on-cane">
            <h3 className="mb-3 text-sm font-bold text-gold-soft">Autorización del supervisor</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-semibold">
                <span className="text-xs text-gold-soft">Supervisor</span>
                <select className={inputClass} value={legajo} onChange={(e) => setLegajo(e.target.value)}>
                  {supervisores.map((s) => (
                    <option key={s.legajo} value={s.legajo}>
                      {s.nombre} · {s.legajo}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">
                <span className="text-xs text-gold-soft">PIN</span>
                <input className={inputClass} type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} />
              </label>
            </div>
          </section>
          <div className="mt-4 flex justify-end">
            <Btn kind="danger" type="submit">
              Registrar baja
            </Btn>
          </div>
        </form>
      </Window>
      <DataTable>
        <thead>
          <tr>
            <Th>Baja</Th>
            <Th>Fecha</Th>
            <Th>Origen</Th>
            <Th>Lote</Th>
            <Th>Motivo</Th>
            <Th>Cantidad</Th>
            <Th>Autorizó</Th>
          </tr>
        </thead>
        <tbody>
          {bajas.map((b) => (
            <tr key={b.idBaja}>
              <Td>{b.idBaja}</Td>
              <Td>
                {b.fecha} {b.hora}
              </Td>
              <Td>{b.origen}</Td>
              <Td>{b.nroLote}</Td>
              <Td>{b.motivo}</Td>
              <Td>{fmtKg(b.cantidadBajaKg)}</Td>
              <Td>{b.supervisorNombre}</Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
