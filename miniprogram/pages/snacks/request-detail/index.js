const api = require('../../../services/api')
Page({
  data: { id: '', form: {}, editable: true },
  onLoad(options) {
    const id = options.id || ''
    this.setData({ id })
    this.load()
  },
  load() {
    // 简化：列表接口获取我的需求，前端过滤匹配 id（云端未提供 get）
    api.requestsList('SNACKS', true).then(res => {
      const items = res && res.items ? res.items : []
      const it = items.find(x => x._id === this.data.id) || items[0] || {}
      this.setData({ form: it })
    })
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ ['form.' + key]: e.detail.value })
  },
  save() {
    const id = this.data.form._id || this.data.id
    const patch = {
      era: this.data.form.era,
      region: this.data.form.region,
      taste: this.data.form.taste,
      craft: this.data.form.craft,
      ingredients: this.data.form.ingredients,
      budgetRange: this.data.form.budgetRange
    }
    api.requestsUpdate(id, patch).then(r => {
      if (r && r.ok) {
        wx.showToast({ title: '已保存', icon: 'success' })
        wx.navigateBack()
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' })
      }
    }).catch(() => wx.showToast({ title: '保存失败', icon: 'none' }))
  },
  remove() {
    const id = this.data.form._id || this.data.id
    wx.showModal({ title: '确认', content: '删除该需求？', success: (res) => {
      if (res.confirm) {
        api.requestsRemove(id).then(r => {
          if (r && r.ok) {
            wx.showToast({ title: '已删除', icon: 'success' })
            wx.navigateBack()
          } else {
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }).catch(() => wx.showToast({ title: '删除失败', icon: 'none' }))
      }
    }})
  }
})
