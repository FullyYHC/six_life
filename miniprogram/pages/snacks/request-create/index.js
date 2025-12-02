const api = require('../../../services/api')
Page({
  data: {
    form: { era: '', region: '', taste: '', craft: '', ingredients: '', budgetMin: 0, budgetMax: 0 }
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ ['form.' + key]: e.detail.value })
  },
  submit() {
    const f = this.data.form
    const payload = {
      category: 'SNACKS',
      era: f.era,
      region: f.region,
      taste: f.taste,
      craft: f.craft,
      ingredients: f.ingredients,
      budgetRange: { min: Number(f.budgetMin) || 0, max: Number(f.budgetMax) || 0 }
    }
    api.requestsCreate(payload).then(res => {
      if (res && (res.id || res.ok)) {
        wx.showToast({ title: '已发布', icon: 'success' })
        wx.navigateBack()
      } else {
        wx.showToast({ title: '发布失败', icon: 'none' })
      }
    }).catch(() => wx.showToast({ title: '发布失败', icon: 'none' }))
  }
})
