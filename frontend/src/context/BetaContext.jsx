import { createContext, useContext, useState } from 'react';

const BetaContext = createContext();

export function BetaProvider({ children }) {
  const [beta, setBeta] = useState("1.0");

  return (
    <BetaContext.Provider value={{ beta, setBeta }}>
      {children}
    </BetaContext.Provider>
  );
}

export function useBeta() {
  const context = useContext(BetaContext);
  if (!context) {
    throw new Error('useBeta must be used within a BetaProvider');
  }
  return context;
}
