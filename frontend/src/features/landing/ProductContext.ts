import { createContext, useContext } from 'react'
import { primaryProduct } from '../../config/product'
export const ProductContext = createContext(primaryProduct)
export function useProduct() {
  return useContext(ProductContext)
}
