const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateInviteCode() {
  let code = ''
  for (let i = 0; i < 6; i += 1) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)]
  }
  return code
}

function normalizeInviteCode(input) {
  return String(input || '')
    .replace(/[\s-]+/g, '')
    .toUpperCase()
}

function mapHousehold(doc) {
  return {
    id: doc._id,
    name: doc.name,
    inviteCode: doc.inviteCode,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
  }
}

function mapMember(doc) {
  return {
    id: doc._id,
    openId: doc.openId,
    householdId: doc.householdId,
    nickname: doc.nickname,
    avatarFileId: doc.avatarFileId || undefined,
    joinedAt: doc.joinedAt,
  }
}

async function getMemberByOpenId(openId) {
  const res = await db.collection('members').where({ openId }).limit(1).get()
  return res.data[0] || null
}

async function loadHouseholdContext(openId) {
  const memberDoc = await getMemberByOpenId(openId)
  if (!memberDoc) {
    return { household: null, member: null, members: [] }
  }

  const [householdRes, membersRes] = await Promise.all([
    db.collection('households').doc(memberDoc.householdId).get(),
    db.collection('members').where({ householdId: memberDoc.householdId }).get(),
  ])

  return {
    household: mapHousehold(householdRes.data),
    member: mapMember(memberDoc),
    members: membersRes.data.map(mapMember),
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) {
    return { ok: false, error: '无法识别微信身份，请重新进入小程序' }
  }

  const action = event && event.action

  if (action === 'getCurrent') {
    const context = await loadHouseholdContext(OPENID)
    return { ok: true, data: context }
  }

  if (action === 'create') {
    const existing = await getMemberByOpenId(OPENID)
    if (existing) {
      return { ok: false, error: '你已加入家庭，请先退出当前家庭' }
    }

    const name = String((event && event.name) || '').trim() || '我家厨房'
    const nickname = String((event && event.nickname) || '').trim() || '家人'
    const now = Date.now()
    const inviteCode = generateInviteCode()

    const householdRes = await db.collection('households').add({
      data: {
        name,
        inviteCode,
        createdBy: OPENID,
        createdAt: now,
      },
    })

    await db.collection('members').add({
      data: {
        openId: OPENID,
        householdId: householdRes._id,
        nickname,
        joinedAt: now,
      },
    })

    const context = await loadHouseholdContext(OPENID)
    return { ok: true, data: context }
  }

  if (action === 'join') {
    const existing = await getMemberByOpenId(OPENID)
    if (existing) {
      return { ok: false, error: '你已加入家庭，请先退出当前家庭' }
    }

    const inviteCode = normalizeInviteCode(event && event.inviteCode)
    if (inviteCode.length !== 6) {
      return { ok: false, error: '请输入 6 位家庭邀请码' }
    }

    const targetRes = await db.collection('households').where({ inviteCode }).limit(1).get()
    const targetHousehold = targetRes.data[0]
    if (!targetHousehold) {
      return { ok: false, error: '未找到对应家庭，请核对邀请码' }
    }

    const nickname = String((event && event.nickname) || '').trim() || '家人'
    await db.collection('members').add({
      data: {
        openId: OPENID,
        householdId: targetHousehold._id,
        nickname,
        joinedAt: Date.now(),
      },
    })

    const context = await loadHouseholdContext(OPENID)
    return { ok: true, data: context }
  }

  if (action === 'leave') {
    const existing = await getMemberByOpenId(OPENID)
    if (!existing) {
      return { ok: true, data: { household: null, member: null, members: [] } }
    }

    await db.collection('members').doc(existing._id).remove()
    return { ok: true, data: { household: null, member: null, members: [] } }
  }

  return { ok: false, error: `未知操作: ${String(action)}` }
}
