"use client";

import { createContext, useContext } from "react";

export const Navegacion = createContext<{ irAEtapa: (etapa: number, paso?: string) => void }>({ irAEtapa: () => {} });
export const useNavegacion = () => useContext(Navegacion);
