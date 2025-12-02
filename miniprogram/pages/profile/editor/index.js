const api = require('../../../services/api')
Page({
  data: { form: { realName: '', bio: '', skills: '', avatarUrl: '', albums: [] }, previewAvatarUrl: '', previewAlbums: [] },
  onLoad() { this.load() },
  load() { api.profilesGet().then(r => { if (r && r.profile) { this.setData({ form: r.profile }); this.updatePreview() } }) },
  onInput(e) { const k = e.currentTarget.dataset.key; this.setData({ ['form.'+k]: e.detail.value }) },
  _extractCloudPath(fid) {
    if (!fid || typeof fid !== 'string') return ''
    const m = fid.match(/cloud:\/\/[^/]+\/(.+)$/)
    return m && m[1] ? m[1] : ''
  },
  updatePreview() {
    const toTemp = (url) => new Promise((resolve) => {
      if (!url) return resolve('')
      if (/^cloud:\/\//.test(url)) {
        wx.cloud.getTempFileURL({ fileList: [url] }).then(rr => {
          const f = rr && rr.fileList && rr.fileList[0] && rr.fileList[0].tempFileURL
          if (f) resolve(f); else wx.cloud.downloadFile({ fileID: url }).then(d=>resolve(d.tempFilePath)).catch(()=>resolve(''))
        }).catch(() => wx.cloud.downloadFile({ fileID: url }).then(d=>resolve(d.tempFilePath)).catch(()=>resolve('')))
      } else resolve(url)
    })
    const toTempList = (list) => {
      const arr = Array.isArray(list) ? list : []
      const cloud = arr.filter(u=>/^cloud:\/\//.test(u))
      if (!cloud.length) return Promise.resolve(arr.filter(Boolean))
      return wx.cloud.getTempFileURL({ fileList: cloud }).then(rr => {
        const map = {}; (rr.fileList||[]).forEach(x=>{ map[x.fileID]=x.tempFileURL })
        const tasks = arr.map(u => /^cloud:\/\//.test(u) ? (map[u] ? Promise.resolve(map[u]) : wx.cloud.downloadFile({ fileID:u }).then(d=>d.tempFilePath).catch(()=>'')) : Promise.resolve(u))
        return Promise.all(tasks).then(lst=>lst.filter(Boolean))
      }).catch(() => Promise.all(cloud.map(u=>wx.cloud.downloadFile({ fileID:u }).then(d=>d.tempFilePath).catch(()=>''))).then(dl=>{
        let i=0; return arr.map(u=>/^cloud:\/\//.test(u)?(dl[i++]||''):u).filter(Boolean)
      }))
    }
    Promise.all([toTemp(this.data.form.avatarUrl), toTempList(this.data.form.albums)]).then(([av, al]) => {
      this.setData({ previewAvatarUrl: av, previewAlbums: al })
    })
  },
  chooseAvatar() {
    wx.chooseMedia({ count:1, mediaType:['image'] })
    .then(res => {
      const f = res.tempFiles[0]
      require('../../../services/api').profilesGet().then(r => {
        const openid = (r && r.openid) || ''
        // 若已有云头像，复用其路径进行覆盖，避免重复文件
        let path = this._extractCloudPath(this.data.form.avatarUrl)
        if (!path) path = openid ? ('avatars/'+openid+'.jpg') : ('avatars/'+Date.now()+'.jpg')
        wx.cloud.uploadFile({ cloudPath: path, filePath: f.tempFilePath })
          .then(up => { this.setData({ 'form.avatarUrl': up.fileID }); this.updatePreview() })
          .catch(() => { this.setData({ 'form.avatarUrl': f.tempFilePath }); this.updatePreview(); wx.showToast({ title:'云存储不可用，已本地预览', icon:'none' }) })
      })
    })
    .catch(()=> wx.showToast({ title:'已取消选择', icon:'none' }))
  },
  chooseAlbums() {
    const remain = 5 - (this.data.form.albums||[]).length
    if (remain <= 0) return wx.showToast({ title:'最多5张', icon:'none' })
    wx.chooseMedia({ count: remain, mediaType:['image'] })
    .then(res => {
      require('../../../services/api').profilesGet().then(r => {
        const openid = (r && r.openid) || ''
        const ups = res.tempFiles.map(f => wx.cloud.uploadFile({ cloudPath: (openid ? ('albums/'+openid+'/') : 'albums/') + Date.now()+'-'+Math.random()+'.jpg', filePath: f.tempFilePath }).catch(() => ({ fileID: f.tempFilePath, __local: true })))
        Promise.all(ups).then(list => {
          const urls = list.map(x=>x.fileID)
          const set = new Set(this.data.form.albums||[])
          urls.forEach(u => { if (!set.has(u)) set.add(u) })
          const cur = Array.from(set).slice(0,5)
          this.setData({ 'form.albums': cur }); this.updatePreview()
          if (list.some(x=>x.__local)) wx.showToast({ title:'部分图片仅本地预览', icon:'none' })
        })
      })
    })
    .catch(()=> wx.showToast({ title:'已取消选择', icon:'none' }))
  },
  removeAlbum(e) {
    const idx = e.currentTarget.dataset.idx
    const albums = (this.data.form.albums || []).slice()
    albums.splice(idx, 1)
    this.setData({ 'form.albums': albums }); this.updatePreview()
  },
  save() {
    const payload = JSON.parse(JSON.stringify(this.data.form))
    // 只写入云 FileID，且去重
    const uniq = Array.from(new Set(payload.albums||[]))
    payload.albums = uniq.filter(u => /^cloud:\/\//.test(u))
    if (payload.avatarUrl && !/^cloud:\/\//.test(payload.avatarUrl)) delete payload.avatarUrl
    delete payload._id
    delete payload._openid
    delete payload._createTime
    delete payload._updateTime
    // 与云端对比，删除已移除的云文件
    api.profilesGet().then(prev => {
      const prevAlbums = (prev && prev.profile && prev.profile.albums) ? prev.profile.albums : []
      const currAlbums = payload.albums || []
      const removed = prevAlbums.filter(fid => /^cloud:\/\//.test(fid) && currAlbums.indexOf(fid) === -1)
      const delPromise = removed.length ? wx.cloud.deleteFile({ fileList: removed }).catch(()=>{}) : Promise.resolve()
      delPromise.then(() => {
        api.profilesUpsert(payload).then(r => {
          if (r && r.ok) {
            api.profilesGet().then(g => {
              const p = g && g.profile ? g.profile : this.data.form
              try { wx.setStorageSync('profileCache', p) } catch(e) {}
              wx.showToast({ title:'已保存', icon:'success' })
              wx.navigateBack()
            })
          } else {
            const msg = (r && r.error) ? String(r.error) : '保存失败'
            wx.showToast({ title: msg, icon:'none' })
          }
        }).catch(()=>wx.showToast({ title:'保存失败', icon:'none' }))
      })
    })
  }
})
