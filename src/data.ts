// shortcut: in-memory mock data, resets on every restart. Move to a DB if writes are ever needed.

export const categories = [
  { id: 1, name: 'Running', slug: 'running' },
  { id: 2, name: 'Basketball', slug: 'basketball' },
  { id: 3, name: 'Lifestyle', slug: 'lifestyle' },
  { id: 4, name: 'Training', slug: 'training' },
  { id: 5, name: 'Apparel', slug: 'apparel' },
]

// Render sets RENDER_EXTERNAL_URL; absolute URLs so a frontend on another origin can load the images.
const base = process.env.RENDER_EXTERNAL_URL ?? `http://localhost:${process.env.PORT || 3000}`
// Files in public/images are named `<id>-<slugified name>.jpg`.
const img = (id: number, name: string) => `${base}/images/${id}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.jpg`

const raw = [
  { name: 'Air Max 90', price: 130, quantity: 42, category: 'lifestyle', description: 'Iconic Waffle sole, stitched overlays and visible Max Air cushioning.' },
  { name: 'Air Force 1 \'07', price: 115, quantity: 120, category: 'lifestyle', description: 'The b-ball original with crisp leather and classic hoops style.' },
  { name: 'Dunk Low Retro', price: 115, quantity: 0, category: 'lifestyle', description: '80s basketball icon returns with classic colour blocking.' },
  { name: 'Blazer Mid \'77 Vintage', price: 105, quantity: 18, category: 'lifestyle', description: 'Vintage look with an exposed foam tongue and old-school Swoosh.' },
  { name: 'Pegasus 41', price: 140, quantity: 64, category: 'running', description: 'Responsive ReactX foam for everyday road running.' },
  { name: 'Vomero 18', price: 160, quantity: 25, category: 'running', description: 'Max-cushioned trainer for long, comfortable miles.' },
  { name: 'Vaporfly 3', price: 260, quantity: 7, category: 'running', description: 'Carbon-plated racing shoe built for race day speed.' },
  { name: 'Invincible 3', price: 180, quantity: 0, category: 'running', description: 'ZoomX foam for a soft, bouncy ride.' },
  { name: 'LeBron XXII', price: 200, quantity: 15, category: 'basketball', description: 'Power and support for the game\'s strongest players.' },
  { name: 'Giannis Freak 6', price: 110, quantity: 33, category: 'basketball', description: 'Lightweight traction and containment for explosive moves.' },
  { name: 'Sabrina 2', price: 130, quantity: 21, category: 'basketball', description: 'Low-profile responsiveness for quick guards.' },
  { name: 'Metcon 9', price: 150, quantity: 40, category: 'training', description: 'Stable base for lifting and grippy rubber for rope climbs.' },
  { name: 'Free Metcon 6', price: 120, quantity: 12, category: 'training', description: 'Flexible forefoot meets a stable heel for mixed workouts.' },
  { name: 'Tech Fleece Hoodie', price: 125, quantity: 80, category: 'apparel', description: 'Lightweight warmth with a modern tailored fit.' },
  { name: 'Dri-FIT Running Tee', price: 35, quantity: 150, category: 'apparel', description: 'Sweat-wicking fabric to keep you dry on the run.' },
  { name: 'Club Fleece Joggers', price: 60, quantity: 0, category: 'apparel', description: 'Soft brushed-back fleece for everyday comfort.' },
  { name: 'Pro Dri-FIT Shorts', price: 30, quantity: 95, category: 'apparel', description: 'Stretchy, breathable shorts for training sessions.' },
  { name: 'Windrunner Jacket', price: 110, quantity: 26, category: 'apparel', description: 'Classic chevron design in a water-repellent shell.' },
]

export const products = raw.map((p, i) => ({ id: i + 1, ...p, image: img(i + 1, p.name) }))
