import Image from 'next/image';
import { PHOTOS, type PhotoId } from '@/lib/content/photos';

/** Фото-подложка секции .par. Сдвигом при прокрутке управляет Motion. */
export function Backdrop({ photo }: { photo: PhotoId }) {
  return (
    <div className="bg" data-par>
      <Image src={PHOTOS[photo].src} alt="" fill sizes="100vw" />
    </div>
  );
}
