import React, { useState, useEffect } from 'react';
import { ModelSettings } from '../App';
import { useR } from '../contexts/RContext';
import { Loader2, Table2, FileText, Activity } from 'lucide-react';

interface EvaluationProps {
  settings: ModelSettings;
}

export function Evaluation({ settings }: EvaluationProps) {
  const { runCode } = useR();
  const [loading, setLoading] = useState(false);
  const [rules, setRules] = useState<string>('');
  const [metrics, setMetrics] = useState<{ [key: string]: string }>({});

  const performEvaluation = async () => {
    setLoading(true);
    try {
      // 1. Get Rules
      const rulesCode = `paste(capture.output(rpart.rules(arbol, style = "tall")), collapse = "\\n")`;
      const rulesResult = await runCode(rulesCode);
      const rulesVal = await rulesResult.toJs();
      setRules(typeof rulesVal === 'string' ? rulesVal : (rulesVal as any).values?.[0] || String(rulesVal));

      // 2. Perform predictions and get confusion matrices
      const evalCode = `
        # Predict
        pr <- predict(arbol, cerealtest, type = "class")
        
        # Check if arbolPodado exists
        if (exists("arbolPodado")) {
          pr_podado <- predict(arbolPodado, cerealtest, type = "class")
        } else {
          pr_podado <- pr
        }
        
        pr_ctree <- predict(arbre, cerealtest, type = "response")
        
        # Confusion Matrices
        conf1 <- confusionMatrix(pr, cerealtest$${settings.target})
        conf_podado <- confusionMatrix(pr_podado, cerealtest$${settings.target})
        conf_ctree <- confusionMatrix(pr_ctree, cerealtest$${settings.target})
        
        # Metrics Collection
        list(
          model1 = to_flat_js(capture.output(print(conf1))),
          modelPodado = to_flat_js(capture.output(print(conf_podado))),
          modelCtree = to_flat_js(capture.output(print(conf_ctree)))
        )
      `;
      const evalResult = await runCode(evalCode);
      const evalData = await evalResult.toJs() as any;
      
      const extract = (data: any) => {
        const values = Array.isArray(data) ? data : (data?.values || []);
        return values.join('\n');
      };

      setMetrics({
        Original: extract(evalData.model1),
        Podado: extract(evalData.modelPodado),
        CTree: extract(evalData.modelCtree)
      });

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    performEvaluation();
  }, [settings]);

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-24">
      <section className="space-y-6">
        <div className="flex items-center space-x-3">
          <FileText className="w-6 h-6 text-orange-600" />
          <h2 className="font-serif italic text-2xl">Reglas de Clasificación (rpart)</h2>
        </div>
        <div className="bg-white border border-[#141414]/10 p-8 font-mono text-[11px] leading-relaxed whitespace-pre overflow-x-auto shadow-sm">
          {rules || 'Generando reglas...'}
        </div>
      </section>

      <section className="space-y-8">
        <div className="flex items-center space-x-3">
          <Activity className="w-6 h-6 text-orange-600" />
          <h2 className="font-serif italic text-2xl">Métricas de Desempeño</h2>
        </div>

        <div className="grid grid-cols-1 gap-12">
          {Object.entries(metrics).map(([modelName, output]) => (
            <div key={modelName} className="space-y-4">
              <div className="flex items-center space-x-3 border-b border-[#141414] pb-2">
                <Table2 className="w-4 h-4" />
                <h3 className="font-mono text-xs uppercase font-bold tracking-widest">{modelName} - Matriz de Confusión</h3>
              </div>
              <div className="bg-[#141414] text-[#E4E3E0] p-6 font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre rounded-sm">
                {output}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex flex-col items-center justify-center p-24 opacity-40">
              <Loader2 className="w-12 h-12 animate-spin mb-4" />
              <p className="font-mono text-[10px] uppercase tracking-widest">Ejecutando validación cruzada...</p>
            </div>
          )}
        </div>
      </section>

      <div className="p-8 bg-blue-50 border-l-4 border-blue-400">
        <p className="font-serif italic text-blue-800 text-lg mb-2">Nota Técnica del Evaluador</p>
        <p className="font-mono text-xs text-blue-600 leading-relaxed uppercase opacity-80">
          La precisión (Accuracy) indica el porcentaje total de predicciones correctas. 
          El estadístico Kappa ajusta esta precisión por el azar de la distribución de clases. 
          Se recomienda priorizar modelos con Kappa {'>'} 0.40 para aplicaciones de negocio robustas.
        </p>
      </div>
    </div>
  );
}
