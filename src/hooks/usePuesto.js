import { createContext, useContext } from 'react'

export const ContextoPuesto = createContext(null)

export function usePuesto() {
  return useContext(ContextoPuesto)
}
