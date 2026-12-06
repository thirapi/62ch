// Lists public/banners/ into lib/banners.generated.json (runs before dev/build).
// Naming: umum-*.webp shows on every board, wibu-*.webp only on /wibu/.
import { readdirSync, writeFileSync, existsSync } from "node:fs"

const dir = "public/banners"
const files = existsSync(dir)
  ? readdirSync(dir).filter((f) => /\.(webp|png|gif|jpe?g|avif)$/i.test(f)).sort()
  : []
writeFileSync("lib/banners.generated.json", JSON.stringify(files, null, 2) + "\n")
console.log(`[banners] ${files.length} banner`)
