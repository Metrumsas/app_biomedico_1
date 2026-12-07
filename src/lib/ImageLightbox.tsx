import { ExternalLink, X, ZoomIn } from 'lucide-react'

export type LightboxImage = {
  src: string
  title: string
  subtitle?: string
}

export function ImageLightboxModal({
  image,
  onClose,
}: {
  image: LightboxImage | null
  onClose: () => void
}) {
  if (!image) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 260,
        background: 'rgba(10, 37, 64, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          borderRadius: 18,
          border: '1px solid rgba(19, 211, 247, 0.35)',
          padding: 18,
          maxWidth: 'min(940px, 94vw)',
          maxHeight: '90vh',
          width: 'auto',
          minWidth: 'min(420px, 90vw)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          boxShadow: '0 24px 64px rgba(10, 37, 64, 0.38)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            paddingBottom: 10,
            borderBottom: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: '#EBFEFF',
                border: '1px solid #13D3F7',
                color: '#007DFC',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ZoomIn size={17} />
            </span>
            <div>
              <strong style={{ color: '#0A2540', fontSize: 15, display: 'block', lineHeight: 1.25 }}>
                {image.title}
              </strong>
              {image.subtitle && (
                <span style={{ color: '#64748B', fontSize: 12 }}>
                  {image.subtitle}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <a
              href={image.src}
              target="_blank"
              rel="noreferrer"
              className="button button-secondary"
              style={{ minHeight: 32, padding: '5px 12px', fontSize: 12, textDecoration: 'none' }}
              title="Abrir imagen en pestaña nueva"
            >
              <ExternalLink size={14} /> Abrir original
            </a>
            <button
              type="button"
              className="icon-button"
              aria-label="Cerrar vista ampliada"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div
          style={{
            background: 'linear-gradient(145deg, #F8FAFC, #EFF6FF)',
            border: '1px solid #E2E8F0',
            borderRadius: 14,
            padding: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <img
            src={image.src}
            alt={image.title}
            style={{
              maxWidth: '100%',
              maxHeight: 'calc(90vh - 120px)',
              objectFit: 'contain',
              borderRadius: 10,
              background: '#FFFFFF',
              boxShadow: '0 6px 20px rgba(10, 37, 64, 0.08)',
            }}
          />
        </div>
      </div>
    </div>
  )
}
