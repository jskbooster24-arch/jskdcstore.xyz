import { Link } from "wouter";
import { ShoppingCart } from "lucide-react";

type Props = {
  href: string;
  image: string;
  title: string;
};

export default function AnimatedProductCard({ href, image, title }: Props) {
  return (
    <div className="group rounded-2xl overflow-hidden card-dark neon-border-hover transition-all duration-300 hover:scale-[1.02] flex flex-col">
      <Link href={href} className="block relative aspect-square w-full overflow-hidden">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ boxShadow: "inset 0 0 60px rgba(179,26,255,0.25)" }}
        />
      </Link>
      <div className="p-4 flex flex-col items-center gap-3">
        <h3 className="text-white text-base font-bold text-center leading-tight">{title}</h3>
        <Link
          href={href}
          className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-bold text-white gradient-purple glow-btn hover:opacity-90 transition-all"
        >
          <ShoppingCart size={14} /> Buy Now
        </Link>
      </div>
    </div>
  );
}
