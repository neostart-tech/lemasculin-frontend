import { products as localProducts } from '~/data/products'
import { MOCK_PRODUCTS_KEY, readStored } from '~/services/demo-data'
import type { AdminProduct } from '~/types/admin'

/** Un produit tel que la boutique et le panier le lisent (GET /stock). */
export type StockProduct = {
  id: number
  name: string
  category: string | null
  brand: string | null
  description: string | null
  sku: string
  current_stock: number
  unit_price: string
  is_active: boolean
  status: string
  image: string | null
}

/** Quantité en stock donnée aux produits d'exemple de la démonstration (assez pour essayer, jamais une vraie donnée). */
const DEMO_STOCK = 20
/** Les produits d'exemple du catalogue local reçoivent un numéro à eux (loin des numéros que l'admin de démonstration attribue). */
const DEMO_LOCAL_ID_START = 9001

/**
 * Stock de la boutique : ce que la boutique affiche et ce que le panier vérifie.
 * - Vraie API : GET /stock (avec la session du client).
 * - Démonstration (NUXT_PUBLIC_ADMIN_MOCK=true) : aucun serveur, donc la boutique lit ce que le gérant a ajouté dans l'admin (page Produits) ;
 *   s'il n'a rien ajouté, les produits d'exemple du catalogue local. Sans cela, « Vérifier ma sélection » échouait faute de serveur.
 */
export function useShopStock() {
  const config = useRuntimeConfig()
  const { authHeaders } = useAuth()

  function demoStock(): StockProduct[] {
    const added = readStored<AdminProduct>(MOCK_PRODUCTS_KEY)
    if (added.length) return added.map(product => ({ ...product, status: product.status || 'actif' }))

    return localProducts.map((product, index) => ({
      id: DEMO_LOCAL_ID_START + index,
      name: product.name,
      category: product.category,
      brand: null,
      description: product.description,
      sku: product.id,
      current_stock: DEMO_STOCK,
      unit_price: String(product.price),
      is_active: true,
      status: 'actif',
      image: product.image
    }))
  }

  async function load(): Promise<StockProduct[]> {
    if (config.public.adminMock) return demoStock()
    return await $fetch<StockProduct[]>(`${config.public.apiBaseUrl}/stock`, { headers: authHeaders() })
  }

  return { load }
}
