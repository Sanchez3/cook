const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function mapRecipe(doc) {
  return {
    id: doc._id,
    householdId: doc.householdId,
    title: doc.title,
    coverFileId: doc.coverFileId || undefined,
    category: doc.category || undefined,
    appliance: doc.appliance || undefined,
    cookingParams: doc.cookingParams || undefined,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    status: doc.status || 'to_try',
    ingredients: Array.isArray(doc.ingredients) ? doc.ingredients : [],
    steps: Array.isArray(doc.steps) ? doc.steps : [],
    source: doc.source || undefined,
    familyNote: doc.familyNote || undefined,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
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
        .collection('recipes')
        .where({ householdId: member.householdId })
        .orderBy('updatedAt', 'desc')
        .limit(100)
        .get()
      return { ok: true, data: res.data.map(mapRecipe) }
    }

    if (action === 'get') {
      const id = String((event && event.id) || '')
      if (!id) {
        return { ok: false, error: '缺少菜谱 ID' }
      }
      const res = await db.collection('recipes').doc(id).get()
      if (!res.data || res.data.householdId !== member.householdId) {
        return { ok: false, error: '未找到该菜谱或无权访问' }
      }
      return { ok: true, data: mapRecipe(res.data) }
    }

    if (action === 'create') {
      const payload = (event && event.payload) || {}
      const title = String(payload.title || '').trim()
      if (!title) {
        return { ok: false, error: '请填写菜名' }
      }

      const now = Date.now()
      const docData = {
        householdId: member.householdId,
        title,
        coverFileId: payload.coverFileId || '',
        category: payload.category || '',
        appliance: payload.appliance || '',
        cookingParams: payload.cookingParams || null,
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        status: payload.status || 'to_try',
        ingredients: Array.isArray(payload.ingredients) ? payload.ingredients : [],
        steps: Array.isArray(payload.steps) ? payload.steps : [],
        source: payload.source || null,
        familyNote: payload.familyNote || '',
        createdBy: OPENID,
        createdAt: now,
        updatedAt: now,
      }

      const addRes = await db.collection('recipes').add({ data: docData })
      return { ok: true, data: mapRecipe({ _id: addRes._id, ...docData }) }
    }

    if (action === 'update') {
      const id = String((event && event.id) || '')
      const payload = (event && event.payload) || {}
      const existingRes = await db.collection('recipes').doc(id).get()
      if (!existingRes.data || existingRes.data.householdId !== member.householdId) {
        return { ok: false, error: '未找到该菜谱或无权修改' }
      }

      const title = String(payload.title || '').trim()
      if (!title) {
        return { ok: false, error: '请填写菜名' }
      }

      const updatedData = {
        title,
        coverFileId: payload.coverFileId || '',
        category: payload.category || '',
        appliance: payload.appliance || '',
        cookingParams: payload.cookingParams || null,
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        status: payload.status || existingRes.data.status || 'to_try',
        ingredients: Array.isArray(payload.ingredients) ? payload.ingredients : [],
        steps: Array.isArray(payload.steps) ? payload.steps : [],
        source: payload.source || null,
        familyNote: payload.familyNote || '',
        updatedAt: Date.now(),
      }

      await db.collection('recipes').doc(id).update({ data: updatedData })
      return { ok: true, data: mapRecipe({ ...existingRes.data, ...updatedData, _id: id }) }
    }

    if (action === 'remove') {
      const id = String((event && event.id) || '')
      const existingRes = await db.collection('recipes').doc(id).get()
      if (!existingRes.data || existingRes.data.householdId !== member.householdId) {
        return { ok: false, error: '未找到该菜谱或无权删除' }
      }

      await db.collection('recipes').doc(id).remove()
      return { ok: true, data: { id } }
    }

    return { ok: false, error: `未知操作: ${String(action)}` }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '云端请求失败' }
  }
}
