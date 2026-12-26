import React from 'react';
import { ProductImage } from './ProductImage.tsx';

interface ProductCardImageProps {
  id?: string;
  name: string;
  brand: string;
  unit?: string;
  category?: string;
  imageUrl?: string;
  className?: string;
}

export const ProductCardImage: React.FC<ProductCardImageProps> = ({
  id,
  name,
  brand,
  unit = '',
  category = 'Cooking essentials',
  imageUrl,
  className = '',
}) => {
  return (
    <ProductImage
      product={{
        id: id || `card_${brand}_${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        name,
        brand,
        unit,
        category,
        imageUrl,
      }}
      size="md"
      className={className}
    />
  );
};
