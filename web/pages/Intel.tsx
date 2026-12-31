import type { PageProps } from "../shared/page";
import type { seedResearch } from "../data/seed/research";

type IntelState = Pick<ReturnType<typeof seedResearch>, "intel"> & {
  interviews: { goal: number; done: number | null };
};
import { createCollection } from "../shared/collection";
import { PageHeading } from "../ui/Layout";
import { Kpi } from "../ui/Indicators";
import { Field, NumberInput } from "../ui/Fields";
import { EditableTable } from "../ui/Table";
import { VAL } from "../shared/options";

function Intel({ S, mut }: PageProps<IntelState>) {
  const c = createCollection(mut, (n) => n.intel),
    gs = [...new Set(S.intel.map((x) => x.g))];
  const st = (s: string) => S.intel.filter((x) => x.st === s).length;
  return (
    <>
      <PageHeading
        t="Inteligência"
        a="de mercado."
        p="Campos vazios para dados reais. Cada registro guarda fonte, data e status de validação."
      />
      <div className="g g4">
        <Kpi l="Registros" v={S.intel.length} />
        <Kpi l="Coletados" v={st("Coletado")} />
        <Kpi l="Validados" v={st("Validado")} />
        <div className="kpi">
          <span>Entrevistas com profissionais</span>
          <b>
            {S.interviews.done ?? 0} / {S.interviews.goal}
          </b>
          <div className="row">
            <Field l="Realizadas">
              <NumberInput v={S.interviews.done} on={(v) => mut((n) => (n.interviews.done = v))} />
            </Field>
          </div>
          <small>Meta exploratória de 100 a 150</small>
        </div>
      </div>
      {gs.map((g) => (
        <div className="card" key={g}>
          <h3>{g}</h3>
          <EditableTable
            rows={S.intel.filter((x) => x.g === g)}
            set={c.set}
            del={c.del}
            add={() =>
              c.add({ g, k: "Novo dado", val: "", src: "", upd: "", resp: "", st: "Não coletado" })
            }
            cols={[
              { k: "k", l: "Dado", w: "220px" },
              { k: "val", l: "Valor", w: "130px", ph: "a preencher" },
              { k: "src", l: "Fonte", w: "130px" },
              { k: "upd", l: "Atualização", t: "d" },
              { k: "resp", l: "Responsável", t: "combo" },
              { k: "st", l: "Validação", t: "sel", o: VAL },
            ]}
          />
        </div>
      ))}
      <div className="alert info">
        Relatórios comerciais de mercado podem usar dados agregados do BarberScore, sem expor
        informações pessoais dos respondentes.
      </div>
    </>
  );
}

export default Intel;
