const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
exports.main = async (event, context) => {
  const db = cloud.database()
  const ctx = cloud.getWXContext()
  const { action } = event
  try { await db.createCollection('profiles') } catch (e) {}
  if (action === 'upsert') {
    const input = Object.assign({}, event.profile || {})
    const sanitized = {}
    Object.keys(input).forEach(k => {
      const v = input[k]
      if (v !== undefined && v !== null) sanitized[k] = v
    })
    delete sanitized._id
    delete sanitized._openid
    delete sanitized._createTime
    delete sanitized._updateTime
    // albums 限定为字符串数组
    if (sanitized.albums && !Array.isArray(sanitized.albums)) sanitized.albums = []
    if (Array.isArray(sanitized.albums)) {
      sanitized.albums = sanitized.albums.filter(x => typeof x === 'string')
    }
    if (sanitized.avatarUrl && typeof sanitized.avatarUrl !== 'string') delete sanitized.avatarUrl
    const exist = await db.collection('profiles').where({ _openid: ctx.OPENID }).get()
    if (exist.data && exist.data.length) {
      const id = exist.data[0]._id
      delete sanitized._id
      delete sanitized._openid
      delete sanitized._createTime
      delete sanitized._updateTime
      if (!Object.keys(sanitized).length) return { ok: true, id }
      await db.collection('profiles').doc(String(id)).update({ data: sanitized })
      return { ok: true, id }
    } else {
      const data = Object.assign({}, sanitized, { _openid: ctx.OPENID })
      const r = await db.collection('profiles').add({ data })
      return { ok: true, id: r._id }
    }
  }
  if (action === 'get') {
    const r = await db.collection('profiles').where({ _openid: ctx.OPENID }).get()
    return { ok: true, profile: (r.data && r.data[0]) || null, openid: ctx.OPENID }
  }
  if (action === 'remove') {
    const r = await db.collection('profiles').where({ _openid: ctx.OPENID }).get()
    if (r.data && r.data.length) {
      await db.collection('profiles').doc(String(r.data[0]._id)).remove()
      return { ok: true }
    }
    return { ok: false, error: 'not_found' }
  }
  return { ok: true }
}
