import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const svgBuf = readFileSync(join(root, 'build', 'icon.svg'))

// Generate PNG sizes needed for ICO: 16, 32, 48, 256
const sizes = [16, 32, 48, 256]
const pngBuffers = await Promise.all(
  sizes.map(size =>
    sharp(svgBuf)
      .resize(size, size, { fit: 'contain', background: { r:0,g:0,b:0,alpha:0 } })
      .png()
      .toBuffer()
  )
)

// Save largest PNG as icon.png for Electron's window icon
await sharp(svgBuf)
  .resize(512, 512, { fit: 'contain', background: { r:0,g:0,b:0,alpha:0 } })
  .png()
  .toFile(join(root, 'build', 'icon.png'))

console.log('icon.png (512x512) saved')

// Build ICO file manually
// ICO format: header + directory + image data
function buildIco(pngBuffers, sizes) {
  const count = pngBuffers.length
  // Header: 6 bytes
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)     // reserved
  header.writeUInt16LE(1, 2)     // type: 1 = icon
  header.writeUInt16LE(count, 4) // image count

  // Directory entries: 16 bytes each
  const dirEntry = Buffer.alloc(16 * count)
  let offset = 6 + 16 * count

  pngBuffers.forEach((buf, i) => {
    const size = sizes[i]
    const s = size >= 256 ? 0 : size // 0 means 256 in ICO spec
    dirEntry.writeUInt8(s, i*16+0)       // width
    dirEntry.writeUInt8(s, i*16+1)       // height
    dirEntry.writeUInt8(0, i*16+2)       // color count
    dirEntry.writeUInt8(0, i*16+3)       // reserved
    dirEntry.writeUInt16LE(1, i*16+4)    // color planes
    dirEntry.writeUInt16LE(32, i*16+6)   // bits per pixel
    dirEntry.writeUInt32LE(buf.length, i*16+8)  // size of image data
    dirEntry.writeUInt32LE(offset, i*16+12)     // offset of image data
    offset += buf.length
  })

  return Buffer.concat([header, dirEntry, ...pngBuffers])
}

const ico = buildIco(pngBuffers, sizes)
writeFileSync(join(root, 'build', 'icon.ico'), ico)
console.log('icon.ico saved with sizes:', sizes.join(', '))
