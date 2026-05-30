import React, { useState } from 'react';
import { RProvider, useR } from './contexts/RContext';
import { Sidebar } from './components/Sidebar';
import { DataLoad } from './components/DataLoad';
import { EDA } from './components/EDA';
import { ModelConfig } from './components/ModelConfig';
import { TreeVisualization } from './components/TreeVisualization';
import { Evaluation } from './components/Evaluation';
import { Loader2, Database, BarChart2, Settings, Zap, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Tab = 'data' | 'eda' | 'model' | 'tree' | 'eval';

export interface ModelSettings {
  cp: number;
  mincriterion: number;
  minsplit: number;
  maxdepth: number;
  target: string;
}

function Dashboard() {
  const { isLoading, status } = useR();
  const [activeTab, setActiveTab] = useState<Tab>('data');
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  const [modelSettings, setModelSettings] = useState<ModelSettings>({
    cp: 0.01,
    mincriterion: 0.95,
    minsplit: 20,
    maxdepth: 5,
    target: 'desayuno'
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#E4E3E0] text-[#141414] font-mono">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <p className="text-sm tracking-widest uppercase">{status}</p>
        <div className="w-64 h-1 bg-gray-300 mt-8 relative overflow-hidden rounded-full">
          <motion.div 
            className="absolute top-0 left-0 h-full bg-[#141414]"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 30, ease: "linear" }}
          />
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'data', label: 'Carga de Datos', icon: Database },
    { id: 'eda', label: 'Análisis Exploratorio', icon: BarChart2, disabled: !isDataLoaded },
    { id: 'model', label: 'Configuración', icon: Settings, disabled: !isDataLoaded },
    { id: 'tree', label: 'Modelos y Poda', icon: Zap, disabled: !isDataLoaded },
    { id: 'eval', label: 'Evaluación', icon: CheckCircle2, disabled: !isDataLoaded },
  ];

  return (
    <div className="flex h-screen bg-[#E4E3E0] text-[#141414]">
      <Sidebar 
        tabs={tabs} 
        activeTab={activeTab} 
        setActiveTab={(id) => setActiveTab(id as Tab)} 
      />
      
      <main className="flex-1 overflow-auto p-8 relative">
        <header className="mb-12 border-b border-[#141414] pb-4 flex justify-between items-end">
          <div>
            <h1 className="font-serif italic text-3xl mb-1">TreeMaster</h1>
            <p className="font-mono text-xs opacity-60 uppercase tracking-widest">
              R-Powered Decision Tree Dashboard v1.0
            </p>
          </div>
          <div className="font-mono text-[10px] space-x-4 flex">
            <span>RUNTIME: WEB-R (WASM)</span>
            <span className="text-green-600">STATUS: ACTIVE</span>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="min-h-full"
          >
            {activeTab === 'data' && <DataLoad onDataLoaded={() => setIsDataLoaded(true)} />}
            {activeTab === 'eda' && <EDA />}
            {activeTab === 'model' && (
              <ModelConfig 
                settings={modelSettings} 
                setSettings={setModelSettings} 
              />
            )}
            {activeTab === 'tree' && (
              <TreeVisualization settings={modelSettings} />
            )}
            {activeTab === 'eval' && <Evaluation settings={modelSettings} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <RProvider>
      <Dashboard />
    </RProvider>
  );
}
