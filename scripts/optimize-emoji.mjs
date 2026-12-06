// Shrinks emoji images into public/emojis/<name>.webp (64px, animation kept).
//   node scripts/optimize-emoji.mjs path/to/pepeclap.gif [more files...]
// The output name is the input file name, lowercased, without extension.
// Then register it in constants/custom-emojis.ts.
import sharp from "sharp"
import { basename, extname } from "node:path"
import { statSync } from "node:fs"

// Shown at ~22px in posts and 36px in the picker. Stills get 64px (sharp on
// 2x screens); animations 48px, since every frame costs bytes.
const STILL_SIZE = 64
const ANIMATED_SIZE = 48

for (const input of process.argv.slice(2)) {
  const name = basename(input, extname(input)).toLowerCase()
  const output = `public/emojis/${name}.webp`
  const meta = await sharp(input, { animated: true }).metadata()
  const animated = (meta.pages ?? 1) > 1
  const size = animated ? ANIMATED_SIZE : STILL_SIZE
  await sharp(input, { animated: true })
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: animated ? 70 : 80, effort: 6, loop: 0 })
    .toFile(output)
  const before = statSync(input).size
  const after = statSync(output).size
  console.log(
    `${name}: ${(before / 1024).toFixed(1)} KB -> ${(after / 1024).toFixed(1)} KB` +
      ((meta.pages ?? 1) > 1 ? ` (${meta.pages} frames)` : ""),
  )
}
