import { useState } from "react";
import { fmtArs, fmtN, loteFifo, ROLES, stockFardos, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, DataTable, Field, inputClass, Section, Td, Th, Window } from "./chrome";

export function Cu5() {
  const clientes = useDelmic((s) => s.clientes);
  const lotes = useDelmic((s) => s.lotesPT);
  const ventas = useDelmic((s) => s.ventas);
  const rol = useDelmic((s) => s.rol);
  const vender = useDelmic((s) => s.vender);
  const sugerido = loteFifo(lotes);
  const [idCliente, setIdCliente] = useState(String(clientes[0]?.idCliente ?? ""));
  const [nroLote, setNroLote] = useState(sugerido?.nroLoteFardo ?? "");
  const [cant, setCant] = useState("");
  const [precio, setPrecio] = useState("18500");
  const [pago, setPago] = useState("Transferencia");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const lote = lotes.find((l) => l.nroLoteFardo === nroLote);
  const total = Number(cant) > 0 && Number(precio) > 0 ? Number(cant) * Number(precio) : 0;
  const fueraDeFifo = sugerido && nroLote && nroLote !== sugerido.nroLoteFardo;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = vender({
      operario: ROLES[rol].nombre,
      idCliente: Number(idCliente),
      nroLoteFardo: nroLote,
      cantidadFardos: Number(cant),
      precioUnitario: Number(precio),
      formaPago: pago,
    });
    if (!res.ok) {
      setOk("");
      setError(res.error);
      return;
    }
    setError("");
    setOk(res.mensaje);
    setCant("");
    const next = loteFifo(useDelmic.getState().lotesPT);
    if (next) setNroLote(next.nroLoteFardo);
  };

  const ultima = ventas[0];

  return (
    <div>
      <Window
        title="Venta y despacho"
        badge={<span className="rounded-full bg-ok-soft px-3 py-1 text-xs font-bold text-ok">{fmtN(stockFardos(lotes))} fardos</span>}
      >
        <form onSubmit={submit}>
          <h2 className="text-2xl text-cane">Registrar salida de fardos</h2>
          <p className="mb-4 text-sm text-muted">Se descuenta el producto terminado y queda el remito de salida.</p>
          {sugerido ? (
            <Banner tone="ok">
              FIFO: el lote más antiguo con stock es {sugerido.nroLoteFardo} ({sugerido.fechaEnvasado}, {sugerido.stockFardos} fardos).
            </Banner>
          ) : null}
          {fueraDeFifo ? <Banner tone="warn">Estás saliendo de un lote más nuevo que {sugerido?.nroLoteFardo}.</Banner> : null}
          {ok ? <Banner tone="ok">{ok}</Banner> : null}
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <Section tone="info" title="Cliente y lote">
            <Field label="Cliente">
              <select className={inputClass} value={idCliente} onChange={(e) => setIdCliente(e.target.value)}>
                {clientes.map((c) => (
                  <option key={c.idCliente} value={c.idCliente}>
                    {c.razonSocial} · {c.tipoCliente}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Lote de fardos">
              <select className={inputClass} value={nroLote} onChange={(e) => setNroLote(e.target.value)}>
                {lotes
                  .filter((l) => l.stockFardos > 0)
                  .map((l) => (
                    <option key={l.nroLoteFardo} value={l.nroLoteFardo}>
                      {l.nroLoteFardo} · {l.fechaEnvasado} · {l.stockFardos} fardos
                    </option>
                  ))}
              </select>
            </Field>
          </Section>
          <Section tone="ok" title="Cantidad y cobro">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Fardos">
                <input className={inputClass} type="number" min={1} max={lote?.stockFardos} value={cant} onChange={(e) => setCant(e.target.value)} />
              </Field>
              <Field label="Precio por fardo">
                <input className={inputClass} type="number" min={1} value={precio} onChange={(e) => setPrecio(e.target.value)} />
              </Field>
              <Field label="Forma de pago">
                <select className={inputClass} value={pago} onChange={(e) => setPago(e.target.value)}>
                  <option>Transferencia</option>
                  <option>Efectivo</option>
                  <option>Cuenta corriente</option>
                </select>
              </Field>
            </div>
            {total > 0 ? <p className="font-bold">Total {fmtArs(total)}</p> : null}
          </Section>
          <div className="mt-4 flex justify-end">
            <Btn kind="primary" type="submit">
              Confirmar venta y despacho
            </Btn>
          </div>
        </form>
        {ultima ? (
          <article className="mt-5 rounded-lg border border-dashed border-cane p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg text-cane">
                {ultima.nroVenta} · {ultima.nroRemitoSalida}
              </h3>
              <Btn onClick={() => window.print()}>Imprimir remito</Btn>
            </div>
            <p>
              {ultima.fecha} {ultima.hora} · {ultima.cliente} ({ultima.tipoCliente})
            </p>
            <p>
              {ultima.cantidadFardos} fardos de {ultima.nroLoteFardo} · {fmtArs(ultima.montoTotal)} · {ultima.formaPago}
            </p>
            <p>Estado: {ultima.estadoVenta}</p>
          </article>
        ) : null}
      </Window>
      <DataTable>
        <thead>
          <tr>
            <Th>Venta</Th>
            <Th>Remito</Th>
            <Th>Fecha</Th>
            <Th>Cliente</Th>
            <Th>Lote</Th>
            <Th>Fardos</Th>
            <Th>Total</Th>
          </tr>
        </thead>
        <tbody>
          {ventas.map((v) => (
            <tr key={v.nroVenta}>
              <Td>{v.nroVenta}</Td>
              <Td>{v.nroRemitoSalida}</Td>
              <Td>
                {v.fecha} {v.hora}
              </Td>
              <Td>{v.cliente}</Td>
              <Td>{v.nroLoteFardo}</Td>
              <Td>{v.cantidadFardos}</Td>
              <Td>{fmtArs(v.montoTotal)}</Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
