import { normalizeImageUrl } from '~/utils/safeImageUrl'

export type CartItem = {
  id: string
  backendId?: number
  name: string
  price: number
  quantity: number
  image: string
  stock?: number
}

export type CartStockSnapshot = {
  backendId: number
  name: string
  price: number
  stock: number
  image?: string
}

const CART_STORAGE_KEY = 'lemasculin-cart'

function maximumQuantity(item: CartItem) {
  return typeof item.stock === 'number'
    ? Math.max(0, Math.floor(item.stock))
    : Number.POSITIVE_INFINITY
}

function cartItemKey(
  item: Pick<CartItem, 'id' | 'backendId'>
) {
  if (
    typeof item.backendId === 'number' &&
    Number.isInteger(item.backendId) &&
    item.backendId > 0
  ) {
    return `backend:${item.backendId}`
  }

  return `id:${item.id}`
}

function mergeCartItems(
  sourceItems: CartItem[]
): CartItem[] {
  const mergedItems = new Map<string, CartItem>()

  for (const item of sourceItems) {
    const key = cartItemKey(item)
    const existing = mergedItems.get(key)

    if (!existing) {
      mergedItems.set(key, { ...item })
      continue
    }

    const maximum = Math.min(
      maximumQuantity(existing),
      maximumQuantity(item)
    )

    existing.quantity = Math.min(
      existing.quantity + item.quantity,
      maximum
    )

    if (
      typeof existing.stock === 'number' ||
      typeof item.stock === 'number'
    ) {
      existing.stock = Number.isFinite(maximum)
        ? maximum
        : existing.stock ?? item.stock
    }
  }

  return [...mergedItems.values()]
}

function normalizeCartItem(value: unknown): CartItem | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  const candidate = value as Partial<CartItem>

  if (
    typeof candidate.id !== 'string' ||
    candidate.id.trim() === '' ||
    typeof candidate.name !== 'string' ||
    candidate.name.trim() === '' ||
    typeof candidate.price !== 'number' ||
    !Number.isFinite(candidate.price) ||
    candidate.price < 0 ||
    typeof candidate.quantity !== 'number' ||
    !Number.isFinite(candidate.quantity) ||
    typeof candidate.image !== 'string'
  ) {
    return null
  }

  const stock =
    typeof candidate.stock === 'number' &&
    Number.isFinite(candidate.stock)
      ? Math.max(0, Math.floor(candidate.stock))
      : undefined

  const quantity = Math.max(
    1,
    Math.floor(candidate.quantity)
  )

  const normalizedQuantity =
    typeof stock === 'number'
      ? Math.min(quantity, stock)
      : quantity

  if (normalizedQuantity < 1) {
    return null
  }

  return {
    id: candidate.id,
    backendId:
      typeof candidate.backendId === 'number' &&
      Number.isInteger(candidate.backendId) &&
      candidate.backendId > 0
        ? candidate.backendId
        : undefined,
    name: candidate.name,
    price: candidate.price,
    quantity: normalizedQuantity,
    image: normalizeImageUrl(candidate.image),
    stock
  }
}

function readStoredCart(): CartItem[] {
  if (!import.meta.client) {
    return []
  }

  try {
    const rawValue = sessionStorage.getItem(CART_STORAGE_KEY)

    if (!rawValue) {
      return []
    }

    const parsedValue: unknown = JSON.parse(rawValue)

    if (!Array.isArray(parsedValue)) {
      sessionStorage.removeItem(CART_STORAGE_KEY)
      return []
    }

    const normalizedItems = parsedValue
      .map(normalizeCartItem)
      .filter((item): item is CartItem => item !== null)

    return mergeCartItems(normalizedItems)
  } catch {
    sessionStorage.removeItem(CART_STORAGE_KEY)
    return []
  }
}

