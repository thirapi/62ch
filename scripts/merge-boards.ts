/**
 * Merge quiet boards into broader ones (Desember 2026).
 *
 *   npx tsx --env-file=.env scripts/merge-boards.ts          # dry run: report only
 *   npx tsx --env-file=.env scripts/merge-boards.ts --apply  # perform, in one transaction
 *
 * For every source board: its threads (and their replies, which hang off the
 * thread) move to the target board, janitor assignments are carried over, then
 * the empty source board is removed. Target boards get their new name and
 * description. Post numbers and thread ids don't change, so old links keep
 * working through the redirects in next.config.mjs (/vt/... -> /wibu/...).
 *
 * Nothing is deleted while it still has threads: the script checks each source
 * is empty before removing it, and any error rolls the whole thing back.
 */
import postgres from "postgres"

const MERGES: { target: string; sources: string[]; name: string; description: string }[] = [
  {
    target: "wibu",
    sources: ["vt", "cb"],
    name: "Subkultur Prowibu",
    description:
      "Anime, manga, dan budaya Jepang - diskusi santai tanpa gatekeeping. Termasuk VTuber, komik lokal, webtoon, dan kartun.",
  },
  {
    target: "med",
    sources: ["mu", "lit"],
    name: "Media dan Hiburan",
    description:
      "Film, serial TV, YouTube, dan podcast - dari mainstream sampai underground. Termasuk musik, buku, dan literatur.",
  },
  {
    target: "hobi",
    sources: ["jas", "oto", "kul"],
    name: "Hobi dan Gaya Hidup",
    description:
      "Ruang para penghobi: olahraga, otomotif, kuliner, dan kegemaran lainnya - dari nonton sampai praktik.",
  },
  {
    target: "omni",
    sources: ["sjrh", "mis"],
    name: "Humaniora",
    description: "Agama, filsafat, sejarah, dan klenik - diskusi mendalam tanpa judgement.",
  },
]

const apply = process.argv.includes("--apply")

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")
  const sql = postgres(url, { max: 1, prepare: false })

  try {
    const codes = MERGES.flatMap((m) => [m.target, ...m.sources])
    const rows = await sql<{ id: number; code: string; threads: number; janitors: number }[]>`
      select b.id, b.code,
        (select count(*)::int from threads t where t.board_id = b.id) as threads,
        (select count(*)::int from board_janitors j where j.board_id = b.id) as janitors
      from boards b where b.code in ${sql(codes)}`
    const byCode = new Map(rows.map((r) => [r.code, r]))

    const missing = codes.filter((c) => !byCode.has(c))
    if (missing.length) throw new Error(`Board tidak ditemukan: ${missing.join(", ")}`)

    console.log(apply ? "MODE: APPLY" : "MODE: DRY RUN (tidak ada yang diubah)")
    for (const m of MERGES) {
      const t = byCode.get(m.target)!
      const moved = m.sources.reduce((n, s) => n + byCode.get(s)!.threads, 0)
      console.log(
        `/${m.target}/ (${t.threads} thread) <- ` +
          m.sources.map((s) => `/${s}/ (${byCode.get(s)!.threads})`).join(", ") +
          ` => ${t.threads + moved} thread, nama "${m.name}"`,
      )
    }

    if (!apply) return

    await sql.begin(async (tx) => {
      for (const m of MERGES) {
        const targetId = byCode.get(m.target)!.id
        for (const code of m.sources) {
          const sourceId = byCode.get(code)!.id
          await tx`update threads set board_id = ${targetId} where board_id = ${sourceId}`
          await tx`
            insert into board_janitors (user_id, board_id, assigned_at)
            select user_id, ${targetId}, assigned_at from board_janitors where board_id = ${sourceId}
            on conflict (user_id, board_id) do nothing`
          const [{ left }] = await tx<{ left: number }[]>`
            select count(*)::int as left from threads where board_id = ${sourceId}`
          if (left !== 0) throw new Error(`/${code}/ masih punya ${left} thread, dibatalkan`)
          await tx`delete from boards where id = ${sourceId}`
        }
        await tx`update boards set name = ${m.name}, description = ${m.description} where id = ${targetId}`
      }
    })

    const after = await sql<{ code: string; name: string; threads: number }[]>`
      select b.code, b.name, (select count(*)::int from threads t where t.board_id = b.id) as threads
      from boards b where b.code in ${sql(MERGES.map((m) => m.target))} order by b.code`
    console.log("Selesai. Kondisi sekarang:")
    for (const r of after) console.log(`  /${r.code}/ ${r.name}: ${r.threads} thread`)
  } finally {
    await sql.end()
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
