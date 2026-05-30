import React, { useState, useEffect } from 'react';
import { ModelSettings } from '../App';
import { useR } from '../contexts/RContext';
import { Loader2, Scissors, TrendingDown, Image as ImageIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface TreeVisualizationProps {
  settings: ModelSettings;
}

export function TreeVisualization({ settings }: TreeVisualizationProps) {
  const { runCode, capturePlot } = useR();
  const [loading, setLoading] = useState(false);
  const [rpartPlot, setRpartPlot] = useState<string | null>(null);
  const [ctreePlot, setCtreePlot] = useState<string | null>(null);
  const [prunedPlot, setPrunedPlot] = useState<string | null>(null);
  const [cpTable, setCpTable] = useState<string>('');
  const [pruneCp, setPruneCp] = useState<number>(0.02);

  const trainModels = async () => {
    setLoading(true);
    try {
      // 1. Train RPART
      const rpartCode = `
        arbol <- rpart(${settings.target} ~ ., data = cerealtrain, 
                       control = rpart.control(cp = ${settings.cp}, minsplit = ${settings.minsplit}, maxdepth = ${settings.maxdepth}))
        rpart.rules(arbol, style = "tall") # Just to check
      `;
      await runCode(rpartCode);

      // 2. Capture RPART plot
      const plotRpartCode = `
        rpart.plot(arbol, type = 4, extra = 104, under = TRUE, fallen.leaves = TRUE, cex = 0.7, box.palette = "RdYlGn", shadow.col = "gray", nn = TRUE)
      `;
      const rpartImg = await capturePlot(plotRpartCode);
      setRpartPlot(rpartImg);

      // 3. Get CP Table
      const cpResult = await runCode('paste(capture.output(printcp(arbol)), collapse = "\\n")');
      const cpVal = await cpResult.toJs();
      setCpTable(typeof cpVal === 'string' ? cpVal : (cpVal as any).values?.[0] || String(cpVal));

      // 4. Train CTREE (Global Scope)
      await runCode(`
        arbre <- ctree(${settings.target} ~ ., data = cerealtrain,
                       controls = ctree_control(mincriterion = ${settings.mincriterion}, minsplit = ${settings.minsplit}, maxdepth = ${settings.maxdepth}))
      `);

      // 5. Capture CTREE Plot
      const ctreeImg = await capturePlot(`plot(arbre)`);
      setCtreePlot(ctreeImg);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const pruneTree = async () => {
    setLoading(true);
    try {
      await runCode(`arbolPodado <- prune(arbol, cp = ${pruneCp})`);
      const prunePlotCode = `
        rpart.plot(arbolPodado, type = 4, extra = 104, under = TRUE, fallen.leaves = TRUE, cex = 0.7, box.palette = "RdYlGn", shadow.col = "gray", nn = TRUE)
      `;
      const prunedImg = await capturePlot(prunePlotCode);
      setPrunedPlot(prunedImg);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    trainModels();
  }, [settings]);

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-24">
      {/* RPART SECTION */}
      <section className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="font-serif italic text-2xl">Árbol de Clasificación (rpart)</h2>
            <p className="font-mono text-[10px] uppercase opacity-60">Visualización Dinámica del Modelo Generado</p>
          </div>
          {loading && <Loader2 className="w-5 h-5 animate-spin opacity-40" />}
        </div>
        
        <div className="bg-white border border-[#141414]/20 p-8 min-h-[400px] flex items-center justify-center">
          {rpartPlot ? (
            <img src={rpartPlot} alt="RPART Plot" className="max-w-full h-auto" />
          ) : (
            <p className="font-mono text-xs opacity-40">Generando árbol...</p>
          )}
        </div>
      </section>

      {/* COMPLEXITY SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <section className="space-y-6">
          <div className="flex items-center space-x-3">
            <TrendingDown className="w-5 h-5 text-orange-600" />
            <h2 className="font-serif italic text-xl">Tabla de Complejidad (CP)</h2>
          </div>
          <div className="bg-[#141414] text-[#E4E3E0] p-6 font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre">
            {cpTable || 'Calculando tabla CP...'}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center space-x-3">
            <Scissors className="w-5 h-5 text-orange-600" />
            <h2 className="font-serif italic text-xl">Poda del Árbol (Pruning)</h2>
          </div>
          <div className="p-6 border border-[#141414]/10 bg-white space-y-4">
            <label className="font-mono text-[10px] uppercase opacity-40 block">Valor CP para Podar</label>
            <div className="flex space-x-4">
              <input 
                type="number" step="0.001"
                value={pruneCp}
                onChange={(e) => setPruneCp(parseFloat(e.target.value))}
                className="flex-1 bg-transparent border border-[#141414] px-4 py-2 font-mono text-xs"
              />
              <button 
                onClick={pruneTree}
                className="px-6 py-2 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-[#141414]/90"
              >
                Ejecutar Poda
              </button>
            </div>
            {prunedPlot && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="mt-6 border-t border-[#141414]/10 pt-6"
              >
                <div className="bg-gray-50 p-4 mb-2 flex items-center space-x-2">
                  <ImageIcon className="w-3 h-3" />
                  <span className="font-mono text-[9px] uppercase opacity-60 underline">Vista Previa: Árbol Podado</span>
                </div>
                <img src={prunedPlot} alt="Pruned Tree" className="max-w-full h-auto border border-[#141414]/10" />
              </motion.div>
            )}
          </div>
        </section>
      </div>

      {/* CTREE SECTION */}
      <section className="space-y-6">
        <div>
          <h2 className="font-serif italic text-2xl">Árbol de Inferencia Condicional (ctree)</h2>
          <p className="font-mono text-[10px] uppercase opacity-60">Visualización Basada en Significancia Estadística</p>
        </div>
        
        <div className="bg-white border border-[#141414]/20 p-8 min-h-[400px] flex items-center justify-center">
          {ctreePlot ? (
            <img src={ctreePlot} alt="CTREE Plot" className="max-w-full h-auto" />
          ) : (
            <p className="font-mono text-xs opacity-40">Generando ctree...</p>
          )}
        </div>
      </section>
    </div>
  );
}
