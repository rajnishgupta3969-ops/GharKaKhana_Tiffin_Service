import { Heart, Plus, SlidersHorizontal, Star } from 'lucide-react';

export default function FoodCard({ item, onAddOrCustomize, onToggleFavourite }) {
  return (
    <article className="group flex flex-col overflow-hidden border border-[#e6e0d5] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative h-52 overflow-hidden bg-[#f7f4ed]">
        <img
          src={item.imageUrl}
          alt={item.name}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            !item.isAvailable ? 'opacity-60 grayscale' : ''
          }`}
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {item.isTodaysSpecial && (
            <span className="bg-[#354b37] px-2.5 py-1 text-[9px] font-bold tracking-wider text-white">
              TODAY&apos;S SPECIAL
            </span>
          )}
          {item.isBestseller && (
            <span className="bg-[#f1c477] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#29251f]">
              BESTSELLER
            </span>
          )}
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={() => onToggleFavourite(item)}
            aria-label={item.isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#c65d32] shadow-sm transition hover:scale-110"
          >
            <Heart className={`h-4 w-4 ${item.isFavourite ? 'fill-[#c65d32]' : ''}`} />
          </button>
        )}

        {!item.isAvailable && (
          <div className="absolute inset-x-0 bottom-0 bg-[#29251f]/85 py-1.5 text-center text-[11px] font-semibold tracking-wider text-white">
            CURRENTLY SOLD OUT
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {/* Pure Veg Indicator */}
            <span
              title={item.isVeg ? '100% Vegetarian' : 'Non-Vegetarian'}
              className={`grid h-4 w-4 place-items-center border ${
                item.isVeg ? 'border-[#2f6f3e]' : 'border-[#b91c1c]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  item.isVeg ? 'bg-[#2f6f3e]' : 'bg-[#b91c1c]'
                }`}
              />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a847a]">
              {item.category?.name || 'Homemade'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded bg-[#f7f4ed] px-1.5 py-0.5 text-[11px] font-semibold text-[#29251f]">
            <Star className="h-3 w-3 fill-[#e09f3e] text-[#e09f3e]" />
            {item.avgRating || '4.8'}
          </span>
        </div>

        <h3 className="font-editorial text-lg font-semibold leading-snug text-[#29251f]">{item.name}</h3>
        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#77736b] line-clamp-2">{item.description}</p>

        <div className="mt-4 flex items-center justify-between border-t border-[#eee9e0] pt-3">
          <div>
            <span className="font-editorial text-xl font-bold text-[#29251f]">₹{item.price}</span>
            {item.customizable && (
              <span className="block text-[10px] text-[#8a847a]">Customizable</span>
            )}
          </div>

          <button
            type="button"
            disabled={!item.isAvailable}
            onClick={() => onAddOrCustomize(item)}
            className="inline-flex items-center gap-1.5 border border-[#354b37] bg-white px-3.5 py-2 text-xs font-bold text-[#354b37] transition hover:bg-[#354b37] hover:text-white disabled:cursor-not-allowed disabled:border-[#d5d0c5] disabled:text-[#a8a298]"
          >
            {item.customizable ? (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Customize &amp; Add
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Box
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
