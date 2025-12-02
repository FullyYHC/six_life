const api = require('../../services/api')
Page({
  data: { name: '', verified: false, displayAvatarUrl: '', displayAlbums: [], bio: '', skills: '', sourceLabel: '' },
  onLoad() { this.load() },
  onShow() { this.load() },
  load() {
    api.profilesGet().then(r => {
      let p = r && r.profile ? r.profile : null
      let c = null
      try { c = wx.getStorageSync('profileCache') } catch(e) {}
      if (p && c) p = Object.assign({}, c, p)
      let source = '云'
      if (!p) { p = c || { realName:'访客', verified:false }; source = c ? '缓存' : '无' }
      this.setData({ name: p.realName || '访客', verified: !!p.verified, bio: p.bio || '', skills: p.skills || '' })
      this.resolveImages(p).then(({ avatar, albums }) => {
        this.setData({ displayAvatarUrl: avatar, displayAlbums: albums, sourceLabel: source })
      })
    })
  },
  resolveImages(p) {
    const app = typeof getApp === 'function' ? getApp() : null
    const envId = (app && app.envId) || ''
    const toFileId = (url) => {
      if (!url) return ''
      if (/^cloud:\/\//.test(url) || /^https?:\/\//.test(url)) return url
      const path = String(url).replace(/^\//, '')
      return envId ? `cloud://${envId}/${path}` : path
    }
    const toTemp = (url) => {
      return new Promise((resolve) => {
        if (!url) return resolve('')
        const fidOrUrl = toFileId(url)
        if (/^cloud:\/\//.test(fidOrUrl)) {
          wx.cloud.getTempFileURL({ fileList: [fidOrUrl] }).then(rr => {
            const f = rr && rr.fileList && rr.fileList[0] && rr.fileList[0].tempFileURL
            if (f) return resolve(f)
            // fallback: download to local temp
            wx.cloud.downloadFile({ fileID: fidOrUrl }).then(d => resolve(d.tempFilePath)).catch(() => resolve(''))
          }).catch(() => {
            wx.cloud.downloadFile({ fileID: fidOrUrl }).then(d => resolve(d.tempFilePath)).catch(() => resolve(''))
          })
        } else {
          resolve(fidOrUrl)
        }
      })
    }
    const toTempList = (list) => {
      return new Promise((resolve) => {
        const arr = Array.isArray(list) ? list : []
        const cloud = arr.map(toFileId).filter(u=>/^cloud:\/\//.test(u))
        if (!cloud.length) return resolve(arr.filter(Boolean))
        wx.cloud.getTempFileURL({ fileList: cloud }).then(rr => {
          let tempsMap = {}
          (rr.fileList||[]).forEach(x => { tempsMap[x.fileID] = x.tempFileURL })
          const tasks = arr.map(src => {
            const fid = toFileId(src)
            if (!/^cloud:\/\//.test(fid)) return Promise.resolve(fid)
            const tmp = tempsMap[fid]
            if (tmp) return Promise.resolve(tmp)
            return wx.cloud.downloadFile({ fileID: fid }).then(d => d.tempFilePath).catch(() => '')
          })
          Promise.all(tasks).then(list => resolve(list.filter(Boolean)))
        }).catch(() => {
          const tasks = cloud.map(fid => wx.cloud.downloadFile({ fileID: fid }).then(d => d.tempFilePath).catch(() => ''))
          Promise.all(tasks).then(dl => {
            let i = 0
            const res = arr.map(src => {
              const fid = toFileId(src)
              return /^cloud:\/\//.test(fid) ? (dl[i++] || '') : fid
            }).filter(Boolean)
            resolve(res)
          })
        })
      })
    }
    return Promise.all([toTemp(p.avatarUrl), toTempList(p.albums)]).then(([avatar, albums]) => ({ avatar, albums }))
  },
  toEdit() { wx.navigateTo({ url:'/pages/profile/editor/index' }) }
})
