import { useEffect, useState } from "react";
import { ahora, fmtKg, fmtN, ROLES, stockMpBolsas, stockMpKg, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, DataTable, Field, inputClass, Pill, Section, Td, Th, Window } from "./chrome";

const DRAFT = "sga-delmic-cu1";

type Form = {
  fechaRecepcion: string;
  idProveedor: string;
  nroRemito: string;
  nroLoteOrigen: string;
  cantBolsas50kg: string;
};

function vacio(): Form {
  return {
    fechaRecepcion: ahora().fecha,
    idProveedor: "1",
    nroRemito: "",
    nroLoteOrigen: "",
    cantBolsas50kg: "",
  };
}

export function Cu1() {
  const proveedores = useDelmic((s) => s.proveedores);
  const lotes = useDelmic((s) => s.lotesMP);
  const remitos = useDelmic((s) => s.remitos);
  const rol = useDelmic((s) => s.rol);
  const recepcionar = useDelmic((s) => s.recepcionar);
  const [form, setForm] = useState<Form>(vacio);
  const [chequeo, setChequeo] = useState<"ok" | "dup" | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem(DRAFT);
    if (!raw) return;
    try {
      setForm({ ...vacio(), ...JSON.parse(raw) });
    } catch {
      /* borrador viejo */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(DRAFT, JSON.stringify(form));
  }, [form]);

  const set = (name: keyof Form, value: string) => {
    setForm((f) => ({ ...f, [name]: value }));
    setError("");
    if (name === "nroRemito" || name === "idProveedor") setChequeo(null);
  };

  const validar = () => {
    if (!form.nroRemito.trim()) {
      setError("Ingresá el número de remito para validarlo.");
      return;
    }
    const tomado = remitos.some(
      (r) =>
        r.nroRemito.trim().toLowerCase() === form.nroRemito.trim().toLowerCase() &&
        r.idProveedor === Number(form.idProveedor),
    );
    setChequeo(tomado ? "dup" : "ok");
    setError(tomado ? "Ese remito ya fue cargado para el ingenio elegido." : "");
  };

  const limpiar = () => {
    const next = vacio();
    setForm(next);
    setChequeo(null);
    setError("");
    localStorage.removeItem(DRAFT);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recepcionar({
      operario: ROLES[rol].nombre,
      fechaRecepcion: form.fechaRecepcion,
      idProveedor: Number(form.idProveedor),
      nroRemito: form.nroRemito,
      nroLoteOrigen: form.nroLoteOrigen,
      cantBolsas50kg: Number(form.cantBolsas50kg),
    });
    if (!res.ok) {
      setOk("");
      setError(res.error);
      if (res.error.includes("ya está registrado")) setChequeo("dup");
      return;
    }
    setOk(`${res.mensaje} Son ${fmtKg(res.lote.pesoTotalKg)}.`);
    limpiar();
  };

  const kg = Number(form.cantBolsas50kg) > 0 ? Number(form.cantBolsas50kg) * 50 : 0;

  return (
    <div>
      <Window
        title="Recepción de materia prima"
        badge={
          <span className="rounded-full bg-info px-3 py-1 text-xs font-bold text-info-ink">
            Stock: {fmtN(stockMpBolsas(lotes))} bolsas ({fmtKg(stockMpKg(lotes))})
          </span>
        }
      >
        <form onSubmit={submit}>
          <h2 className="text-2xl text-cane">Registrar llegada del ingenio</h2>
          <p className="mb-4 text-sm text-muted">El operario anota el remito. El lote queda esperando depósito.</p>
          {ok ? <Banner tone="ok">{ok}</Banner> : null}
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Operario">
              <input className={inputClass} value={ROLES[rol].nombre} readOnly />
            </Field>
            <Field label="Fecha de recepción">
              <input className={inputClass} type="date" value={form.fechaRecepcion} onChange={(e) => set("fechaRecepcion", e.target.value)} />
            </Field>
          </div>
          <Section tone="info" title="Datos del remito">
            <Field label="Ingenio">
              <select className={inputClass} value={form.idProveedor} onChange={(e) => set("idProveedor", e.target.value)}>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.razonSocial} — {p.localidad}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Número de remito">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className={inputClass}
                  placeholder="0001-00000040"
                  value={form.nroRemito}
                  onChange={(e) => set("nroRemito", e.target.value)}
                />
                <Btn onClick={validar}>Validar remito</Btn>
              </div>
              {chequeo === "ok" ? <span className="text-sm font-semibold text-ok">Remito libre para este ingenio.</span> : null}
            </Field>
          </Section>
          <Section tone="ok" title="Detalle del lote">
            <Field label="Lote de origen (el que trae el ingenio)">
              <input className={inputClass} placeholder="LOT-ORIG-1204" value={form.nroLoteOrigen} onChange={(e) => set("nroLoteOrigen", e.target.value)} />
            </Field>
            <Field label="Bolsas de 50 kg">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  className={`${inputClass} sm:max-w-40`}
                  type="number"
                  min={1}
                  placeholder="100"
                  value={form.cantBolsas50kg}
                  onChange={(e) => set("cantBolsas50kg", e.target.value)}
                />
                {kg > 0 ? <span className="text-sm">= {fmtKg(kg)}</span> : null}
              </div>
            </Field>
          </Section>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Btn kind="ghost" onClick={limpiar}>
              Cancelar
            </Btn>
            <Btn kind="primary" type="submit">
              Confirmar y registrar
            </Btn>
          </div>
        </form>
      </Window>
      <DataTable>
        <thead>
          <tr>
            <Th>Lote interno</Th>
            <Th>Origen</Th>
            <Th>Remito</Th>
            <Th>Ingenio</Th>
            <Th>Bolsas</Th>
            <Th>Peso</Th>
            <Th>Estado</Th>
          </tr>
        </thead>
        <tbody>
          {lotes.map((l) => (
            <tr key={l.nroLote}>
              <Td>{l.nroLote}</Td>
              <Td>{l.nroLoteOrigen}</Td>
              <Td>{l.nroRemito}</Td>
              <Td>{l.proveedorNombre}</Td>
              <Td>{fmtN(l.stockActualBolsas)}</Td>
              <Td>{fmtKg(l.pesoTotalKg)}</Td>
              <Td>
                <Pill ok={l.estadoLote === "Almacenado"}>{l.estadoLote}</Pill>
              </Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
