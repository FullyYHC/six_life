const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
exports.main = async (event, context) => {
  const { action } = event
  const db = cloud.database()
  const ctx = cloud.getWXContext()
  if (action === 'create') {
    const doc = Object.assign({}, event, { _openid: ctx.OPENID, createdAt: Date.now() })
    delete doc.action
    try {
      try { await db.createCollection('requests') } catch (e) {}
      const r = await db.collection('requests').add({ data: doc })
      return { ok: true, id: r._id, openid: ctx.OPENID }
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) }
    }
  }
  if (action === 'update') {
    try {
      const { id, patch } = event
      const doc = await db.collection('requests').doc(String(id)).get()
      if (!doc || !doc.data) return { ok: false, error: 'not_found' }
      if (doc.data._openid !== ctx.OPENID) return { ok: false, error: 'forbidden' }
      await db.collection('requests').doc(String(id)).update({ data: patch })
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) }
    }
  }
  if (action === 'remove') {
    try {
      const { id } = event
      const doc = await db.collection('requests').doc(String(id)).get()
      if (!doc || !doc.data) return { ok: false, error: 'not_found' }
      if (doc.data._openid !== ctx.OPENID) return { ok: false, error: 'forbidden' }
      await db.collection('requests').doc(String(id)).remove()
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e && e.message || e) }
    }
  }
  if (action === 'list') {
    try {
      const q = {}
      if (event.category) q.category = event.category
      if (event.mine) q._openid = ctx.OPENID
      try { await db.createCollection('requests') } catch (e) {}
      let r = await db.collection('requests').where(q).orderBy('createdAt', 'desc').limit(20).get()
      let items = r && r.data ? r.data : []
      if (!items.length) {
        r = await db.collection('requests').where(q).limit(20).get()
        items = r && r.data ? r.data : []
      }
      return { items }
    } catch (e) {
      return { items: [], error: String(e && e.message || e) }
    }
  }
  return { ok: true }
}
