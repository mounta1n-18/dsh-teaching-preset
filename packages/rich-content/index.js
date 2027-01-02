/**
 * 富内容呈现框架 Host 半边。
 *
 * 提供：
 *  - 一段简短的会话区富内容说明（模型据此书写围栏块）；
 *  - web_image_search 工具：联网搜索图片，宿主端验证并缓存后返回同源可显示地址；
 *  - /dsh-rich-content/image 图片代理路由与 /dsh-rich-content/health 健康路由。
 * 围栏本身的渲染全部在 client.js（conversation.chat.markdown.fence）。
 */
import { createHash } from 'node:crypto'
import { promises as fsp } from 'node:fs'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const inject = ['systemPrompt']

export const PLUGIN_NAME = 'dsh-teaching-preset/rich-content'
export const PLUGIN_VERSION = '0.5.4'
export const FENCE_LANGS = ['pills', 'ptable', 'otable', 'hero', 'callout', 'knowledge', 'svg', 'img', 'gallery']

export const GUIDE = [
  '## 富内容呈现（DSH 内置）',
  '富内容是 DSH 会话的原生回答格式，与内置工具同级，在所有预设与模式中都可用；不是外部插件，不因预设或任务类型而失效。',
  '**默认汇报规则（必须遵守）**：讲解、分析、对比、计划、进度或成本报告、排障、选型、汇总等实质回答，默认以富内容组件作为主呈现，不能停在“普通段落 + GFM 表格 + 末尾一个 callout”。先定主呈现：指标/账单用 rich-ui 的 stat，多列对比或数据集用 table，趋势用 chart，流程/架构用 diagram/layers/timeline，步骤/验收用 checklist/timeline，实体/选型用 entity-list/entity-ref，知识卡用 knowledge/kcard，示意图用 svg。',
  '**组合而非堆砌**：回答有结论、证据与行动等多个维度时，至少组合 2 类互补组件（如 text/card 给结论、stat 给关键数字、table 给对比、callout 给风险或下一步）；不要重复同一份数据。短寒暄、单一事实、纯确认或用户明确要求纯 Markdown 才以普通文本为主。',
  '**精简例外**：GFM 只用于行内强调或极小的辅助表（**加粗**、### 加大、~~减淡~~、*减小*、## 加粗&加大、# 加粗&更大）；主对比、主数据表、主报告不再以 GFM 表格或一段纯文字替代，直接使用对应富组件。彩色只标注分类、状态或重点，克制点睛。',
  '- ```rich-ui：结构化主报告、图表、表格、卡片布局、输入控件与交互、实体集合的首选（字段与动作见 Rich UI 说明）；替代普通 GFM 主表格与纯文本报告。',
  '- ```pills：小号注释/标签，明显小于正文。一行一个 `[blue] 文本` 或 JSON [{"text":"…","tone":"green"}]。8 色：blue/cyan/green/amber/red/purple/pink/gray；不要用药丸拼表格。',
  '- ```ptable / ```otable：兼容旧版围栏，仅渲染普通无框表格；新回答不把它们或 GFM 表用作主表格。',
  '- ```hero：{"eyebrow":"…","title":"…","subtitle":"可选","points":[{"text":"…","tone":"blue"}]}（开场结论，大标题+重点）。',
  '- ```callout：{"tone":"amber","title":"…","body":"…","bullets":["…"]}（提醒、易错点、直觉）。',
  '- ```knowledge：{"title":"…","cards":[{"title":"…","subtitle":"可选","tone":"blue","body":"…","sections":[{"title":"…","body":"…","bullets":["…"],"formula":"…"}],"pills":["…"],"footer":"…"}]}（多彩知识卡）。',
  '- ```svg：直接写带 viewBox 的完整 SVG，或 JSON {"svg":"<svg …>","title":"…","caption":"…","pills":[{"text":"…","tone":"blue"}]}；浅底深字、明确色块，禁止 script/foreignObject/外链事件。用于示意图、坐标图、流程图。',
  '- ```img：{"url":"https://…","alt":"…","caption":"…","source":"https://…"}；```gallery：{"title":"…","images":[{"url":"…","caption":"…"}]}。只放真实 http(s) 图并注明来源。',
  '- LaTeX 硬规则：所有数学公式都必须用 $...$（行内）或 $$...$$（独立）包裹，正文、表格、卡片、callout、标题、加粗文字一律如此；严禁裸公式或 Unicode 假 LaTeX（例如没有 $ 的 e^{jω}、ω=π、Σ_{n=0}^{N−1}）。写进 JSON 字符串时 LaTeX 反斜杠要双写（JSON 源：`$e^{j\\\\omega n}$`）；希腊字母、Unicode 运算符可以直接放在 $...$ 内，渲染器会自动转成 TeX。',
  '配图：概念直观化、实物装置、地图、人物/历史图、流程示意等需要时，主动调用 web_image_search 取真实 URL，优先用 rich-ui 的 image / image-group 或 ```img/```gallery 带说明与来源展示；不要只贴一张裸 Markdown 图片，没有合适图片就改用 svg 自绘，不编造 URL。',
].join('\n')

