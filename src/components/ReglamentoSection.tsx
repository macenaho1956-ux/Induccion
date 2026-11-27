import { useMemo, useState } from 'react';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { CASE_SCENARIOS, REGLAMENTO_ARTICLES } from '../data/senaContent';
import { ReglamentoCategory } from '../types/sena';
import { ResilientImage } from './ResilientImage';

const CATEGORIES: ('Todos' | ReglamentoCategory)[] = [
  'Todos',
  'Derechos',
  'Deberes',
  'Prohibiciones',
  'Faltas y Sanciones',
  'Proceso Disciplinario',
];

export function ReglamentoSection() {
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | ReglamentoCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [selectedOptionByCase, setSelectedOptionByCase] = useState<Record<string, string>>({});

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REGLAMENTO_ARTICLES.filter((article) => {
      const matchesCat = selectedCategory === 'Todos' || article.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.centerExample.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const activeCase = CASE_SCENARIOS[activeCaseIndex];
  const chosenOptionId = selectedOptionByCase[activeCase.id];
  const chosenOption = activeCase.options.find((opt) => opt.id === chosenOptionId);

  return (
    <section aria-labelledby="reglamento-heading" className="space-y-12">
      <div className="border-b border-[#DDE5DF] dark:border-[#223329] pb-8">
        <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] tracking-wide mb-2">
          Módulo 02 · Normativa y Convivencia en Ambiente
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="reglamento-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] text-balance"
            >
              Reglamento del Aprendiz en situaciones reales
            </h2>
            <p className="mt-3 text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
              Consulta derechos, deberes, prohibiciones y debido proceso con ejemplos concretos de
              taller y plataforma, y pon a prueba tu criterio en el simulador de casos.
            </p>
          </div>
          <div className="text-sm text-[#4B5E53] dark:text-[#8FA598] shrink-0">
            <span>{REGLAMENTO_ARTICLES.length} núcleos normativos</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{CASE_SCENARIOS.length} casos prácticos</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filtrar artículos del Reglamento"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF3EF] dark:bg-[#16241C] rounded-lg"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                    : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#4B5E53] dark:text-[#8FA598] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar deber, plagio, deserción..."
            aria-label="Buscar en el Reglamento del Aprendiz"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:ring-2 focus:ring-[#217300]/30 dark:focus:ring-[#5CD629]/30 focus:border-[#217300] dark:focus:border-[#5CD629]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-10 text-center">
          <p className="text-base font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
            No se encontraron artículos para “{searchQuery}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Todos');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 text-sm font-medium bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] transition-colors cursor-pointer"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 flex flex-col justify-between transition-colors duration-300"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598] mb-2">
                  <span className="font-medium text-[#217300] dark:text-[#5CD629]">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{article.code}</span>
                </div>
                <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  {article.title}
                </h3>
                <p className="mt-2.5 text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                  {article.summary}
                </p>

                <div className="mt-4 pt-4 border-t border-[#EDF2EE] dark:border-[#1E2E24]">
                  <p className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-1">
                    Aplicación en ambiente de formación
                  </p>
                  <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                    {article.centerExample}
                  </p>
                </div>
              </div>

              <ul className="mt-4 pt-4 border-t border-[#EDF2EE] dark:border-[#1E2E24] space-y-1.5">
                {article.keyPoints.map((pt) => (
                  <li
                    key={pt}
                    className="text-xs text-[#4B5E53] dark:text-[#8FA598] leading-relaxed flex gap-2"
                  >
                    <span
                      className="text-[#217300] dark:text-[#5CD629] font-semibold"
                      aria-hidden="true"
                    >
                      —
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {/* Case Simulator Workbench */}
      <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl overflow-hidden transition-colors duration-300">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 bg-[#F3F6F4] dark:bg-[#16241C] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDE5DF] dark:border-[#223329]">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <ResilientImage
                src="/src/assets/images/reglamento_ambiente_taller_1795551740383.jpg"
                alt="Aprendices en laboratorio técnico con cascos, gafas de seguridad y estaciones de diagnóstico"
                className="w-full h-full object-cover"
                fallbackTitle="Simulador de Ambiente Formativo"
              />
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629]">
                Simulador de Casos Prácticos
              </p>
              <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                ¿Qué harías frente a este caso en tu Centro?
              </h3>
              <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                Selecciona cada situación para entrenar la toma de decisiones conforme al Reglamento
                del Aprendiz antes de iniciar tu etapa lectiva.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {CASE_SCENARIOS.map((sc, idx) => {
                  const isCurrent = idx === activeCaseIndex;
                  const answered = Boolean(selectedOptionByCase[sc.id]);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setActiveCaseIndex(idx)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        isCurrent
                          ? 'bg-[#0F1F17] dark:bg-[#247D00] text-white border-[#0F1F17] dark:border-[#247D00]'
                          : answered
                            ? 'bg-[#EDF5EE] dark:bg-[#152B1B] text-[#155210] dark:text-[#86EFAC] border-[#B8D7BC] dark:border-[#2D5E38]'
                            : 'bg-white dark:bg-[#111C16] text-[#42554B] dark:text-[#C3D3C9] border-[#D4DFD7] dark:border-[#2A3F32] hover:border-[#0F1F17] dark:hover:border-[#5CD629]'
                      }`}
                    >
                      Caso {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598] mb-2">
                <span className="font-mono tabular-nums">
                  Caso {activeCaseIndex + 1} de {CASE_SCENARIOS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeCase.normativeRef}</span>
              </div>

              <h4 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                {activeCase.title}
              </h4>
              <p className="mt-3 text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed bg-[#F8FAF8] dark:bg-[#16241C] border border-[#E6ECE7] dark:border-[#223329] rounded-lg p-4">
                {activeCase.context}
              </p>
              <p className="mt-5 text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                {activeCase.dilemma}
              </p>

              <div className="mt-4 space-y-2.5">
                {activeCase.options.map((opt) => {
                  const isSelected = chosenOptionId === opt.id;
                  let stateStyle =
                    'bg-white dark:bg-[#111C16] border-[#D4DFD7] dark:border-[#2A3F32] hover:border-[#217300] dark:hover:border-[#5CD629] text-[#0F1F17] dark:text-[#EEF5F0]';
                  if (isSelected && opt.isCorrect) {
                    stateStyle =
                      'bg-[#EDF7EE] dark:bg-[#102916] border-[#217300] dark:border-[#49B81D] text-[#0F1F17] dark:text-[#EEF5F0]';
                  } else if (isSelected && !opt.isCorrect) {
                    stateStyle =
                      'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#DC2626] dark:border-[#EF4444] text-[#0F1F17] dark:text-[#EEF5F0]';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSelectedOptionByCase((prev) => ({
                          ...prev,
                          [activeCase.id]: opt.id,
                        }))
                      }
                      className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${stateStyle}`}
                    >
                      <span className="font-mono text-xs font-semibold uppercase mt-0.5 text-[#4B5E53] dark:text-[#8FA598]">
                        {opt.id}.
                      </span>
                      <span className="leading-relaxed">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {chosenOption && (
              <div
                role="status"
                className={`mt-6 rounded-lg p-4 border flex items-start gap-3 ${
                  chosenOption.isCorrect
                    ? 'bg-[#EDF7EE] dark:bg-[#102916] border-[#B8D7BC] dark:border-[#235930] text-[#144312] dark:text-[#A7F3B5]'
                    : 'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#FECACA] dark:border-[#69262B] text-[#991B1B] dark:text-[#FCA5A5]'
                }`}
              >
                {chosenOption.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="text-sm leading-relaxed">
                  <p className="font-semibold">
                    {chosenOption.isCorrect ? 'Decisión reglamentaria acertada' : 'Alerta formativa'}
                  </p>
                  <p className="mt-1">{chosenOption.feedback}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
