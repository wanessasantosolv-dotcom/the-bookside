/** o gatinho sobre os livros, olhando de um lado para o outro; parado para quem pede menos movimento */
export function GatoOlhar({ alt = "", className = "", largura }: { alt?: string; className?: string; largura?: number }) {
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet="/brand/gato-livros-coloridos.webp" />
      {/* animação em <img>: o otimizador do Next congelaria no primeiro quadro */}
      <img src="/brand/gato-olhar.webp" alt={alt} width={768} height={702} fetchPriority="high" className={`h-auto object-contain ${className}`} style={largura ? { width: largura } : undefined} />
    </picture>
  );
}
