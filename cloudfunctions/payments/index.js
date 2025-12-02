const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
exports.main = async (event, context) => {
  const { action } = event
  if (action === 'prepay') return { status: 'escrowed' }
  return { ok: true }
}
