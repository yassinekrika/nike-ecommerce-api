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
  assert.deepEqual(body.map((p: { name: string }) => p.name), ["Air Force 1 '07"])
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
