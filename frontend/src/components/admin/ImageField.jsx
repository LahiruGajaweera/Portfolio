import { useEffect } from 'react';
import { labelClass } from './formStyles';

/**
 * Picks one image. `image` is null, a saved image { src } or a newly picked one { src, file }.
 */
export default function ImageField({ label, hint, image, onChange }) {
  // Frees the preview of a picked file once it is replaced, removed or the form closes
  useEffect(() => {
    if (!image?.file) return;
    return () => URL.revokeObjectURL(image.src);
  }, [image]);

  const handlePick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again after removing it
    if (file) onChange({ file, src: URL.createObjectURL(file) });
  };

  return (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="flex items-center gap-4 bg-surface border border-border rounded-lg p-3">
        {image ? (
          <img src={image.src} alt={`${label} preview`} className="w-16 h-16 rounded-lg object-contain bg-white border border-border shrink-0" />
        ) : (
          <div className="w-16 h-16 rounded-lg border border-dashed border-border shrink-0 flex items-center justify-center text-[10px] text-muted">
            None
          </div>
        )}
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <label className="text-accent hover:underline focus-within:underline cursor-pointer">
              {image ? 'Change image' : '+ Add image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePick}
                className="sr-only"
              />
            </label>
            {image && (
              <button type="button" onClick={() => onChange(null)} className="text-red hover:underline">
                Remove
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted">{hint}</p>
        </div>
      </div>
    </div>
  );
}
