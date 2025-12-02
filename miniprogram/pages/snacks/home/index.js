const api = require('../../../services/api')
Page({
  data: { list: [], myRequests: [] },
  onLoad() { this.fetchAll() },
  onShow() { this.fetchAll() },
  fetchAll() {
    api.listingsList('SNACKS').then(res => {
      const arr = res && Array.isArray(res.items) ? res.items : []
      this.setData({ list: arr })
    })
    api.requestsList('SNACKS', true).then(res => {
      const arr = res && Array.isArray(res.items) ? res.items : []
      this.setData({ myRequests: arr })
    })
  },
  toDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/snacks/detail/index?id=' + id })
  },
  toRequest() {
    wx.navigateTo({ url: '/pages/snacks/request-create/index' })
  }
  ,toMyDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/snacks/request-detail/index?id=' + id })
  }
})
