import { useState } from "react";
import { Star } from "lucide-react";

interface Props {
  value: number;
  onChange?: (value: number) => void; // kalau diisi, jadi mode input
  size?: number;
}

export default function StarRating({ value, onChange, size = 20 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div className="inline-flex" onMouseLeave={() => setHover(null)}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.min(Math.max(shown - (star - 1), 0), 1) * 100;
        return (
          <div key={star} className="relative" style={{ width: size, height: size }}>
            <Star size={size} className="text-slate-600" />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill}%` }}
            >
              <Star size={size} className="max-w-none fill-gold text-gold" />
            </div>
            {onChange && (
              <>
                <button
                  type="button"
                  aria-label={`${star - 0.5} bintang`}
                  className="absolute left-0 top-0 h-full w-1/2"
                  onMouseEnter={() => setHover(star - 0.5)}
                  onClick={() => onChange(star - 0.5)}
                />
                <button
                  type="button"
                  aria-label={`${star} bintang`}
                  className="absolute right-0 top-0 h-full w-1/2"
                  onMouseEnter={() => setHover(star)}
                  onClick={() => onChange(star)}
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}