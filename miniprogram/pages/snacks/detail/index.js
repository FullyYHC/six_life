const api = require('../../../services/api')
Page({
  data: { item: null },
  onLoad(options) {
    const id = options.id
    api.listingsGet(id).then(res => {
      this.setData({ item: res })
    })
  },
  toChat() {
    wx.navigateTo({ url: '/pages/chat/index' })
  },
  toCheckout() {
    wx.navigateTo({ url: '/pages/checkout/index' })
  }
})