function sendJson(res, status, value) {
  if (!res || res.writableEnded) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(value))
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function fromCodePoint(n, raw) {
  try {
    if (!Number.isFinite(n) || n < 0 || n > 0x10ffff) return raw
    return String.fromCodePoint(n)
  } catch (e) {
    return raw
  }
}
/** 解码 HTML 实体（命名实体 + 十进制/十六进制数字实体），用于解析 Bing 返回的 m 属性与标题。 */
export function decodeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&#x([0-9a-f]+);/gi, (raw, hex) => fromCodePoint(parseInt(hex, 16), raw))
    .replace(/&#(\d+);/g, (raw, dec) => fromCodePoint(Number(dec), raw))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/gi, (_, name) => NAMED_ENTITIES[name.toLowerCase()])
}

function cleanText(s) {
  return decodeHtml(String(s == null ? '' : s))
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 归一化图片 URL：去掉 JSON/HTML 转义，修正协议相对地址，只接受 http/https。 */
export function cleanUrl(u) {
  let s = String(u == null ? '' : u).trim()
  s = s.replace(/\\\//g, '/').replace(/\\u002f/gi, '/').replace(/\\u0026/gi, '&')
  s = decodeHtml(s)
  s = s.replace(/^\/\//, 'https://')
  return s.trim()
}

export function isHttp(u) {
  return /^https?:\/\//i.test(String(u || ''))
}

function normalizeCount(count, max) {
  const n = Number(count)
  if (!Number.isFinite(n)) return Math.min(6, max)
  return Math.max(1, Math.min(max, Math.floor(n)))
}

/**
 * 从 Bing 图片异步接口的 HTML 中提取图片。
 * 首选解析每个结果的 m 属性（HTML 实体解码后是 JSON）；若页面结构变化，
 * 退回在解码后的 HTML 中按 "murl" / "turl" / "t" / "purl" 键取值。
 * 纯函数，便于离线测试。
 */
export function parseBingHtml(html, count = 6) {
  const limit = normalizeCount(count, 35)
  const raw = String(html || '')
  const out = []
  const seen = new Set()

  const pushObj = (obj) => {
    if (!obj || typeof obj !== 'object' || out.length >= limit) return false
    const url = cleanUrl(obj.murl || obj.url)
    if (!isHttp(url) || seen.has(url)) return false
    seen.add(url)
    const thumb = cleanUrl(obj.turl || obj.thumbnail)
    const source = cleanUrl(obj.purl || obj.source)
    out.push({
      url,
      thumbnail: isHttp(thumb) ? thumb : '',
      title: cleanText(obj.t || obj.title || ''),
      source: isHttp(source) ? source : '',
    })
    return true
  }

  // 1) 现行结构：<a class="iusc" m="{&quot;purl&quot;:...,&quot;murl&quot;:...}">
  const attrRe = /\bm="([^"]*)"/g
  let m
  while ((m = attrRe.exec(raw)) && out.length < limit) {
    const attr = m[1]
    if (!attr || attr.indexOf('murl') === -1) continue
    try {
      pushObj(JSON.parse(decodeHtml(attr)))
    } catch (e) {
      // 单条 m 属性损坏时跳过，下面统一走正则兜底
    }
  }

  // 2) 兜底：解码整页后按 murl 定位。优先匹配包含 murl 的扁平 JSON 对象，
  //    避免邻近结果的 purl/t 串到当前条目；对象被截断时再退回邻近片段取值。
  if (out.length < limit) {
    const decoded = decodeHtml(raw)
    const field = (chunk, name) => {
      const fm = new RegExp('"' + name + '"\\s*:\\s*"(.*?)"').exec(chunk)
      return fm ? fm[1] : ''
    }
    const objRe = /\{[^{}]*"murl"\s*:\s*"[^"]*"[^{}]*\}/g
    let om
    while ((om = objRe.exec(decoded)) && out.length < limit) {
      const chunk = om[0]
      let obj = null
      try { obj = JSON.parse(chunk) } catch (e) {}
      if (obj) {
        pushObj(obj)
      } else {
        pushObj({
          murl: field(chunk, 'murl'),
          turl: field(chunk, 'turl'),
          t: field(chunk, 't'),
          purl: field(chunk, 'purl'),
        })
      }
    }
    if (out.length < limit) {
      const re = /"murl"\s*:\s*"(.*?)"/g
      while ((m = re.exec(decoded)) && out.length < limit) {
        const around = decoded.slice(Math.max(0, m.index - 700), m.index + 1200)
        pushObj({
          murl: m[1],
          turl: field(around, 'turl'),
          t: field(around, 't'),
          purl: field(around, 'purl'),
        })
      }
    }
  }

  return out.slice(0, limit)
}

function userAgent() {
  return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
}

export async function searchBing(q, count = 6, fetchImpl = fetch) {
  const limit = normalizeCount(count, 35)
  const url = 'https://www.bing.com/images/async?q=' + encodeURIComponent(q) + '&first=0&count=' + limit + '&adlt=strict&mkt=zh-CN'
  const res = await fetchImpl(url, {
    signal: AbortSignal.timeout(12000),
    headers: {
      'user-agent': userAgent(),
      'accept-language': 'zh-CN,zh;q=0.9,en;q=0.7',
      accept: 'text/html,application/xhtml+xml',
    },
  })
  if (!res.ok) throw new Error('bing status ' + res.status)
  const html = await res.text()
  return parseBingHtml(html, limit)
}

export async function searchCommons(q, count = 6, fetchImpl = fetch) {
  const limit = normalizeCount(count, 20)
  const api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=' + limit + '&gsrsearch=' + encodeURIComponent(q) + '&prop=imageinfo&iiprop=url&iiurlwidth=1200'
  const res = await fetchImpl(api, {
    signal: AbortSignal.timeout(12000),
    headers: { 'user-agent': 'dsh-teaching-preset/0.5.4 (image search fallback)' },
  })
  if (!res.ok) throw new Error('commons status ' + res.status)
  const data = await res.json()
  const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : []
  pages.sort((a, b) => (a && a.index ? a.index : 0) - (b && b.index ? b.index : 0))
  return pages.map((p) => {
    const info = (p && p.imageinfo && p.imageinfo[0]) || {}
    return {
      url: info.thumburl || info.url || '',
      thumbnail: info.thumburl || '',
      title: String((p && p.title) || '').replace(/^File:/i, ''),
      source: info.descriptionurl || '',
    }
  }).filter((x) => isHttp(x.url)).slice(0, limit)
}

// ---------------------------------------------------------------------------
// 图片代理与本地缓存：第三方原图直链经常 403 / 防盗链 / 过期，浏览器直连会裂图。
// 宿主端抓取（带 Referer/UA）并校验 Content-Type，缓存后由同源路由提供。
// ---------------------------------------------------------------------------
const IMAGE_CACHE_DIR = join(tmpdir(), 'dsh-rich-content-image-cache-v1')
const IMAGE_MAX_BYTES = 15 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/bmp', 'image/x-icon', 'image/vnd.microsoft.icon'])
const imageIndex = new Map()
let imageIndexLoaded = false
let imageIndexSaving = null

function imageIdFor(url) {
  return createHash('sha256').update(String(url)).digest('hex').slice(0, 32)
}
async function loadImageIndex() {
  if (imageIndexLoaded) return
  imageIndexLoaded = true
  try {
    const raw = JSON.parse(await fsp.readFile(join(IMAGE_CACHE_DIR, 'index.json'), 'utf8'))
    if (raw && Array.isArray(raw.items)) for (const it of raw.items) if (it && it.id && it.url) imageIndex.set(it.id, it)
  } catch {}
}
function saveImageIndex() {
  if (imageIndexSaving) return imageIndexSaving
  imageIndexSaving = (async () => {
    try {
      await fsp.mkdir(IMAGE_CACHE_DIR, { recursive: true })
      const items = [...imageIndex.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).slice(0, 300)
      const cutoff = Date.now() - 14 * 24 * 3600 * 1000
      for (const [id, it] of imageIndex) if (!items.includes(it) || (it.savedAt || 0) < cutoff) { imageIndex.delete(id); try { await fsp.unlink(join(IMAGE_CACHE_DIR, id + '.bin')) } catch {} }
      await fsp.writeFile(join(IMAGE_CACHE_DIR, 'index.json'), JSON.stringify({ items }), 'utf8')
    } catch {} finally { imageIndexSaving = null }
  })()
  return imageIndexSaving
}
function proxyUrl(id) { return '/dsh-rich-content/image?id=' + encodeURIComponent(id) }

function isPrivateAddress(addr) {
  const ip = String(addr || '').toLowerCase()
  if (!ip) return true
  if (isIP(ip) === 4) {
    const p = ip.split('.').map(Number)
    return p[0] === 0 || p[0] === 10 || p[0] === 127 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224
  }
  if (isIP(ip) === 6) {
    const low = ip.toLowerCase()
    if (low === '::1' || low === '::') return true
    // IPv4-mapped literals are normalized by WHATWG URL to hex (e.g. ::ffff:7f00:1), so reject the whole mapped prefix.
    if (low.startsWith('::ffff:')) return true
    if (/^f[cd]/.test(low) || /^fe[89ab]/.test(low) || /^ff/.test(low)) return true
    return false
  }
  return false
}
async function assertPublicHttpUrl(raw) {
  let u
  try { u = new URL(String(raw)) } catch { throw new Error('invalid url') }
  if (!/^https?:$/.test(u.protocol)) throw new Error('only http/https')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  if (/^localhost$/i.test(host) || /\.localhost$/i.test(host) || /\.local$/i.test(host)) throw new Error('private host blocked')
  if (isIP(host)) { if (isPrivateAddress(host)) throw new Error('private host blocked'); return u }
  const addrs = await lookup(host, { all: true })
  if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new Error('private host blocked')
  return u
}

async function fetchImageBuffer(rawUrl, fetchImpl = fetch, referer = '') {
  let current = await assertPublicHttpUrl(rawUrl)
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetchImpl(current.href, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: {
        'user-agent': userAgent(),
        'accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.7',
        ...(referer ? { referer } : {}),
      },
    })
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location')
      if (!loc) throw new Error('redirect without location')
      current = await assertPublicHttpUrl(new URL(loc, current).href)
      continue
    }
    if (!res.ok) throw new Error('image status ' + res.status)
    const type = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    // 某些图床回 application/octet-stream；若 URL 扩展名像图片则按字节魔数猜类型，否则拒绝。
    let mime = type
    if (!mime.startsWith('image/')) mime = ''
    if (mime === 'image/svg+xml') throw new Error('unsupported image/svg+xml')
    const len = Number(res.headers.get('content-length') || 0)
    if (len && len > IMAGE_MAX_BYTES) throw new Error('image too large')
    const chunks = []
    let total = 0
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        total += value.byteLength
        if (total > IMAGE_MAX_BYTES) { try { await reader.cancel() } catch {} throw new Error('image too large') }
        chunks.push(Buffer.from(value))
      }
    } else {
      const buf = Buffer.from(await res.arrayBuffer())
      total = buf.length; if (total > IMAGE_MAX_BYTES) throw new Error('image too large'); chunks.push(buf)
    }
    const buf = Buffer.concat(chunks)
    if (!buf.length) throw new Error('empty image')
    if (!ALLOWED_IMAGE_TYPES.has(mime)) mime = sniffImageMime(buf) || ''
    if (!ALLOWED_IMAGE_TYPES.has(mime)) throw new Error('not an image: ' + (type || 'unknown'))
    return { buffer: buf, mime }
  }
  throw new Error('too many redirects')
}
function sniffImageMime(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png'
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (buf.length >= 6 && buf.toString('ascii', 0, 3) === 'GIF') return 'image/gif'
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  if (buf.length >= 2 && buf[0] === 0x42 && buf[1] === 0x4d) return 'image/bmp'
  return ''
}

