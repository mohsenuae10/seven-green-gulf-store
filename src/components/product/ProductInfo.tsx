import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/PriceDisplay";
import PaymentMethods from "@/components/PaymentMethods";
import { useCurrency } from "@/hooks/useCurrency";
import { useLanguage } from "@/hooks/useLanguage";
import { ProductQuantitySelector } from "./ProductQuantitySelector";

interface ProductInfoProps {
  productId: string;
  productName: string;
  price: number;
  /** null = quantity not tracked. */
  stock: number | null;
  inStock: boolean;
  description: string;
  onAddToCart: (quantity: number) => void;
  onBuyNow: (quantity: number) => void;
}

export const ProductInfo = ({
  productId, productName, price, stock, inStock, description, onAddToCart, onBuyNow,
}: ProductInfoProps) => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const { getPriceData } = useCurrency();
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Badge variant="secondary" className="text-xs">SEVEN GREEN</Badge>
        <h1 className="text-3xl lg:text-4xl font-bold leading-snug">{productName}</h1>
      </div>

      <div className="flex items-center flex-wrap gap-3">
        <PriceDisplay {...getPriceData(price)} className="text-4xl font-bold text-primary" />
        {inStock ? (
          <Badge className="bg-green-700">{isAr ? "✓ متوفر" : "✓ In stock"}</Badge>
        ) : (
          <Badge variant="destructive">{isAr ? "نفدت الكمية" : "Out of stock"}</Badge>
        )}
        <Badge variant="outline">{isAr ? "شحن مجاني" : "Free shipping"}</Badge>
      </div>

      <div className="space-y-3 text-[#46523F] leading-loose">
        {description.split(/\n+/).filter((p) => p.trim()).map((p) => <p key={p}>{p}</p>)}
      </div>

      <ProductQuantitySelector
        quantity={quantity}
        onQuantityChange={setQuantity}
        maxQuantity={stock ?? 99}
        inStock={inStock}
      />

      <div className="space-y-3">
        <Button
          onClick={() => onBuyNow(quantity)}
          data-early={`buy:${productId}`}
          size="lg"
          className="w-full h-14 rounded-xl text-lg font-extrabold bg-primary hover:bg-primary/90 text-white"
          disabled={!inStock}
        >
          {isAr ? "اشترِ الآن" : "Buy now"}
        </Button>
        <Button
          onClick={() => onAddToCart(quantity)}
          data-early={`add:${productId}`}
          variant="outline"
          size="lg"
          className="w-full h-12 rounded-xl text-base font-bold gap-2 border-primary text-primary hover:bg-primary hover:text-white"
          disabled={!inStock}
        >
          <ShoppingCart className="w-5 h-5" />
          {isAr ? "أضف إلى السلة" : "Add to cart"}
        </Button>
      </div>

      <PaymentMethods />
    </div>
  );
};
