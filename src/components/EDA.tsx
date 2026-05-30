import React, { useState, useEffect } from 'react';
import { useR } from '../contexts/RContext';
import { Loader2, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

export function EDA() {
  const { runCode, capturePlot } = useR();
  const [columns, setColumns] = useState<string[]>([]);
  const [selectedCol, setSelectedCol] = useState<string>('');
  const [plotUrl, setPlotUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function getCols() {
      try {
        const result = await runCode('names(Filter(is.factor, cerealtrain))');
        const cols = await result.toJs() as any;
        const actualCols = Array.isArray(cols) ? cols : (cols?.values || []);
        setColumns(actualCols);
        if (actualCols.length > 0) setSelectedCol(actualCols[0]);
      } catch (err) {
        console.error("Error fetching factor columns:", err);
      }
    }
    getCols();
  }, []);

  const generatePlot = async () => {
    if (!selectedCol) return;
    setLoading(true);
    setPlotUrl(null);
    try {
      // Use simpler ggplot syntax and ensure it's evaluated correctly
      const code = `
        ggplot(cerealtrain, aes(x = ${selectedCol})) + 
          geom_bar(fill = "#FF8C00", color = "#141414") + 
          geom_text(stat = 'count', aes(label = after_stat(count)), vjust = -0.5, family = "sans", fontface = "bold") +
          labs(
            title = paste("Distribución de", "${selectedCol}"), 
            subtitle = "Análisis Exploratorio de Datos",
            x = "${selectedCol}", 
            y = "Frecuencia"
          ) +
          theme_minimal(base_family = "sans") +
          theme(
            plot.title = element_text(face = "bold", size = 14),
            axis.title = element_text(size = 10),
            panel.grid.minor = element_blank()
          )
      `;
      const url = await capturePlot(code);
      if (!url) {
        console.error("Plot capture failed: URL is null");
      }
      setPlotUrl(url);
    } catch (error) {
      console.error("Plot generation error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCol) generatePlot();
  }, [selectedCol]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <section className="flex justify-between items-end border-b border-[#141414]/10 pb-6">
        <div>
          <h2 className="font-serif italic text-2xl mb-2">Análisis Exploratorio</h2>
          <p className="font-mono text-[10px] uppercase opacity-60 tracking-wider">Visualización Univariada de Factores</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex flex-col">
            <label className="font-mono text-[10px] uppercase opacity-40 mb-1">Variable Categórica</label>
            <select 
              value={selectedCol}
              onChange={(e) => setSelectedCol(e.target.value)}
              className="bg-transparent border border-[#141414] px-4 py-2 font-mono text-xs uppercase focus:outline-none focus:ring-1 focus:ring-[#141414]"
            >
              {Array.isArray(columns) && columns.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>
          <button 
            onClick={generatePlot}
            className="p-2 border border-[#141414] hover:bg-[#141414] hover:text-white transition-colors mt-auto"
          >
            <RefreshCw className={loading ? "animate-spin w-4 h-4" : "w-4 h-4"} />
          </button>
        </div>
      </section>

      <div className="min-h-[500px] border border-[#141414]/20 bg-white flex items-center justify-center p-8 relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        )}
        {plotUrl ? (
          <motion.img 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            src={plotUrl} 
            alt="Análisis Exploratorio" 
            className="max-w-full max-h-[600px] shadow-sm"
          />
        ) : (
          <div className="text-center space-y-4">
            <p className="font-mono text-xs opacity-40 italic">
              {loading ? 'Renderizando motor gráfico...' : 'Selecciona una variable factor para visualizar.'}
            </p>
            {!loading && columns.length === 0 && (
              <p className="text-[10px] text-red-600 font-mono uppercase bg-red-50 px-4 py-2 border border-red-100">
                Alerta: No se detectaron factores. Asegúrate de que las columnas de texto tengan el formato correcto.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {['Estadísticas Descriptivas', 'Frecuencias Relativas', 'Resumen de Niveles'].map(t => (
          <div key={t} className="p-4 border border-[#141414]/10 bg-[#141414]/5 rounded-sm">
            <h4 className="font-mono text-[10px] uppercase opacity-40 mb-2">{t}</h4>
            <div className="w-full h-12 bg-[#141414]/5 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
