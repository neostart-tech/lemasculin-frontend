import { ref, watch } from 'vue'

export interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  image: string
}

const cart = ref<CartItem[]>([])

// Charger le panier depuis localStorage
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('cart')
  if (saved) {
    cart.value = JSON.parse(saved)
  }
}

// Sauvegarder le panier dans localStorage
watch(cart, (newCart) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('cart', JSON.stringify(newCart))
  }
}, { deep: true })

export const useCart = () => {
  const addToCart = (product: Omit<CartItem, 'quantity'>) => {
    const existing = cart.value.find(item => item.id === product.id)
    if (existing) {
      existing.quantity++
    } else {
      cart.value.push({ ...product, quantity: 1 })
    }
  }

  const removeFromCart = (productId: string) => {
    cart.value = cart.value.filter(item => item.id !== productId)
  }

  const updateQuantity = (productId: string, quantity: number) => {
    const item = cart.value.find(item => item.id === productId)
    if (item) {
      if (quantity <= 0) {
        removeFromCart(productId)
      } else {
        item.quantity = quantity
      }
    }
  }

  const clearCart = () => {
    cart.value = []
  }

  const getTotal = () => {
    return cart.value.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  return {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotal
  }
}
