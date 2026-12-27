import { Fragment, type ReactNode } from 'react';
import { PHOTOS, type Photo } from '@/lib/content/photos';

const commons = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;

export function Footer({ children }: { children?: ReactNode }) {
  const photos: Photo[] = Object.values(PHOTOS);
  return (
    <footer>
      <div className="w">
        {children}
        <p>
          Фото с Wikimedia Commons, уменьшены и кадрированы:{' '}
          {photos.map(({ shows, file, author, license }, index) => (
            <Fragment key={file}>
              {index > 0 && '; '}
              <a href={commons(file)}>{shows}</a> ({author && `${author}, `}
              {license.url ? <a href={license.url}>{license.name}</a> : license.name})
            </Fragment>
          ))}
          .
        </p>
        <p>Неофициальный фанатский сайт. World of Tanks — товарный знак Wargaming.</p>
      </div>
    </footer>
  );
}
