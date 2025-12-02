Page({
  data: {
    modules: [
      { key: 'SNACKS', name: '零食定售', path: '/pages/snacks/home/index' },
      { key: 'SILVER', name: '银发定制服务', path: '/pages/silver/index' },
      { key: 'KITCHEN', name: '美食定制', path: '/pages/kitchen/index' },
      { key: 'VEHICLE', name: '载具保养', path: '/pages/vehicle/index' }
    ],
    snacks: [],
    cloudStatus: '未知',
    cloudEnv: '',
    cloudError: ''
  },
  onLoad() {
    const api = require('../../services/api')
    api.listingsList('SNACKS').then(res => {
      this.setData({ snacks: res.items })
    })
    this.checkCloud()
  },
  checkCloud() {
    const api = require('../../services/api')
    api.cloudHealth().then(h => {
      if (h.ok && h.source === 'cloud') {
        this.setData({ cloudStatus: '云可用', cloudEnv: h.data.env || '', cloudError: '' })
      } else {
        const err = h.error && (h.error.errMsg || h.error.message || JSON.stringify(h.error))
        this.setData({ cloudStatus: '云不可用', cloudEnv: '', cloudError: err || '' })
      }
    })
  },
  toProfile() { wx.navigateTo({ url: '/pages/profile/index' }) },
  toListingsManage() { wx.navigateTo({ url: '/pages/listings/manage/index' }) },
  toModule(e) {
    const path = e.currentTarget.dataset.path
    if (path) wx.navigateTo({ url: path })
  },
  toSnackDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/snacks/detail/index?id=' + id })
  },
  toSnackRequest() {
    wx.navigateTo({ url: '/pages/snacks/request-create/index' })
  }
})
