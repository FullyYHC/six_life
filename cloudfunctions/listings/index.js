const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
exports.main = async (event, context) => {
  const { action, category, id } = event
  const db = cloud.database()
  const ctx = cloud.getWXContext()
  try { await db.createCollection('listings') } catch (e) {}
  if (action === 'get') {
    try {
      const r = await db.collection('listings').doc(String(id)).get()
      return r.data || null
    } catch (e) {
      return { _id: id, title: '示例', desc: '', priceRange: { min: 0, max: 0 } }
    }
  }
  if (action === 'list') {
    try {
      const q = category ? { category } : {}
      const r = await db.collection('listings').where(q).limit(20).get()
      return { items: r.data || [] }
    } catch (e) {
      return { items: [] }
    }
  }
  if (action === 'create') {
    const data = Object.assign({}, event.item || {}, { providerId: ctx.OPENID, category })
    delete data.action
    const r = await db.collection('listings').add({ data })
    return { ok: true, id: r._id }
  }
  if (action === 'update') {
    const { id, patch } = event
    const doc = await db.collection('listings').doc(String(id)).get()
    if (!doc || !doc.data) return { ok: false, error: 'not_found' }
    if (doc.data.providerId !== ctx.OPENID) return { ok: false, error: 'forbidden' }
    await db.collection('listings').doc(String(id)).update({ data: patch })
    return { ok: true }
  }
  if (action === 'remove') {
    const { id } = event
    const doc = await db.collection('listings').doc(String(id)).get()
    if (!doc || !doc.data) return { ok: false, error: 'not_found' }
    if (doc.data.providerId !== ctx.OPENID) return { ok: false, error: 'forbidden' }
    await db.collection('listings').doc(String(id)).remove()
    return { ok: true }
  }
  return { ok: true }
}
