const toneClass = {
  dark: 'text-black',
  light: 'text-white',
} as const;

type BrandWatermarkProps = {
  className?: string;
  tone?: keyof typeof toneClass;
};

/** Decorative logo mark; the image and default position live in `.brand-watermark` (index.css). */
export function BrandWatermark({ className = '', tone = 'dark' }: BrandWatermarkProps) {
  return <div aria-hidden="true" className={`brand-watermark ${toneClass[tone]} ${className}`} />;
}
