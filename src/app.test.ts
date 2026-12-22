import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app } from './app.js'

const get = async (path: string) => {
  const res = await app.request(path)
  return { status: res.status, body: await res.json() }
}

test('filters combine', async () => {
  const { status, body } = await get('/api/v1/products?name=AIR&category=lifestyle&maxPrice=120&minQuantity=1')
  assert.equal(status, 200)
  assert.deepEqual(body.data.map((p: { name: string }) => p.name), ["Air Force 1 '07"])
})

test('pagination', async () => {
  const { body } = await get('/api/v1/products?limit=5&page=4')
  assert.deepEqual({ ...body, data: body.data.map((p: { id: number }) => p.id) }, { data: [16, 17, 18], total: 18, page: 4, limit: 5, totalPages: 4 })
  assert.equal((await get('/api/v1/products?page=99')).body.data.length, 0)
  assert.equal((await get('/api/v1/products?limit=51')).status, 400)
})

test('sorting', async () => {
  const prices = (await get('/api/v1/products?sort=price&order=desc&limit=50')).body.data.map((p: { price: number }) => p.price)
  assert.deepEqual(prices, [...prices].sort((a, b) => b - a))
  assert.equal((await get('/api/v1/products?sort=name&limit=1')).body.data[0].name, "Air Force 1 '07")
  assert.equal((await get('/api/v1/products?sort=color')).status, 400)
})

test('delay', async () => {
  const t = Date.now()
  await get('/api/v1/categories?delay=300')
  assert.ok(Date.now() - t >= 290)
  assert.equal((await get('/api/v1/categories?delay=-1')).status, 400)
})

test('product by id + 404 + bad query', async () => {
  assert.equal((await get('/api/v1/product/1')).body.name, 'Air Max 90')
  assert.equal((await get('/api/v1/product/999')).status, 404)
  assert.equal((await get('/api/v1/products?minPrice=abc')).status, 400)
})

test('categories and openapi doc', async () => {
  assert.equal((await get('/api/v1/categories')).body.length, 5)
  assert.ok((await get('/openapi.json')).body.paths['/api/v1/product/{id}'])
})

test('every product image is served', async () => {
  for (const p of (await get('/api/v1/products?limit=50')).body.data) {
    const res = await app.request(new URL(p.image).pathname)
    assert.equal(res.status, 200, p.image)
    assert.equal(res.headers.get('content-type'), 'image/jpeg')
  }
})
