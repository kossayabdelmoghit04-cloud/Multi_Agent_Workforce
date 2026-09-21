import brandReference from '../../../../docs/design/branding/logo-reference.png'

export function BrandLogo() {
  return (
    <div className="brand-lockup" aria-label="Multi-Agent Workforce">
      <span className="brand-mark" aria-hidden="true">
        <img src={brandReference} alt="" />
      </span>
      <span className="brand-wordmark">
        <span>Multi-Agent</span>
        <strong>Workforce</strong>
      </span>
    </div>
  )
}
