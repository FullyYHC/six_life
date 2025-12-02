App({
  onLaunch() {
    if (typeof wx !== 'undefined' && wx.cloud && wx.cloud.init) {
      wx.cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
      this.envId = 'cloud1-5gu1mhlc66c7a245'
    }
  }
})
