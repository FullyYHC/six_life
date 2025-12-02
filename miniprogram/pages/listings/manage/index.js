const api = require('../../../services/api')
Page({
  data: { items: [], form: { title:'', desc:'', priceRange:{min:0,max:0}, images:[] } },
  onLoad() { this.refresh() },
  onShow() { this.refresh() },
  refresh() { api.listingsList('SNACKS').then(r => this.setData({ items: r.items||[] })) },
  onInput(e) { const k=e.currentTarget.dataset.key; this.setData({ ['form.'+k]: e.detail.value }) },
  addImage() {
    wx.chooseMedia({ count:3, mediaType:['image'] }).then(res => {
      const ups = res.tempFiles.map(f=>wx.cloud.uploadFile({ cloudPath:'listings/'+Date.now()+'-'+Math.random()+'.jpg', filePath:f.tempFilePath }))
      Promise.all(ups).then(rs=>{
        const urls = rs.map(x=>x.fileID)
        const cur = (this.data.form.images||[]).concat(urls).slice(0,5)
        this.setData({ 'form.images': cur })
      })
    })
  },
  create() {
    const item = this.data.form
    api.listingsList('SNACKS') // noop ensure env
    wx.cloud.callFunction({ name:'listings', data:{ action:'create', category:'SNACKS', item } })
      .then(()=>{ wx.showToast({ title:'已上架', icon:'success' }); this.refresh() })
      .catch(()=>wx.showToast({ title:'失败', icon:'none' }))
  }
})
