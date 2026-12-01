import React from 'react';
import { Globe, type LucideProps } from 'lucide-react';
import { GLYPH_OPTIONS } from './glyphCatalog';

export const GlyphSymbol: React.FC<{ glyphId?: string } & LucideProps> = ({
  glyphId,
  ...props
}) => {
  const match = GLYPH_OPTIONS.find((g) => g.id === glyphId);
  const IconComp = match ? match.Icon : Globe;
  return <IconComp {...props} />;
};
