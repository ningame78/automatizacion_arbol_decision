import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getWebR, installRPackages, INITIAL_R_SCRIPT } from '../lib/webr';
import { WebR } from 'webr';

interface RContextType {
  webR: WebR | null;
  isLoading: boolean;
  status: string;
  runCode: (code: string) => Promise<any>;
  capturePlot: (code: string) => Promise<string | null>;
}

const RContext = createContext<RContextType | undefined>(undefined);

export const RProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [webR, setWebR] = useState<WebR | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState('Initializing R...');

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const instance = await getWebR();
        if (!mounted) return;
        
        setWebR(instance);
        setStatus('Installing required R packages (this may take a minute color...)...');
        
        // Essential packages for the user's logic
        await installRPackages(instance, ['ggplot2', 'rpart', 'rpart.plot', 'party', 'caret', 'base64enc']);
        
        setStatus('Setting up analytical environment...');
        await instance.evalRVoid(INITIAL_R_SCRIPT);
        
        setStatus('Ready');
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to initialize WebR:', error);
        setStatus('Error initializing R runtime');
      }
    }

    init();
    return () => { mounted = false; };
  }, []);

  const runCode = useCallback(async (code: string) => {
    if (!webR) return null;
    return await webR.evalR(code);
  }, [webR]);

  const capturePlot = useCallback(async (code: string) => {
    if (!webR) return null;
    try {
      // Use a temporary R variable to store the code to run, to avoid escaping issues in the capture_plot call
      await webR.objs.globalEnv.bind('tmp_plot_expr', code);
      const result = await webR.evalR("capture_plot(tmp_plot_expr)");
      const jsVal = await result.toJs() as any;
      // Handle WebR's vector-to-JS-object conversion
      if (jsVal && typeof jsVal === 'object' && jsVal.values) {
        return jsVal.values[0] || null;
      }
      return typeof jsVal === 'string' ? jsVal : null;
    } catch (error) {
      console.error('Error capturing plot:', error);
      return null;
    }
  }, [webR]);

  return (
    <RContext.Provider value={{ webR, isLoading, status, runCode, capturePlot }}>
      {children}
    </RContext.Provider>
  );
};

export const useR = () => {
  const context = useContext(RContext);
  if (!context) throw new Error('useR must be used within an RProvider');
  return context;
};
