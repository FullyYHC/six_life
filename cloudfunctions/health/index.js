const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-5gu1mhlc66c7a245' })
exports.main = async (event, context) => {
  const ctx = cloud.getWXContext()
  return { ok: true, env: ctx.ENV, envType: ctx.ENV_TYPE }
}