/** 下载并缓存一张图片，返回 {id, proxyUrl, mime, bytes}。 */
export async function cacheImage(rawUrl, meta = {}, fetchImpl = fetch) {
  await loadImageIndex()
  const url = cleanUrl(rawUrl)
  if (!isHttp(url)) throw new Error('invalid image url')
  const id = imageIdFor(url)
  const existing = imageIndex.get(id)
  if (existing) {
    try {
      const stat = await fsp.stat(join(IMAGE_CACHE_DIR, id + '.bin'))
      if (stat.size > 0) return { id, proxyUrl: proxyUrl(id), mime: existing.mime || 'image/png', bytes: stat.size }
    } catch {}
  }
  const got = await fetchImageBuffer(url, fetchImpl, isHttp(meta.source) ? meta.source : '')
  await fsp.mkdir(IMAGE_CACHE_DIR, { recursive: true })
  await fsp.writeFile(join(IMAGE_CACHE_DIR, id + '.bin'), got.buffer)
  imageIndex.set(id, { id, url, mime: got.mime, title: String(meta.title || '').slice(0, 300), source: isHttp(meta.source) ? meta.source : '', savedAt: Date.now() })
  // 不阻塞搜索结果；失败也无妨，下次可重新抓取。
  void saveImageIndex()
  return { id, proxyUrl: proxyUrl(id), mime: got.mime, bytes: got.buffer.length }
}

