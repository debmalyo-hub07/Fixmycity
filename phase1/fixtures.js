// Only generated grayscale PGM images and PCM silence. No path or file input.
export function fixture(id) {
  if (id === 'voice') {
    const wav = Buffer.alloc(16044)
    wav.write('RIFF')
    wav.writeUInt32LE(wav.length - 8, 4)
    wav.write('WAVEfmt ',8)
    wav.writeUInt32LE(16,16)
    wav.writeUInt16LE(1,20)
    wav.writeUInt16LE(1,22)
    wav.writeUInt32LE(8000,24)
    wav.writeUInt32LE(16000,28)
    wav.writeUInt16LE(2,32)
    wav.writeUInt16LE(16,34)
    wav.write('data',36)
    wav.writeUInt32LE(16000,40)
    return wav
  }
  if (!Number.isInteger(id) || id<1 || id>15) throw Error('fixture')
  const pixels = Buffer.alloc(384*384)
  for (let i=0;i<pixels.length;i++) pixels[i] = ((i%384)+id*17) ^ (i/384)
  return Buffer.concat([Buffer.from('P5\n384 384\n255\n'),pixels])
}