export function useCart() {
  const items = useState<CartItem[]>('sab-cart', () => [])
  const storageReady = useState<boolean>(
    'sab-cart-storage-ready',
    () => false
  )

  const cartCount = computed(() =>
    items.value.reduce(
      (total, item) => total + item.quantity,
      0
    )
  )

  const cartTotal = computed(() =>
    items.value.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    )
  )

  function persistCart() {
    if (!import.meta.client || !storageReady.value) {
      return
    }

    if (items.value.length === 0) {
      sessionStorage.removeItem(CART_STORAGE_KEY)
      return
    }

    sessionStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(items.value)
    )
  }

  function restoreCart() {
    if (!import.meta.client || storageReady.value) {
      return
    }

    items.value = readStoredCart()
    storageReady.value = true
    persistCart()
  }

  function normalizeCartProductName(
    value: string
  ) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase('fr-FR')
      .replace(/\s+/g, ' ')
  }

  function reconcileWithStock(
    stockItems: CartStockSnapshot[]
  ) {
    restoreCart()

    const authoritativeStock = stockItems
      .filter(stockItem =>
        Number.isInteger(stockItem.backendId) &&
        stockItem.backendId > 0 &&
        typeof stockItem.name === 'string' &&
        stockItem.name.trim().length > 0 &&
        Number.isFinite(stockItem.price) &&
        stockItem.price >= 0 &&
        Number.isFinite(stockItem.stock)
      )
      .map(stockItem => ({
        ...stockItem,
        stock: Math.max(
          0,
          Math.floor(stockItem.stock)
        )
      }))

    const stockByBackendId = new Map(
      authoritativeStock.map(stockItem => [
        stockItem.backendId,
        stockItem
      ])
    )

    const stockByNormalizedName =
      new Map<string, CartStockSnapshot[]>()

    for (const stockItem of authoritativeStock) {
      const normalizedName =
        normalizeCartProductName(stockItem.name)

      const existing =
        stockByNormalizedName.get(normalizedName) || []

      existing.push(stockItem)
      stockByNormalizedName.set(
        normalizedName,
        existing
      )
    }

    items.value = items.value.flatMap(item => {
      let authoritative:
        CartStockSnapshot | undefined

      if (
        typeof item.backendId === 'number' &&
        Number.isInteger(item.backendId) &&
        item.backendId > 0
      ) {
        authoritative =
          stockByBackendId.get(item.backendId)
      } else {
        const matches =
          stockByNormalizedName.get(
            normalizeCartProductName(item.name)
          ) || []

        /*
         * Un article visiteur sans identifiant backend est
         * conservé uniquement lorsqu'un seul produit réel
         * porte exactement le même nom normalisé.
         */
        if (matches.length === 1) {
          authoritative = matches[0]
        }
      }

      if (
        !authoritative ||
        authoritative.stock < 1
      ) {
        return []
      }

      return [{
        ...item,
        id: `stock-${authoritative.backendId}`,
        backendId: authoritative.backendId,
        name: authoritative.name,
        price: authoritative.price,
        quantity: Math.min(
          item.quantity,
          authoritative.stock
        ),
        image: normalizeImageUrl(
          authoritative.image,
          normalizeImageUrl(item.image)
        ),
        stock: authoritative.stock
      }]
    })

    items.value = mergeCartItems(items.value)
  }

  function addToCart(
    product: Omit<CartItem, 'quantity'>,
    quantity = 1
  ) {
    const maximum = maximumQuantity({
      ...product,
      quantity: 1
    })

    if (maximum < 1) {
      return
    }

    const safeQuantity = Math.max(
      1,
      Math.min(Math.floor(quantity), maximum)
    )

    const productKey = cartItemKey(product)

    const existing = items.value.find(
      item => cartItemKey(item) === productKey
    )

    if (existing) {
      const maximum = Math.min(
        maximumQuantity(existing),
        maximumQuantity({
          ...product,
          quantity: 1
        })
      )

      existing.quantity = Math.min(
        existing.quantity + safeQuantity,
        maximum
      )

      existing.backendId = product.backendId
      existing.name = product.name
      existing.price = product.price
      existing.image = normalizeImageUrl(product.image)
      existing.stock = Number.isFinite(maximum)
        ? maximum
        : product.stock

      items.value = [...items.value]
      return
    }

    items.value = [
      ...items.value,
      {
        ...product,
        image: normalizeImageUrl(product.image),
        quantity: safeQuantity
      }
    ]
  }

  function increment(id: string) {
    const item = items.value.find(
      entry => entry.id === id
    )

    if (!item) {
      return
    }

    item.quantity = Math.min(
      item.quantity + 1,
      maximumQuantity(item)
    )
    items.value = [...items.value]
  }

  function decrement(id: string) {
    const item = items.value.find(
      entry => entry.id === id
    )

    if (!item) {
      return
    }

    if (item.quantity <= 1) {
      removeFromCart(id)
      return
    }

    item.quantity -= 1
    items.value = [...items.value]
  }

  function removeFromCart(id: string) {
    items.value = items.value.filter(
      item => item.id !== id
    )
  }

  function clearCart() {
    items.value = []

    if (import.meta.client) {
      sessionStorage.removeItem(CART_STORAGE_KEY)
    }
  }

  // useCart() est aussi appelé hors d'un composant (par useAuth, dans les middlewares de route) : sans instance, onMounted et watch n'ont pas de sens
  // (Vue avertit, et un observateur sans propriétaire ne s'arrêterait jamais). Les composants qui affichent le panier, eux, restent branchés.
  if (getCurrentInstance()) {
    onMounted(restoreCart)

    watch(
      items,
      persistCart,
      {
        deep: true
      }
    )
  }

  return {
    items,
    cartCount,
    cartTotal,
    addToCart,
    reconcileWithStock,
    increment,
    decrement,
    removeFromCart,
    clearCart
  }
}