/** 读取缓存图片；若索引有记录但文件丢失则按原 URL 重新抓取。 */
export async function getCachedImage(id, fetchImpl = fetch) {
  await loadImageIndex()
  if (!/^[a-f0-9]{16,64}$/.test(String(id || ''))) return null
  const meta = imageIndex.get(id)
  if (!meta) return null
  try {
    const buffer = await fsp.readFile(join(IMAGE_CACHE_DIR, id + '.bin'))
    if (buffer.length) return { buffer, mime: meta.mime || 'image/png' }
  } catch {}
  try {
    const got = await fetchImageBuffer(meta.url, fetchImpl, isHttp(meta.source) ? meta.source : '')
    await fsp.mkdir(IMAGE_CACHE_DIR, { recursive: true })
    await fsp.writeFile(join(IMAGE_CACHE_DIR, id + '.bin'), got.buffer)
    meta.mime = got.mime
    return { buffer: got.buffer, mime: got.mime }
  } catch { return null }
}

/** 任意公网图片 URL 的同源代理（DB 直链兜底）。带私网地址校验。 */
export async function proxyFetchImage(rawUrl, fetchImpl = fetch) {
  return fetchImageBuffer(rawUrl, fetchImpl)
}

/** 搜索并逐张验证可显示性；原图失败自动回退缩略图，全失败时再试 Commons。 */
export async function searchDisplayableImages(q, count = 6, fetchImpl = fetch) {
  const limit = normalizeCount(count, 12)
  const tried = new Set()
  const errors = []
  const tryList = async (list, engine) => {
    const out = []
    for (const it of list) {
      if (out.length >= limit) break
      if (!it || tried.has(it.url)) continue
      tried.add(it.url)
      let cached = null
      try { cached = await cacheImage(it.url, it, fetchImpl) }
      catch (e) { errors.push(String(e && e.message ? e.message : e)) }
      if (!cached && it.thumbnail && isHttp(it.thumbnail) && !tried.has(it.thumbnail)) {
        tried.add(it.thumbnail)
        try { cached = await cacheImage(it.thumbnail, it, fetchImpl) } catch (e) { errors.push(String(e && e.message ? e.message : e)) }
      }
      if (cached) out.push({ ...it, url: cached.proxyUrl, thumbnail: cached.proxyUrl, mime: cached.mime, original: it.url, engine })
    }
    return out
  }
  let images = []
  let engine = ''
  try { const bing = await searchBing(q, limit, fetchImpl); images = await tryList(bing, 'bing'); if (images.length) engine = 'bing' } catch (e) { errors.push('bing: ' + (e && e.message ? e.message : e)) }
  if (!images.length) {
    try { const commons = await searchCommons(q, limit, fetchImpl); images = await tryList(commons, 'wikimedia'); if (images.length) engine = 'wikimedia' } catch (e) { errors.push('commons: ' + (e && e.message ? e.message : e)) }
  }
  if (!images.length) throw new Error('图片搜索没有可显示的图片（' + (errors.slice(-3).join('；') || '无匹配') + '），请换关键词或改用 web_search 找图')
  return { images, engine }
}

