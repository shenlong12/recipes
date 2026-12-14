import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { Recipe } from '../types';
import { COVER_PRESETS } from '../utils';

interface RecipeCoverProps {
  recipe: Pick<Recipe, 'title' | 'coverImage' | 'coverGradient' | 'category'>;
  className?: string;
  eager?: boolean;
}

export function RecipeCover({ recipe, className, eager = false }: RecipeCoverProps) {
  const [failed, setFailed] = useState(false);

  const hasValidImage = Boolean(recipe.coverImage) && !failed;
  const fallbackGradient =
    recipe.coverGradient || COVER_PRESETS[0].gradient;

  if (hasValidImage) {
    return (
      <img
        src={recipe.coverImage}
        alt={recipe.title}
        className={className}
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={`cover-fallback ${className ?? ''}`}
      style={{ background: fallbackGradient }}
    >
      <UtensilsCrossed size={28} strokeWidth={1.8} />
      <div className="cover-fallback-title">{recipe.title}</div>
    </div>
  );
}
