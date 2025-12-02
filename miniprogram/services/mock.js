const items = [
  { _id: 's1', title: '京味糕点拼盘', desc: '老北京风味', priceRange: { min: 68, max: 138 }, region: '北京', craft: '手工', flavors: '甜香', ingredients: '面粉 鸡蛋 白砂糖' },
  { _id: 's2', title: '川式辣味零食包', desc: '川渝风味', priceRange: { min: 58, max: 128 }, region: '四川', craft: '自制', flavors: '麻辣', ingredients: '辣椒 花椒 牛肉干' }
]
const reqs = []
let profileDoc = null
function handle(name, data) {
  return new Promise((resolve) => {
    if (name === 'listings' && data.action === 'list') resolve({ items })
    else if (name === 'listings' && data.action === 'get') resolve(items.find(x => x._id === data.id) || items[0])
    else if (name === 'requests' && data.action === 'create') {
      const id = 'r' + Date.now()
      const doc = { _id: id, createdAt: Date.now(), category: data.category, era: data.era, region: data.region, taste: data.taste, craft: data.craft, ingredients: data.ingredients, budgetRange: data.budgetRange }
      reqs.unshift(doc)
      resolve({ id })
    }
    else if (name === 'requests' && data.action === 'list') {
      const list = reqs.filter(r => !data.category || r.category === data.category)
      resolve({ items: list })
    }
    else if (name === 'profiles' && data.action === 'upsert') {
      profileDoc = Object.assign({}, data.profile || {})
      resolve({ ok: true, id: 'mock-profile' })
    }
    else if (name === 'profiles' && data.action === 'get') {
      resolve({ ok: true, profile: profileDoc })
    }
    else if (name === 'profiles' && data.action === 'remove') {
      profileDoc = null
      resolve({ ok: true })
    }
    else if (name === 'proposals' && data.action === 'submit') resolve({ ok: true })
    else if (name === 'orders' && data.action === 'create') resolve({ id: 'order1' })
    else if (name === 'payments' && data.action === 'prepay') resolve({ status: 'escrowed' })
    else resolve({ ok: true })
  })
}
module.exports = { handle }
