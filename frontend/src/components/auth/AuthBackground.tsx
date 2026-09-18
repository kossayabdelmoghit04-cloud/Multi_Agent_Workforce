const particles = Array.from({ length: 8 }, (_, index) => index)

export function AuthBackground() {
  return (
    <div className="auth-background" aria-hidden="true">
      <div className="auth-background__grid" />
      <div className="auth-background__orb auth-background__orb--blue" />
      <div className="auth-background__orb auth-background__orb--violet" />
      <div className="auth-background__orb auth-background__orb--cyan" />
      <div className="agent-network">
        <span className="agent-network__line agent-network__line--one" />
        <span className="agent-network__line agent-network__line--two" />
        <span className="agent-network__line agent-network__line--three" />
        {particles.map((particle) => <span className={`agent-network__node agent-network__node--${particle + 1}`} key={particle} />)}
      </div>
    </div>
  )
}
