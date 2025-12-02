const mock = require('./mock')
function callFunction(name, data) {
  return new Promise((resolve) => {
    if (typeof wx !== 'undefined' && wx.cloud && wx.cloud.callFunction) {
      wx.cloud.callFunction({ name, data })
        .then(r => resolve(r.result))
        .catch(err => {
          const code = err && (err.errCode || err.code)
          const msg = (err && (err.errMsg || err.message || '')) + ''
          if (String(code) === '-501000' || msg.indexOf('INVALID_ENV') >= 0 || msg.indexOf('env check invalid') >= 0) {
            mock.handle(name, data).then(resolve)
          } else {
            mock.handle(name, data).then(resolve)
          }
        })
    } else {
      mock.handle(name, data).then(resolve)
    }
  })
}
function listingsList(category) { return callFunction('listings', { action: 'list', category }) }
function listingsGet(id) { return callFunction('listings', { action: 'get', id }) }
function requestsCreate(payload) { return callFunction('requests', { action: 'create', ...payload }) }
function requestsList(category, mine) { return callFunction('requests', { action: 'list', category, mine }) }
function requestsUpdate(id, patch) { return callFunction('requests', { action: 'update', id, patch }) }
function requestsRemove(id) { return callFunction('requests', { action: 'remove', id }) }
function proposalsSubmit(payload) { return callFunction('proposals', { action: 'submit', ...payload }) }
function ordersCreate(proposalId) { return callFunction('orders', { action: 'create', proposalId }) }
function paymentsPrepay(orderId) { return callFunction('payments', { action: 'prepay', orderId }) }
function profilesUpsert(profile) {
  return new Promise((resolve) => {
    if (typeof wx !== 'undefined' && wx.cloud && wx.cloud.callFunction) {
      wx.cloud.callFunction({ name: 'profiles', data: { action: 'upsert', profile } })
        .then(r => resolve(r.result))
        .catch(err => resolve({ ok: false, error: (err && (err.errMsg || err.message)) || 'cloud_unavailable' }))
    } else {
      resolve({ ok: false, error: 'no_cloud' })
    }
  })
}
function profilesGet() {
  return new Promise((resolve) => {
    callFunction('profiles', { action: 'get' }).then(r => {
      if (r && r.profile) resolve(r)
      else {
        // 尝试读取本地 mock，以兼容云不可用但已在编辑页保存的资料
        require('./mock').handle('profiles', { action: 'get' }).then(m => {
          if (m && m.profile) resolve(m)
          else resolve(r || { ok: false })
        })
      }
    }).catch(() => {
      require('./mock').handle('profiles', { action: 'get' }).then(m => resolve(m))
    })
  })
}
function profilesRemove() { return callFunction('profiles', { action: 'remove' }) }
module.exports = { listingsList, listingsGet, requestsCreate, requestsList, requestsUpdate, requestsRemove, proposalsSubmit, ordersCreate, paymentsPrepay, profilesUpsert, profilesGet, profilesRemove }
function cloudHealth() {
  return new Promise((resolve) => {
    if (typeof wx !== 'undefined' && wx.cloud && wx.cloud.callFunction) {
      wx.cloud.callFunction({ name: 'health' })
        .then(r => resolve({ ok: true, source: 'cloud', data: r.result }))
        .catch(err => resolve({ ok: false, source: 'error', error: err }))
    } else {
      resolve({ ok: false, source: 'no_cloud' })
    }
  })
}
module.exports.cloudHealth = cloudHealth
