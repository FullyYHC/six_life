const api = require('../../services/api')
Page({
  data: { orderId: '', status: '' },
  onLoad() {
    this.setData({ orderId: 'demo-order' })
  },
  prepay() {
    api.paymentsPrepay(this.data.orderId).then(res => {
      this.setData({ status: 'escrowed' })
      wx.showToast({ title: '已托管', icon: 'success' })
    })
  }
})
