Page({
  data: { input: '', messages: [] },
  onInput(e) { this.setData({ input: e.detail.value }) },
  send() {
    const m = this.data.messages.slice()
    m.push({ text: this.data.input })
    this.setData({ messages: m, input: '' })
  }
})
