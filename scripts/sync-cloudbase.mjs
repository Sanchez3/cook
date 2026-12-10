import fs from 'fs'
import path from 'path'

const ROOT_DIR = process.cwd()
const RECIPES_DIR = path.join(ROOT_DIR, 'data', 'recipes')
const CACHE_DIR = path.join(ROOT_DIR, '.cache')

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return
  }
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) {
      continue
    }
    const key = trimmed.slice(0, eqIndex).trim()
    const value = trimmed.slice(eqIndex + 1).trim()
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

async function getCloudBaseApp() {
  loadEnvFile(path.join(ROOT_DIR, '.env.cli'))
  loadEnvFile(path.join(ROOT_DIR, '.env.development'))

  const envId = process.env.CLOUDBASE_ENV_ID || process.env.TARO_APP_CLOUD_ENV
  const secretId = process.env.TENCENT_SECRET_ID
  const secretKey = process.env.TENCENT_SECRET_KEY
  const householdId = process.env.HOUSEHOLD_ID

  if (!envId || !secretId || !secretKey || !householdId) {
    console.error(
      [
        '缺少 CloudBase CLI 同步凭证。请在 .env.cli 中配置：',
        '  CLOUDBASE_ENV_ID=你的云开发环境ID',
        '  TENCENT_SECRET_ID=腾讯云SecretId',
        '  TENCENT_SECRET_KEY=腾讯云SecretKey',
        '  HOUSEHOLD_ID=家庭ID',
      ].join('\n'),
    )
    process.exit(1)
  }

  let cloudbase
  try {
    cloudbase = await import('@cloudbase/node-sdk')
  } catch {
    console.error('请先安装云端同步依赖：pnpm add -D @cloudbase/node-sdk')
    process.exit(1)
  }

  const app = cloudbase.default.init({
    env: envId,
    secretId,
    secretKey,
  })

  return { app, db: app.database(), householdId }
}

async function pullInbox() {
  const { app, db, householdId } = await getCloudBaseApp()
  const res = await db
    .collection('inbox')
    .where({ householdId, status: 'pending' })
    .orderBy('createdAt', 'asc')
    .limit(50)
    .get()

  const items = res.data || []
  fs.mkdirSync(path.join(CACHE_DIR, 'inbox-images'), { recursive: true })

  const enriched = []
  for (const item of items) {
    const localImages = []
    for (const fileId of item.imageFileIds || []) {
      try {
        const dl = await app.downloadFile({ fileID: fileId })
        const fileName = `${item._id}-${localImages.length + 1}.jpg`
        const localPath = path.join(CACHE_DIR, 'inbox-images', fileName)
        fs.writeFileSync(localPath, dl.fileContent)
        localImages.push(localPath)
      } catch {
        localImages.push(fileId)
      }
    }
    enriched.push({
      id: item._id,
      rawText: item.rawText || '',
      note: item.note || '',
      imageFileIds: item.imageFileIds || [],
      localImages,
      createdAt: item.createdAt,
    })
  }

  const outFile = path.join(CACHE_DIR, 'inbox-pending.json')
  fs.writeFileSync(outFile, JSON.stringify(enriched, null, 2), 'utf8')
  console.log(`已拉取 ${enriched.length} 条待整理素材 -> ${outFile}`)
}

async function pushRecipes() {
  const { db, householdId } = await getCloudBaseApp()
  const files = fs
    .readdirSync(RECIPES_DIR)
    .filter((file) => file.endsWith('.json'))
    .sort()

  const now = Date.now()
  let synced = 0

  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(RECIPES_DIR, file), 'utf8'))
    const docId = String(raw.id || '').trim()
    if (!docId || !raw.title) {
      throw new Error(`菜谱文件缺少 id 或 title: ${file}`)
    }

    const docData = {
      householdId,
      title: String(raw.title).trim(),
      coverFileId: raw.coverFileId || '',
      category: raw.category || '',
      appliance: raw.appliance || '',
      cookingParams: raw.cookingParams || null,
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      status: raw.status || 'to_try',
      ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
      steps: Array.isArray(raw.steps) ? raw.steps : [],
      source: raw.sourceRawText
        ? {
            platform: raw.source?.platform || 'other',
            url: raw.source?.url || '',
            rawText: raw.sourceRawText,
          }
        : raw.source || null,
      familyNote: raw.familyNote || '',
      createdBy: 'cli-sync',
      updatedAt: now,
    }

    await db.collection('recipes').doc(docId).set({
      ...docData,
      createdAt: raw.createdAt || now,
    })
    synced += 1

    if (raw.fromCaptureId) {
      await db.collection('inbox').doc(raw.fromCaptureId).update({
        status: 'processed',
        linkedRecipeId: docId,
        processedAt: now,
      })
    }
  }

  console.log(`已幂等同步 ${synced} 道菜谱至 CloudBase recipes 集合（householdId=${householdId}）`)
}

const command = process.argv[2]
if (command === 'pull-inbox') {
  void pullInbox()
} else if (command === 'push-recipes') {
  void pushRecipes()
} else {
  console.error('用法: node scripts/sync-cloudbase.mjs <pull-inbox|push-recipes>')
  process.exit(1)
}
