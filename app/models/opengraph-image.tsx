import { ImageResponse } from 'next/og'
import { OG_SIZE } from '@/lib/og'
import { models } from './models'

export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: 56,
        background: '#0a0a0a',
        color: '#fafafa',
        width: '100%',
        height: '100%',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 56, fontWeight: 700 }}>AI Model Tier List</span>
        <span style={{ fontSize: 28, color: '#a1a1a1' }}>tierjev</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 40 }}>
        {models.items.map(({ name }) => (
          <div
            key={name}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 260,
              height: 120,
              fontSize: 24,
              borderRadius: 12,
              border: '1px solid #333',
              background: '#171717',
            }}
          >
            {name}
          </div>
        ))}
      </div>
    </div>,
    size,
  )
}
