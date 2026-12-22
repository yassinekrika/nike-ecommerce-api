import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { swaggerUI } from '@hono/swagger-ui'
import { cors } from 'hono/cors'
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
    image: z.string().openapi({ example: 'https://placehold.co/600x600/png?text=Air%20Max%2090' }),
  })
  .openapi('Product')

const ErrorBody = z.object({ error: z.string() }).openapi('Error')

const ProductFilters = z.object({
  name: z.string().optional().openapi({ description: 'Case-insensitive partial match', example: 'air' }),
  category: z.string().optional().openapi({ description: 'Category slug', example: 'running' }),
  minPrice: z.coerce.number().min(0).optional().openapi({ example: 50 }),
  maxPrice: z.coerce.number().min(0).optional().openapi({ example: 150 }),
  minQuantity: z.coerce.number().int().min(0).optional().openapi({ description: 'Use 1 to get only in-stock items', example: 1 }),
})

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
})

const listProducts = createRoute({
  method: 'get',
  path: '/api/v1/products',
  tags: ['Products'],
  summary: 'List products, optionally filtered',
  request: { query: ProductFilters },
  responses: { 200: json(z.array(Product), 'Matching products') },
})

const getProduct = createRoute({
  method: 'get',
  path: '/api/v1/product/{id}',
  tags: ['Products'],
  summary: 'Get one product by id',
  request: {
    params: z.object({ id: z.coerce.number().int().openapi({ param: { name: 'id', in: 'path' }, example: 1 }) }),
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
  responses: { 200: json(z.array(Category), 'All categories') },
})

export const app = new OpenAPIHono()

app.use('*', cors())

app.openapi(listProducts, (c) => {
  const { name, category, minPrice, maxPrice, minQuantity } = c.req.valid('query')
  const result = products.filter(
    (p) =>
      (!name || p.name.toLowerCase().includes(name.toLowerCase())) &&
      (!category || p.category === category.toLowerCase()) &&
      (minPrice === undefined || p.price >= minPrice) &&
      (maxPrice === undefined || p.price <= maxPrice) &&
      (minQuantity === undefined || p.quantity >= minQuantity),
  )
  return c.json(result, 200)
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
