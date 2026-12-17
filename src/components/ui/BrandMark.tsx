export const BrandMark = ({ className = '' }: { className?: string }) => (
  <img className={`brand__mark ${className}`.trim()} src="./favicon.svg" alt="" draggable={false} />
)

export const Wordmark = () => (
  <img className="ford-wordmark" src="./turmas/fordkall.svg" alt="Ford Kall" draggable={false} />
)
