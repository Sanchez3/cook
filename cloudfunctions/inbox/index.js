const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function mapCapture(doc) {
  return {
    id: doc._id,
    householdId: doc.householdId,
    rawText: doc.rawText || '',
    imageFileIds: Array.isArray(doc.imageFileIds) ? doc.imageFileIds : [],
    note: doc.note || undefined,
    status: doc.status || 'pending',
    linkedRecipeId: doc.linkedRecipeId || undefined,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    processedAt: doc.processedAt || undefined,
  }
}

async function requireMember(openId) {
  const res = await db.collection('members').where({ openId }).limit(1).get()
  const member = res.data[0]
  if (!member) {
    throw new Error('请先创建或加入家庭空间')
  }
  return member
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) {
    return { ok: false, error: '无法识别微信身份，请重新进入小程序' }
  }

  try {
    const member = await requireMember(OPENID)
    const action = event && event.action

    if (action === 'list') {
      const res = await db
        .collection('inbox')
        .where({ householdId: member.householdId })
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get()
      return { ok: true, data: res.data.map(mapCapture) }
    }

    if (action === 'create') {
      const payload = (event && event.payload) || {}
      const rawText = String(payload.rawText || '').trim()
      const imageFileIds = Array.isArray(payload.imageFileIds) ? payload.imageFileIds : []
      if (!rawText && imageFileIds.length === 0) {
        return { ok: false, error: '请粘贴菜谱文字/口令，或上传至少一张截图' }
      }

      const now = Date.now()
      const docData = {
        householdId: member.householdId,
        rawText,
        imageFileIds,
        note: String(payload.note || '').trim(),
        status: 'pending',
        linkedRecipeId: '',
        createdBy: OPENID,
        createdAt: now,
        processedAt: 0,
      }

      const addRes = await db.collection('inbox').add({ data: docData })
      return { ok: true, data: mapCapture({ _id: addRes._id, ...docData }) }
    }

    if (action === 'remove') {
      const id = String((event && event.id) || '')
      const existingRes = await db.collection('inbox').doc(id).get()
      if (!existingRes.data || existingRes.data.householdId !== member.householdId) {
        return { ok: false, error: '未找到该条待整理素材或无权删除' }
      }
      await db.collection('inbox').doc(id).remove()
      return { ok: true, data: { id } }
    }

    return { ok: false, error: `未知操作: ${String(action)}` }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '云端请求失败' }
  }
}
