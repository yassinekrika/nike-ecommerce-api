import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { swaggerUI } from '@hono/swagger-ui'
import { cors } from 'hono/cors'
import { serveStatic } from '@hono/node-server/serve-static'
import { categories, products } from './data.js'

const Category = z
  .object({
    id: z.number().openapi({ example: 1 }),
    name: z.string().openapi({ example: 'Running' }),
    slug: z.string().openapi({ example: 'running' }),
  })
  .openapi('Category')

const Product = z
  .object({
    id: z.number().openapi({ example: 1 }),
    name: z.string().openapi({ example: 'Air Max 90' }),
    description: z.string(),
    price: z.number().openapi({ example: 130, description: 'Price in USD' }),
    quantity: z.number().openapi({ example: 42, description: 'Units in stock' }),
    category: z.string().openapi({ example: 'lifestyle', description: 'Category slug' }),
    image: z.string().openapi({ example: 'http://localhost:3000/images/1-air-max-90.jpg' }),
  })
  .openapi('Product')

const ErrorBody = z.object({ error: z.string() }).openapi('Error')

const MAX_DELAY = 10_000
const Delay = z.object({
  delay: z.coerce.number().int().min(0).max(MAX_DELAY).optional().openapi({ description: `Simulate a slow network: wait this many ms (max ${MAX_DELAY}) before responding`, example: 2000 }),
})

const ProductPage = z
  .object({
    data: z.array(Product),
    total: z.number().openapi({ example: 17, description: 'Products matching the filters, across all pages' }),
    page: z.number().openapi({ example: 1 }),
    limit: z.number().openapi({ example: 10 }),
    totalPages: z.number().openapi({ example: 2 }),
  })
  .openapi('ProductPage')

const ProductFilters = Delay.extend({
  name: z.string().optional().openapi({ description: 'Case-insensitive partial match', example: 'air' }),
  category: z.string().optional().openapi({ description: 'Category slug', example: 'running' }),
  minPrice: z.coerce.number().min(0).optional().openapi({ example: 50 }),
  maxPrice: z.coerce.number().min(0).optional().openapi({ example: 150 }),
  minQuantity: z.coerce.number().int().min(0).optional().openapi({ description: 'Use 1 to get only in-stock items', example: 1 }),
  sort: z.enum(['name', 'price', 'quantity']).optional().openapi({ description: 'Field to sort by (default: id order)', example: 'price' }),
  order: z.enum(['asc', 'desc']).default('asc').openapi({ example: 'desc' }),
  page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
  limit: z.coerce.number().int().min(1).max(50).default(10).openapi({ description: 'Items per page (max 50)', example: 10 }),
})

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
})

const listProducts = createRoute({
  method: 'get',
  path: '/api/v1/products',
  tags: ['Products'],
  summary: 'List products with filters, sorting and pagination',
  request: { query: ProductFilters },
  responses: { 200: json(ProductPage, 'One page of matching products') },
})

const getProduct = createRoute({
  method: 'get',
  path: '/api/v1/product/{id}',
  tags: ['Products'],
  summary: 'Get one product by id',
  request: {
    params: z.object({ id: z.coerce.number().int().openapi({ param: { name: 'id', in: 'path' }, example: 1 }) }),
    query: Delay,
  },
  responses: {
    200: json(Product, 'The product'),
    404: json(ErrorBody, 'Product not found'),
  },
})

const listCategories = createRoute({
  method: 'get',
  path: '/api/v1/categories',
  tags: ['Categories'],
  summary: 'List all categories',
  request: { query: Delay },
  responses: { 200: json(z.array(Category), 'All categories') },
})

export const app = new OpenAPIHono()

app.use('*', cors())
// Root is relative to cwd: run from the repo root (npm start does).
app.use('/images/*', serveStatic({ root: './public' }))

// Runs before route validation, so it clamps here; out-of-range values still get a 400 from the schema.
app.use('/api/*', async (c, next) => {
  const ms = Math.min(Number(c.req.query('delay')) || 0, MAX_DELAY)
  if (ms > 0) await new Promise((r) => setTimeout(r, ms))
  await next()
})

app.openapi(listProducts, (c) => {
  const { name, category, minPrice, maxPrice, minQuantity, sort, order, page, limit } = c.req.valid('query')
  const result = products.filter(
    (p) =>
      (!name || p.name.toLowerCase().includes(name.toLowerCase())) &&
      (!category || p.category === category.toLowerCase()) &&
      (minPrice === undefined || p.price >= minPrice) &&
      (maxPrice === undefined || p.price <= maxPrice) &&
      (minQuantity === undefined || p.quantity >= minQuantity),
  )
  const dir = order === 'desc' ? -1 : 1
  if (sort) result.sort((a, b) => dir * (sort === 'name' ? a.name.localeCompare(b.name) : a[sort] - b[sort]))
  const start = (page - 1) * limit
  return c.json(
    { data: result.slice(start, start + limit), total: result.length, page, limit, totalPages: Math.ceil(result.length / limit) },
    200,
  )
})

app.openapi(getProduct, (c) => {
  const product = products.find((p) => p.id === c.req.valid('param').id)
  return product ? c.json(product, 200) : c.json({ error: 'Product not found' }, 404)
})

app.openapi(listCategories, (c) => c.json(categories, 200))

app.doc('/openapi.json', {
  openapi: '3.0.0',
  info: { title: 'Nike Mock E-commerce API', version: '1.0.0', description: 'Read-only mock store API for practising frontend data fetching.' },
})
app.get('/docs', swaggerUI({ url: '/openapi.json' }))
app.get('/', (c) => c.redirect('/docs'))