/** 先 Bing，无结果或出错时回退 Wikimedia Commons。 */
export async function searchImages(q, count = 6, fetchImpl = fetch) {
  const limit = normalizeCount(count, 12)
  let images = []
  const errors = []
  try {
    images = await searchBing(q, limit, fetchImpl)
  } catch (e) {
    errors.push('bing: ' + (e && e.message ? e.message : e))
  }
  let engine = images.length ? 'bing' : ''
  if (!images.length) {
    try {
      images = await searchCommons(q, limit, fetchImpl)
      if (images.length) engine = 'wikimedia'
    } catch (e) {
      errors.push('commons: ' + (e && e.message ? e.message : e))
    }
  }
  if (!images.length) {
    throw new Error('图片搜索没有结果（' + (errors.join('；') || '无匹配') + '），请换关键词或改用 web_search 找图')
  }
  return { images: images.slice(0, limit), engine }
}

export function apply(ctx) {
  ctx.effect(
    () => ctx.systemPrompt.section({ name: 'rich-content:guide', order: 5200, text: GUIDE }),
    'rich-content: guide',
  )

  ctx.inject(['tools'], (toolCtx) => {
    toolCtx.effect(
      () =>
        toolCtx.tools.register({
          name: 'web_image_search',
          description:
            '联网搜索图片，宿主端逐张验证并缓存可显示的图片，返回同源 url（可直接用于 Markdown 图片 ![](url)、```img 或 ```gallery）、缩略图、标题与来源页 original/source。按需主动调用，无需用户明确要求：教学示意图、实物/装置、历史照片、地图、图表、概念可视化等场景都适合。返回的 url 不要改写为 original。',
          parameters: {
            type: 'object',
            properties: {
              query: { type: 'string', description: '搜索关键词，中文或英文均可' },
              count: { type: 'integer', description: '返回数量，1-12，默认 6' },
            },
            required: ['query'],
            additionalProperties: false,
          },
          output: {
            schema: {
              type: 'object',
              properties: {
                query: { type: 'string' },
                engine: { type: 'string', description: '实际命中的图源：bing 或 wikimedia' },
                images: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      url: { type: 'string', description: '同源可显示地址，直接放入 Markdown 或 img/gallery 围栏' },
                      original: { type: 'string', description: '原图地址（仅作溯源，可能防盗链）' },
                      thumbnail: { type: 'string' },
                      title: { type: 'string' },
                      source: { type: 'string' },
                    },
                    required: ['url'],
                  },
                },
              },
              required: ['query', 'images'],
            },
            render(_args, value) {
              const list = Array.isArray(value && value.images) ? value.images : []
              const lines = list.map((im, i) => {
                return (i + 1) + '. ' + (im.title || '图片') + '\n   url: ' + im.url + (im.source ? '\n   source: ' + im.source : '')
              })
              return [{ type: 'text', text: '搜索「' + value.query + '」得到 ' + list.length + ' 张图：\n' + (lines.join('\n') || '（没有结果，换个关键词试试）') }]
            },
          },
          async execute(args) {
            const q = String((args && args.query) || '').trim()
            if (!q) throw new Error('query 不能为空')
            const count = normalizeCount(args && args.count, 12)
            const found = await searchDisplayableImages(q, count)
            return { query: q, images: found.images, engine: found.engine }
          },
        }),
      'rich-content: web_image_search',
    )
  })

  // 同源图片代理：id=搜索缓存的图片；url=任意公网图片兜底（私网地址会被拒绝）。
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: '/dsh-rich-content/image',
      handler: async (req, res) => {
        try {
          if (!res || res.writableEnded) return
          if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('allow', 'GET, HEAD'); res.end(); return }
          const parsed = new URL(req.url || '/', 'http://localhost')
          const id = parsed.searchParams.get('id') || ''
          const rawUrl = parsed.searchParams.get('url') || ''
          let got = null
          if (id) got = await getCachedImage(id)
          else if (rawUrl) got = await proxyFetchImage(rawUrl)
          if (!got || !got.buffer || !got.buffer.length) { res.statusCode = 404; res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end('image not available'); return }
          res.statusCode = 200
          res.setHeader('content-type', got.mime || 'application/octet-stream')
          res.setHeader('content-length', String(got.buffer.length))
          res.setHeader('cache-control', 'private, max-age=86400, immutable')
          res.setHeader('x-content-type-options', 'nosniff')
          res.setHeader('cross-origin-resource-policy', 'same-origin')
          res.end(req.method === 'HEAD' ? undefined : got.buffer)
        } catch {
          try { if (!res.writableEnded) { res.statusCode = 404; res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end('image not available') } } catch {}
        }
      },
    }), 'rich-content: image proxy route')
  })

  // 供浏览器端探测与调试的健康路由（不依赖可选参数）。
  ctx.inject(['webServer'], (scope) => {
    scope.effect(
      () => scope.webServer.register({
        kind: 'exact',
        path: '/dsh-rich-content/health',
        handler: (_req, res) => sendJson(res, 200, {
          ok: true,
          name: PLUGIN_NAME,
          version: PLUGIN_VERSION,
          tool: 'web_image_search',
          fences: FENCE_LANGS,
        }),
      }),
      'rich-content: health route',
    )
  })
}
