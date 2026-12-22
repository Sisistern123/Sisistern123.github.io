// Makes a public demo copy of ML Map / Lecture Graph data: keeps the general content
// (concept boxes, explanations, key points, tags, glossary, lecture outline) and removes
// everything that comes from non-public course material: slide / exercise / solution /
// exam / notebook links, old-exam questions and the exercise & exam catalog.
//
//   node _tools/sanitize-map-data.mjs <in.json> <out.json>
// (`_tools/` starts with an underscore, so Jekyll does not publish it.)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const [, , inFile, outFile, ...flags] = process.argv
// --keep-questions: keep the old-exam question items (their text is in questions.json)
const keepQuestions = flags.includes('--keep-questions')
const data = JSON.parse(readFileSync(inFile, 'utf8'))

const DROP = new Set(['slides', 'notes', 'exercise', 'solution', 'exam', 'notebook', 'pending'])
if (!keepQuestions) DROP.add('question')
// question items mention their exam by name, so the coursework filter skips them when they are kept
const isCoursework = (it) => !(keepQuestions && it.t === 'question') && COURSEWORK.test(it.md)

// [text](<path.pdf#page=3>) or [text](path.ipynb) → text ; links to course files lose their target
// (course paths contain brackets, e.g. "Maschinelles Lernen (TUM)/…", so the <…> form is matched separately)
const FILE_LINK = /\[([^\]]*)\]\((?:<[^>]*>|[^)\s]*\.(?:pdf|ipynb|zip|pptx?|docx?)(?:#[^)\s]*)?)\)/gi
// sentences about exercise sheets or old exams
const COURSEWORK = /\b(Blatt|Bl[äa]tter|Sheets?|Exams?|Klausur\w*|Übung\w*|Aufgabe\w*|Altklausur\w*)\b/i
const dropCourseworkSentences = (s) =>
  typeof s === 'string' ? s.split(/(?<=[.!?])\s+/).filter((x) => !COURSEWORK.test(x)).join(' ') : s
// private repositories: HIDE = not on the website, so every passage about them goes;
// UNLINK = shown on the website as private, so the text stays but links into the code go
// The hidden names live in _tools/private-repos.local.txt (one per line, not committed),
// so this public script doesn't name them.
const listFile = new URL('./private-repos.local.txt', import.meta.url)
const hidden = existsSync(listFile) ? readFileSync(listFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean) : []
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const HIDE = hidden.length ? new RegExp(hidden.map(esc).join('|'), 'i') : /(?!)/
// any link into one of my private repositories (they 404 for visitors anyway)
const UNLINK = /\[([^\]]*)\]\(https:\/\/github\.com\/Sisistern123\/(?!ToxFam\b|OncoTox\b)[^)]*\)/g
// drops paragraphs and list items (with their continuation lines) that mention a hidden repo
function dropHidden(md) {
  if (typeof md !== 'string' || !HIDE.test(md)) return md
  const blocks = []
  for (const line of md.split('\n')) {
    const starts = !blocks.length || line.trim() === '' || /^\s*([-*+]|\d+\.)\s/.test(line) || /^#/.test(line) ||
      blocks[blocks.length - 1].at(-1).trim() === ''
    if (starts) blocks.push([line])
    else blocks[blocks.length - 1].push(line)
  }
  return blocks.filter((b) => !HIDE.test(b.join('\n'))).map((b) => b.join('\n')).join('\n').replace(/\n{3,}/g, '\n\n').trim()
}
const strip = (s) => (typeof s === 'string' ? dropHidden(s).replace(FILE_LINK, '$1').replace(UNLINK, '$1') : s)

let droppedItems = 0
let droppedEntries = 0

for (const node of data.nodes) {
  node.body = strip(node.body)
  for (const sec of node.sections ?? []) sec.md = strip(sec.md)
  node.sections = (node.sections ?? []).filter((sec) => sec.md.trim())
  const remap = {}
  for (const [course, mat] of Object.entries(node.courses ?? {})) {
    // loose items are referenced by index from lecture entries: remember the new positions
    const keep = []
    remap[course] = {}
    ;(mat.items ?? []).forEach((it, i) => {
      if (DROP.has(it.t) || isCoursework(it)) return droppedItems++
      remap[course][i] = keep.length
      keep.push({ ...it, md: strip(it.md) })
    })
    mat.items = keep
    // topics stay in place (also referenced by index); only their material goes
    for (const topic of mat.topics ?? []) {
      const before = topic.items.length
      topic.items = topic.items
        .filter((it) => !DROP.has(it.t) && !isCoursework(it))
        .map((it) => ({ ...it, md: strip(it.md) }))
      droppedItems += before - topic.items.length
      if (topic.about) topic.about = dropCourseworkSentences(strip(topic.about))
      topic.title = topic.title.replace(/\s*\((Blatt|Sheet)[^)]*\)/gi, '')
      if (!keepQuestions) topic.exams = 0
    }
  }
  node._remap = remap
}

const byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]))
for (const lec of data.lectures ?? []) {
  lec.file = lec.file ? null : lec.file
  lec.links = (lec.links ?? []).filter((l) => !FILE_LINK.test(l) && !/\.pdf|\.ipynb/i.test(l))
  delete lec.exercises
  lec.entries = (lec.entries ?? []).filter((e) => {
    if (e.k !== 'item') return true
    const to = byId[e.box]?._remap?.[e.course]?.[e.item]
    if (to === undefined) return droppedEntries++, false
    e.item = to
    return true
  })
}
for (const n of data.nodes) delete n._remap

for (const g of data.glossary ?? []) g.def = strip(g.def)
delete data.practice
if (!keepQuestions) data.starMinExams = 1e9 // no "asked in many old exams" stars

writeFileSync(outFile, JSON.stringify(data))

const text = JSON.stringify(data)
console.log(
  `dropped ${droppedItems} course-material items and ${droppedEntries} lecture entries; ` +
    `left: ${(text.match(/\.pdf/gi) || []).length} .pdf mentions, ${(text.match(/\.ipynb/gi) || []).length} .ipynb mentions`,
)
