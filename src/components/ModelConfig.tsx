import React, { useEffect, useState } from 'react';
import { ModelSettings } from '../App';
import { useR } from '../contexts/RContext';
import { Sliders, Target, Info } from 'lucide-react';

interface ModelConfigProps {
  settings: ModelSettings;
  setSettings: React.Dispatch<React.SetStateAction<ModelSettings>>;
}

export function ModelConfig({ settings, setSettings }: ModelConfigProps) {
  const { runCode } = useR();
  const [columns, setColumns] = useState<string[]>([]);

  useEffect(() => {
    async function getCols() {
      try {
        const result = await runCode('names(cerealtrain)');
        const cols = await result.toJs() as any;
        const actualCols = Array.isArray(cols) ? cols : (cols?.values || []);
        setColumns(actualCols);
      } catch (err) {
        console.error("Error fetching table names:", err);
      }
    }
    getCols();
  }, []);

  const handleChange = (field: keyof ModelSettings, value: string | number) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <section>
        <div className="flex items-center space-x-3 mb-8">
          <Target className="w-6 h-6 text-orange-600" />
          <h2 className="font-serif italic text-2xl">Variable Objetivo</h2>
        </div>
        
        <div className="p-6 border border-[#141414]/10 bg-white rounded-sm">
          <label className="font-mono text-[10px] uppercase opacity-40 mb-2 block">Seleccionar variable a predecir</label>
          <select 
            value={settings.target}
            onChange={(e) => handleChange('target', e.target.value)}
            className="w-full bg-transparent border border-[#141414] px-4 py-3 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
          >
            {Array.isArray(columns) && columns.map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
          <div className="mt-4 flex items-start space-x-2 text-[10px] font-mono opacity-50 italic">
            <Info className="w-3 h-3 mt-0.5" />
            <p>Por defecto se utiliza 'desayuno' según la lógica del script base.</p>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center space-x-3 mb-8">
          <Sliders className="w-6 h-6 text-orange-600" />
          <h2 className="font-serif italic text-2xl">Hiperparámetros del Árbol</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* CP */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <label className="font-mono text-[10px] uppercase opacity-60">Parámetro de Complejidad (CP)</label>
              <span className="font-mono text-xs font-bold">{settings.cp}</span>
            </div>
            <input 
              type="range" min="0" max="0.1" step="0.001" 
              value={settings.cp}
              onChange={(e) => handleChange('cp', parseFloat(e.target.value))}
              className="w-full h-1 bg-[#141414]/10 rounded-lg appearance-none cursor-pointer accent-[#141414]"
            />
            <p className="text-[10px] font-mono opacity-40 uppercase">Controla el tamaño del árbol. Valores menores permiten árboles más grandes.</p>
          </div>

          {/* MinCriterion */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <label className="font-mono text-[10px] uppercase opacity-60">Criterio Mínimo (ctree)</label>
              <span className="font-mono text-xs font-bold">{settings.mincriterion}</span>
            </div>
            <input 
              type="range" min="0.5" max="0.99" step="0.01" 
              value={settings.mincriterion}
              onChange={(e) => handleChange('mincriterion', parseFloat(e.target.value))}
              className="w-full h-1 bg-[#141414]/10 rounded-lg appearance-none cursor-pointer accent-[#141414]"
            />
            <p className="text-[10px] font-mono opacity-40 uppercase">Nivel de confianza (1 - p-valor) para realizar una división.</p>
          </div>

          {/* MinSplit */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <label className="font-mono text-[10px] uppercase opacity-60">Obs. Mínimas por Nodo (minsplit)</label>
              <span className="font-mono text-xs font-bold">{settings.minsplit}</span>
            </div>
            <input 
              type="number"
              value={settings.minsplit}
              onChange={(e) => handleChange('minsplit', parseInt(e.target.value))}
              className="w-full bg-transparent border border-[#141414] px-4 py-2 font-mono text-sm focus:outline-none"
            />
            <p className="text-[10px] font-mono opacity-40 uppercase">Número mínimo de observaciones para intentar una división.</p>
          </div>

          {/* MaxDepth */}
          <div className="space-y-3">
            <div className="flex justify-between items-end">
              <label className="font-mono text-[10px] uppercase opacity-60">Profundidad Máxima</label>
              <span className="font-mono text-xs font-bold">{settings.maxdepth}</span>
            </div>
            <input 
              type="number"
              value={settings.maxdepth}
              onChange={(e) => handleChange('maxdepth', parseInt(e.target.value))}
              className="w-full bg-transparent border border-[#141414] px-4 py-2 font-mono text-sm focus:outline-none"
            />
            <p className="text-[10px] font-mono opacity-40 uppercase">Nivel máximo de ramificación del árbol.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
