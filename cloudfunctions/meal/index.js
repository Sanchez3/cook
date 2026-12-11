const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function mapMeal(doc) {
  return {
    id: doc._id,
    householdId: doc.householdId,
    title: doc.title,
    status: doc.status || 'open',
    recommendedLimit: doc.recommendedLimit || undefined,
    menuRecipes: Array.isArray(doc.menuRecipes) ? doc.menuRecipes : [],
    orderItems: Array.isArray(doc.orderItems) ? doc.orderItems : [],
    guestNotes: Array.isArray(doc.guestNotes) ? doc.guestNotes : [],
    chefNote: doc.chefNote || undefined,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

async function getMemberByOpenId(openId) {
  const res = await db.collection('members').where({ openId }).limit(1).get()
  return res.data[0] || null
}

async function requireMember(openId) {
  const member = await getMemberByOpenId(openId)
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
    const action = event && event.action

    if (action === 'list') {
      const member = await requireMember(OPENID)
      const res = await db
        .collection('meals')
        .where({ householdId: member.householdId })
        .orderBy('createdAt', 'desc')
        .limit(30)
        .get()
      return { ok: true, data: res.data.map(mapMeal) }
    }

    if (action === 'create') {
      const member = await requireMember(OPENID)
      const payload = (event && event.payload) || {}
      const title = String(payload.title || '').trim() || '家庭聚餐点菜单'
      const menuRecipes = Array.isArray(payload.menuRecipes) ? payload.menuRecipes : []
      if (menuRecipes.length === 0) {
        return { ok: false, error: '请至少选择一道开放给朋友点的菜' }
      }

      const now = Date.now()
      const docData = {
        householdId: member.householdId,
        title,
        status: 'open',
        recommendedLimit: Number(payload.recommendedLimit) > 0 ? Number(payload.recommendedLimit) : 0,
        menuRecipes,
        orderItems: [],
        guestNotes: [],
        chefNote: String(payload.chefNote || '').trim(),
        createdBy: OPENID,
        createdAt: now,
        updatedAt: now,
      }
      const addRes = await db.collection('meals').add({ data: docData })
      return { ok: true, data: mapMeal({ _id: addRes._id, ...docData }) }
    }

    if (action === 'get') {
      const id = String((event && event.id) || '')
      if (!id) {
        return { ok: false, error: '缺少饭局 ID' }
      }
      const res = await db.collection('meals').doc(id).get()
      if (!res.data) {
        return { ok: false, error: '未找到该场饭局' }
      }
      const member = await getMemberByOpenId(OPENID)
      const isChef = Boolean(member && member.householdId === res.data.householdId)
      return {
        ok: true,
        data: {
          session: mapMeal(res.data),
          isChef,
          viewerId: OPENID,
        },
      }
    }

    if (action === 'guestToggleOrder') {
      const id = String((event && event.id) || '')
      const recipeId = String((event && event.recipeId) || '')
      const guestName = String((event && event.guestName) || '').trim() || '好友'

      const res = await db.collection('meals').doc(id).get()
      const doc = res.data
      if (!doc) {
        return { ok: false, error: '未找到该场饭局' }
      }
      if (doc.status !== 'open') {
        return { ok: false, error: '主厨已拍板截单，不能再修改啦' }
      }

      const orderItems = Array.isArray(doc.orderItems) ? doc.orderItems : []
      const existing = orderItems.find((item) => item.recipeId === recipeId)
      let nextItems

      if (!existing) {
        nextItems = [...orderItems, { recipeId, requesters: [{ guestId: OPENID, guestName }] }]
      } else {
        const hasMe = existing.requesters.some((req) => req.guestId === OPENID)
        const nextRequesters = hasMe
          ? existing.requesters.filter((req) => req.guestId !== OPENID)
          : [...existing.requesters, { guestId: OPENID, guestName }]

        if (nextRequesters.length === 0 && !existing.addedByChef) {
          nextItems = orderItems.filter((item) => item.recipeId !== recipeId)
        } else {
          nextItems = orderItems.map((item) =>
            item.recipeId === recipeId
              ? {
                  ...item,
                  requesters: nextRequesters,
                  ...(hasMe ? {} : { removedByChef: false, chefRemovalReason: '' }),
                }
              : item,
          )
        }
      }

      const updatedAt = Date.now()
      await db.collection('meals').doc(id).update({ data: { orderItems: nextItems, updatedAt } })
      return { ok: true, data: mapMeal({ ...doc, orderItems: nextItems, updatedAt }) }
    }

    if (action === 'guestSaveNote') {
      const id = String((event && event.id) || '')
      const guestName = String((event && event.guestName) || '').trim() || '好友'
      const note = String((event && event.note) || '').trim()

      const res = await db.collection('meals').doc(id).get()
      const doc = res.data
      if (!doc) {
        return { ok: false, error: '未找到该场饭局' }
      }
      if (doc.status !== 'open') {
        return { ok: false, error: '主厨已拍板截单' }
      }

      const prevNotes = Array.isArray(doc.guestNotes) ? doc.guestNotes : []
      const now = Date.now()
      const others = prevNotes.filter((item) => item.guestId !== OPENID)
      const nextNotes = note ? [...others, { guestId: OPENID, guestName, note, updatedAt: now }] : others

      await db.collection('meals').doc(id).update({ data: { guestNotes: nextNotes, updatedAt: now } })
      return { ok: true, data: mapMeal({ ...doc, guestNotes: nextNotes, updatedAt: now }) }
    }

    if (action === 'chefUpdate') {
      const member = await requireMember(OPENID)
      const id = String((event && event.id) || '')
      const res = await db.collection('meals').doc(id).get()
      const doc = res.data
      if (!doc || doc.householdId !== member.householdId) {
        return { ok: false, error: '无权修改该场饭局' }
      }

      const patch = {}
      if (Array.isArray(event.orderItems)) {
        patch.orderItems = event.orderItems
      }
      if (event.status === 'open' || event.status === 'locked' || event.status === 'archived') {
        patch.status = event.status
      }
      if (typeof event.chefNote === 'string') {
        patch.chefNote = event.chefNote.trim()
      }
      patch.updatedAt = Date.now()

      await db.collection('meals').doc(id).update({ data: patch })
      return { ok: true, data: mapMeal({ ...doc, ...patch }) }
    }

    return { ok: false, error: `未知操作: ${String(action)}` }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '云端请求失败' }
  }
}
