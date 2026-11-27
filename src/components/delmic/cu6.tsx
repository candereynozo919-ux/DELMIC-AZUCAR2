import { useMemo, useState, type ReactElement } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtArs, fmtKg, fmtN, stockFardos, stockMpBolsas, useDelmic } from "../../lib/delmic/store";
import { Banner, Btn, Field, inputClass, Window } from "./chrome";

export function Cu6() {
  const lotesMP = useDelmic((s) => s.lotesMP);
  const lotesPT = useDelmic((s) => s.lotesPT);
  const depositos = useDelmic((s) => s.depositos);
  const ordenes = useDelmic((s) => s.ordenes);
  const ventas = useDelmic((s) => s.ventas);
  const bajas = useDelmic((s) => s.bajas);
  const umbral = useDelmic((s) => s.umbral);
  const setUmbral = useDelmic((s) => s.setUmbral);
  const reset = useDelmic((s) => s.reset);
  const [mp, setMp] = useState(String(umbral.mpBolsas));
  const [pt, setPt] = useState(String(umbral.ptFardos));
  const [aviso, setAviso] = useState("");

  const mpStock = stockMpBolsas(lotesMP.filter((l) => l.estadoLote === "Almacenado"));
  const ptStock = stockFardos(lotesPT);
  const ventaTotal = ventas.reduce((a, v) => a + v.montoTotal, 0);
  const merma = bajas.reduce((a, b) => a + b.cantidadBajaKg, 0);

  const porDeposito = depositos.map((d) => ({
    nombre: d.nombre.replace("Depósito ", ""),
    ocupado: d.ocupadoKg,
    libre: Math.max(0, d.capacidadKg - d.ocupadoKg),
  }));

  const serie = useMemo(() => {
    const map = new Map<string, { fecha: string; fardos: number; vendidos: number }>();
    for (const o of ordenes) {
      const row = map.get(o.fecha) ?? { fecha: o.fecha.slice(5), fardos: 0, vendidos: 0 };
      row.fardos += o.fardosReales;
      map.set(o.fecha, row);
    }
    for (const v of ventas) {
      const row = map.get(v.fecha) ?? { fecha: v.fecha.slice(5), fardos: 0, vendidos: 0 };
      row.vendidos += v.cantidadFardos;
      map.set(v.fecha, row);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);
  }, [ordenes, ventas]);

  return (
    <div className="flex flex-col gap-4">
      <Window title="Reporte para gerencia">
        <h2 className="text-2xl text-cane">Cómo está la planta</h2>
        <p className="mb-4 text-sm text-muted">Materia prima, fardos, mermas y ventas en un solo lugar.</p>
        {mpStock < umbral.mpBolsas || ptStock < umbral.ptFardos ? (
          <Banner tone="warn">Hay stock por debajo del mínimo configurado.</Banner>
        ) : (
          <Banner tone="ok">Materia prima y fardos están por encima del mínimo.</Banner>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Mini label="Bolsas ubicadas" value={fmtN(mpStock)} />
          <Mini label="Fardos" value={fmtN(ptStock)} />
          <Mini label="Mermas" value={fmtKg(merma)} />
          <Mini label="Ventas" value={fmtArs(ventaTotal)} />
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Chart title="Depósitos (kg)">
            <BarChart data={porDeposito}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="nombre" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <YAxis tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="ocupado" name="Ocupado" fill="var(--color-cane)" radius={4} />
              <Bar dataKey="libre" name="Libre" fill="var(--color-gold)" radius={4} />
            </BarChart>
          </Chart>
          <Chart title="Producción y ventas (fardos)">
            <BarChart data={serie}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="fecha" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <YAxis tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="fardos" name="Producidos" fill="var(--color-cane)" radius={4} />
              <Bar dataKey="vendidos" name="Vendidos" fill="var(--color-gold)" radius={4} />
            </BarChart>
          </Chart>
        </div>
        <form
          className="mt-5 grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const a = Number(mp);
            const b = Number(pt);
            if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) {
              setAviso("Los mínimos tienen que ser números positivos.");
              return;
            }
            setUmbral({ mpBolsas: a, ptFardos: b });
            setAviso("Mínimos actualizados. El inicio avisa si el stock baja de ahí.");
          }}
        >
          <Field label="Mínimo de bolsas de 50 kg">
            <input className={inputClass} type="number" min={0} value={mp} onChange={(e) => setMp(e.target.value)} />
          </Field>
          <Field label="Mínimo de fardos">
            <input className={inputClass} type="number" min={0} value={pt} onChange={(e) => setPt(e.target.value)} />
          </Field>
          <div className="flex items-end">
            <Btn kind="primary" type="submit">
              Guardar mínimos
            </Btn>
          </div>
        </form>
        {aviso ? <p className="mt-2 text-sm font-semibold text-ok">{aviso}</p> : null}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">Si querés volver a los datos de ejemplo de la defensa, se borran las altas de esta sesión.</p>
          <Btn kind="ghost" onClick={() => reset()}>
            Restaurar ejemplo
          </Btn>
        </div>
      </Window>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg bg-cane-soft p-3">
      <p className="text-xs font-bold text-muted">{label}</p>
      <p className="font-display text-xl text-cane">{value}</p>
    </article>
  );
}

function Chart({ title, children }: { title: string; children: ReactElement }) {
  return (
    <section>
      <h3 className="mb-2 text-lg text-cane">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
