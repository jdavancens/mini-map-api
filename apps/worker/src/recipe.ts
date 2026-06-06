interface RecipeLayer {
  minzoom?: number;
  maxzoom?: number;
}

export interface ParsedRecipe {
  layerName: string;
  minzoom: number;
  maxzoom: number;
}

export function parseRecipe(raw: unknown): ParsedRecipe {
  const recipe = raw as { layers?: Record<string, RecipeLayer> };
  const entries = Object.entries(recipe.layers ?? {});
  if (entries.length === 0) {
    throw new Error('Recipe has no layers');
  }

  const [layerName, layer] = entries[0];
  return {
    layerName,
    minzoom: layer.minzoom ?? 0,
    maxzoom: layer.maxzoom ?? 14,
  };
}
