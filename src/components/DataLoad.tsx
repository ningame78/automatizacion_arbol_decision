import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useR } from '../contexts/RContext';
import { FileUp, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

interface DataLoadProps {
  onDataLoaded: () => void;
}

export function DataLoad({ onDataLoaded }: DataLoadProps) {
  const { webR, runCode } = useR();
  const [file, setFile] = useState<{ name: string; status: 'idle' | 'loading' | 'success' | 'error' }>({ name: '', status: 'idle' });
  const [splitRatio, setSplitRatio] = useState(0.7);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<{ total: number; train: number; test: number } | null>(null);

  const processFile = async (acceptedFiles: File[]) => {
    if (!webR || acceptedFiles.length === 0) return;
    const rawFile = acceptedFiles[0];
    setFile({ name: rawFile.name, status: 'loading' });
    setLoading(true);
    
    try {
      const arrayBuffer = await rawFile.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const filename = 'dataset_raw.csv';

      await webR.FS.writeFile(filename, uint8Array);
      
      const rCode = `
        # Cargar base cruda usando detección inteligente de delimitador
        raw_data <- smart_load("${filename}")
        raw_data <- clean_data(raw_data)
        
        # Split aleatorio
        set.seed(123)
        n <- nrow(raw_data)
        sample_size <- floor(${splitRatio} * n)
        train_indices <- sample(seq_len(n), size = sample_size)
        
        cerealtrain <- raw_data[train_indices, ]
        cerealtest  <- raw_data[-train_indices, ]
        
        # Resultados para el front
        list(
          total = n,
          train = nrow(cerealtrain),
          test = nrow(cerealtest),
          cols = ncol(raw_data)
        )
      `;
      
      const res = await runCode(rCode);
      const output = await res.toJs() as any;
      
      const extractNum = (obj: any) => {
        if (!obj) return 0;
        if (typeof obj === 'object' && obj.values) return obj.values[0];
        return typeof obj === 'number' ? obj : 0;
      };

      setStats({
        total: extractNum(output?.total),
        train: extractNum(output?.train),
        test: extractNum(output?.test)
      });
      
      setFile({ name: rawFile.name, status: 'success' });
      onDataLoaded();
    } catch (error) {
      console.error("Error splitting data in R:", error);
      setFile({ name: rawFile.name, status: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop: processFile, 
    maxFiles: 1, 
    accept: { 'text/csv': ['.csv'] },
    multiple: false
  });

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <section>
        <h2 className="font-serif italic text-2xl mb-6">Cargar Base de Datos Cruda</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-mono text-[10px] uppercase opacity-60 tracking-widest">Archivo .csv (Separador ; Decimal ,)</h3>
            <div 
              {...getRootProps()} 
              className={`
                border-2 border-dashed p-10 text-center transition-all cursor-pointer h-64 flex flex-col items-center justify-center
                ${isDragActive ? 'border-[#141414] bg-[#141414]/5' : 'border-[#141414]/20 hover:border-[#141414]/40'}
                ${file.status === 'success' ? 'border-green-500 bg-green-50' : ''}
              `}
            >
              <input {...getInputProps()} />
              {file.status === 'success' ? (
                <div className="flex flex-col items-center text-green-700">
                  <CheckCircle className="w-10 h-10 mb-4" />
                  <p className="font-mono text-sm uppercase font-bold">{file.name}</p>
                  <p className="font-mono text-[10px] mt-2 opacity-60">CARGA EXITOSA</p>
                </div>
              ) : file.status === 'loading' ? (
                <div className="flex flex-col items-center space-y-4">
                  <Loader2 className="w-10 h-10 animate-spin opacity-40" />
                  <p className="font-mono text-[10px] uppercase animate-pulse">Procesando y Dividiendo...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <FileUp className="w-10 h-10 mb-6 opacity-40" />
                  <p className="font-mono text-xs uppercase opacity-60">Arrastra tu archivo CSV aquí o haz clic</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-6 border border-[#141414] bg-white space-y-4">
              <h4 className="font-mono text-[10px] uppercase font-bold tracking-widest">Ratio de División</h4>
              <div className="space-y-2">
                <div className="flex justify-between font-mono text-[10px]">
                  <span>ENTRENAMIENTO: {Math.round(splitRatio * 100)}%</span>
                  <span>PRUEBA: {Math.round((1 - splitRatio) * 100)}%</span>
                </div>
                <input 
                  type="range" min="0.5" max="0.9" step="0.05"
                  value={splitRatio}
                  onChange={(e) => setSplitRatio(parseFloat(e.target.value))}
                  disabled={file.status === 'loading'}
                  className="w-full h-1.5 bg-[#141414]/10 rounded-lg appearance-none cursor-pointer accent-[#141414]"
                />
              </div>
              <p className="text-[9px] font-mono opacity-50 uppercase leading-relaxed">
                Recomendado: 0.7 o 0.8 para asegurar suficiente volumen de entrenamiento.
              </p>
            </div>

            {stats && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-6 bg-[#141414] text-white space-y-4"
              >
                <h4 className="font-mono text-[10px] uppercase opacity-60 tracking-[0.2em]">Resumen de Distribución</h4>
                <div className="space-y-2 font-mono">
                  <div className="flex justify-between border-b border-white/10 pb-1">
                    <span className="text-[10px] opacity-60 uppercase">Total Registros</span>
                    <span className="text-xs">{stats.total}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-1">
                    <span className="text-[10px] opacity-60 uppercase text-orange-400">Entrenamiento</span>
                    <span className="text-xs">{stats.train}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] opacity-60 uppercase text-blue-400">Prueba</span>
                    <span className="text-xs">{stats.test}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {file.status === 'success' && stats && (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
            <h3 className="font-serif italic text-xl">Vista Previa de Particiones</h3>
            <span className="font-mono text-[10px] uppercase bg-[#141414] text-white px-2 py-0.5">Automáticamente procesado via WebR</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h4 className="font-mono text-[10px] uppercase opacity-40">Entrenamiento ({stats.train} filas)</h4>
              <button 
                onClick={async () => {
                  const res = await runCode('paste(capture.output(print(head(cerealtrain, 8))), collapse = "\\n")');
                  const val = await res.toJs();
                  alert(typeof val === 'string' ? val : (val as any).values?.[0]);
                }}
                className="w-full text-left p-4 bg-white border border-[#141414]/10 font-mono text-[10px] overflow-x-auto whitespace-pre hover:bg-gray-50 transition-colors"
              >
                Clic para expandir muestra de entrenamiento...
              </button>
            </div>
            <div className="space-y-2">
              <h4 className="font-mono text-[10px] uppercase opacity-40">Prueba ({stats.test} filas)</h4>
              <button 
                onClick={async () => {
                  const res = await runCode('paste(capture.output(print(head(cerealtest, 8))), collapse = "\\n")');
                  const val = await res.toJs();
                  alert(typeof val === 'string' ? val : (val as any).values?.[0]);
                }}
                className="w-full text-left p-4 bg-white border border-[#141414]/10 font-mono text-[10px] overflow-x-auto whitespace-pre hover:bg-gray-50 transition-colors"
              >
                Clic para expandir muestra de prueba...
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="bg-[#141414] text-[#E4E3E0] p-8 space-y-4 rounded-sm">
        <h3 className="font-mono text-[10px] uppercase opacity-60 tracking-[0.2em]">Normas de Preparación y Partición</h3>
        <ul className="grid grid-cols-2 gap-4">
          <li className="flex items-start space-x-3">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1" />
            <p className="font-mono text-[11px] uppercase leading-relaxed text-white">
              Carga Inteligente: <span className="opacity-100 font-bold">DETECTA (;) Y (,)</span>
            </p>
          </li>
          <li className="flex items-start space-x-3">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1" />
            <p className="font-mono text-[11px] uppercase leading-relaxed text-white">
              Soporte Excel: <span className="opacity-100 font-bold">OPTIMIZADO PARA CSV EXCEL</span>
            </p>
          </li>
          <li className="flex items-start space-x-3">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1" />
            <p className="font-mono text-[11px] uppercase leading-relaxed text-white">
              Partición Automática: <span className="opacity-100 font-bold">{Math.round(splitRatio * 100)}% TRAIN / {Math.round((1 - splitRatio) * 100)}% TEST</span>
            </p>
          </li>
          <li className="flex items-start space-x-3">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1" />
            <p className="font-mono text-[11px] uppercase leading-relaxed text-white">
              Transliteración Latino/ASCII: <span className="opacity-100 font-bold">AUTOMÁTICO</span>
            </p>
          </li>
        </ul>
      </section>
    </div>
  );
}
