import React from 'react';
import { ProductImage, type ProductImageProduct } from './ProductImage.tsx';

export type ProductIllustrationProduct = ProductImageProduct;

interface ProductIllustrationProps {
  product: ProductIllustrationProduct;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = (props) => (
  <ProductImage {...props} />
);
