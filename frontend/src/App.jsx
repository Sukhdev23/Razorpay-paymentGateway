import { useState, useEffect } from 'react'
import React from 'react'
import axios from 'axios'
import './App.css'

const App = () => {
  // data
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // we rely on backend-provided product.status to reflect purchase state

  // fetch products
  const refreshProducts = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await axios.get('http://localhost:3000/api/products/getItems')
      const payload = res.data

      let list = []
      if (payload && typeof payload === 'object' && 'success' in payload) {
        const d = payload.data
        list = Array.isArray(d) ? d : d ? [d] : []
      } else if (Array.isArray(payload)) {
        list = payload
      } else if (payload && typeof payload === 'object') {
        list = [payload]
      }
      setProducts(list)
    } catch (err) {
      console.error('Error fetching products:', err)
      setError('Could not load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshProducts()
  }, [])

  // cart helpers
  const addToCart = (product) => {
    setCart((prev) => {
      const found = prev.find((p) => p._id === product._id)
      if (found) {
        return prev.map((p) =>
          p._id === product._id ? { ...p, qty: p.qty + 1 } : p
        )
      }
      return [...prev, { ...product, qty: 1 }]
    })
  }

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((p) => p._id !== id))
  }

  const changeQty = (id, delta) => {
    setCart((prev) =>
      prev.map((p) =>
        p._id === id ? { ...p, qty: Math.max(1, (p.qty || 1) + delta) } : p
      )
    )
  }

  const cartTotalAmount = () =>
    cart.reduce((sum, item) => sum + ((item.price?.amount || 0) * (item.qty || 1)), 0)

  const displayAmount = (price) => {
    if (!price) return ''
    const { amount = 0, currency = 'INR' } = price
    if (currency === 'INR') return `₹${(amount / 100).toFixed(2)}`
    return `${amount} ${currency}`
  }

  // helper: decide if product is purchased based on backend status
  const isPurchased = (p) => {
    const s = (p?.status || '').toString().toLowerCase()
    // treat common success statuses as purchased
    return p?.purchased === true || s === 'completed' || s === 'paid' || s === 'success' || s === 'payment_complete' || s === 'payment_completed'
  }

  // buy actions (adjust endpoints to your backend)
  const buyNow = async (product) => {
    try {
      const payload = {
        productId: product._id,
        amount: product.price?.amount,
        currency: product.price?.currency || 'INR',
        title: product.title,
      }
      const { data: order } = await axios.post(
        'http://localhost:3000/api/payments/create-order',
        payload
      )

            // Step 2: Razorpay options
      const options = {
        key: "rzp_test_RTaLVV8uhNCJ80",
        amount: order.amount,
        currency: order.currency,
        name: "My Company",
        description: "Test Transaction",
        order_id: order.id,
        handler: async function (response) {
          const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = response;
          try {
            await axios.post("http://localhost:3000/api/payments/verify", {
              razorpayOrderId: razorpay_order_id,
              razorpayPaymentId: razorpay_payment_id,
              signature: razorpay_signature,
            });
            // After server verification, re-fetch products so status reflects backend
            await refreshProducts()
            // Clear purchased item from cart if present
            setCart((prev) => prev.filter((i) => i._id !== product._id))
            alert("Payment successful! Item marked as purchased.");
          } catch {
            alert("Payment verification failed!");
          }
        },
        prefill: {
          name: "Test User",
          email: "test@example.com",
          contact: "9999999999"
        },
        theme: {
          color: "#3399cc"
        }
      };

      if (window && window.Razorpay) {
        const rzp = new window.Razorpay(options)
        rzp.open()
      } else {
        // Fallback: if Razorpay widget isn't available, just log order created
        console.warn('Razorpay SDK not found on window. Skipping checkout UI.')
      }

      console.log('create-order (single) response:', order)
      alert('Order created. Check console for details.')
    } catch (e) {
      console.error('Buy now error:', e)
      alert('Failed to create order. See console for details.')
    }
  }

  const checkoutCart = async () => {
    try {
      if (cart.length === 0) return alert('Cart is empty')
      const orderPayload = {
        items: cart.map((i) => ({
          productId: i._id,
          qty: i.qty,
          amount: i.price?.amount,
          currency: i.price?.currency || 'INR',
        })),
        amount: cartTotalAmount(),
        currency: cart[0]?.price?.currency || 'INR',
      }
      const res = await axios.post(
        'http://localhost:3000/api/payments/create-order',
        orderPayload
      )
      console.log('checkout (cart) response:', res.data)
      alert('Cart order created. Check console for details.')
    } catch (e) {
      console.error('Checkout error:', e)
      alert('Checkout failed. See console for details.')
    }
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Store</h1>
        <div className="app__cartBadge" title="Cart items">
          🛒 {cart.reduce((n, i) => n + (i.qty || 1), 0)}
        </div>
      </header>

      {loading && <div className="state state--loading">Loading products…</div>}
      {error && !loading && (
        <div className="state state--error">{error}</div>
      )}

      {!loading && !error && (
        <>
          <section className="products">
            <div className="products__grid">
              {products.length === 0 && (
                <div className="state">No products found.</div>
              )}
              {products.map((p) => (
                <article key={p._id} className="card">
                  <div className="card__media">
                    <img src={p.image} alt={p.title} className="card__img" />
                  </div>
                  <div className="card__body">
                    <h3 className="card__title">{p.title}</h3>
                    <p className="card__desc">{p.description}</p>
                    <div className="card__meta">
                      <span className="price">{displayAmount(p.price)}</span>
                      <span style={{display:'flex', gap:8, alignItems:'center'}}>
                        {p.category && (
                          <span className="chip">{p.category}</span>
                        )}
                        {isPurchased(p) && (
                          <span className="chip chip--success">Purchased</span>
                        )}
                      </span>
                    </div>
                    <div className="card__actions">
                      <button
                        className="btn"
                        onClick={() => addToCart(p)}
                        disabled={isPurchased(p)}
                        aria-disabled={isPurchased(p)}
                        title={isPurchased(p) ? 'Already purchased' : 'Add to cart'}
                      >
                        Add to cart
                      </button>
                      <button
                        className="btn btn--primary"
                        onClick={() => buyNow(p)}
                        disabled={isPurchased(p)}
                        aria-disabled={isPurchased(p)}
                        title={isPurchased(p) ? 'Already purchased' : 'Buy now'}
                      >
                        Buy now
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="cart">
            <h2 className="cart__title">Cart</h2>
            {cart.length === 0 && <div className="state">Cart is empty</div>}
            <ul className="cart__list">
              {cart.map((item) => (
                <li key={item._id} className="cart__item">
                  <img src={item.image} alt="" className="cart__thumb" />
                  <div className="cart__info">
                    <div className="cart__name">{item.title}</div>
                    <div className="cart__price">{displayAmount(item.price)}</div>
                    <div className="qty">
                      <button
                        className="btn btn--icon"
                        onClick={() => changeQty(item._id, -1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="qty__value">{item.qty}</span>
                      <button
                        className="btn btn--icon"
                        onClick={() => changeQty(item._id, +1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                      <button
                        className="btn btn--link"
                        onClick={() => removeFromCart(item._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {cart.length > 0 && (
              <div className="cart__footer">
                <div className="total">
                  <span>Total:</span>
                  <strong>
                    {displayAmount({
                      amount: cartTotalAmount(),
                      currency: cart[0]?.price?.currency || 'INR',
                    })}
                  </strong>
                </div>
                <button className="btn btn--primary btn--block" onClick={checkoutCart}>
                  Checkout cart
                </button>
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  )
} 

export default App