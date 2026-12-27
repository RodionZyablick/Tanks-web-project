import Image from 'next/image';
import Link from 'next/link';
import { ArmorLab } from '@/components/ArmorLab';
import { KeyTiles } from '@/components/dossier/KeyTiles';
import { Footer } from '@/components/Footer';
import { HeroStage, StageButtons } from '@/components/HeroStage';
import { PlayerSearch } from '@/components/PlayerSearch';
import { SiteNav } from '@/components/SiteNav';
import { STATIC } from '@/lib/demo';
import { PHOTOS } from '@/lib/content/photos';
import { heroLine } from '@/lib/dossier/copy';
import { DEMO } from '@/lib/dossier/snapshots';
import { longDate } from '@/lib/format';
import { hullNumber } from '@/lib/nickname';

export default function HomePage() {
  return (
    <>
      <SiteNav
        links={[
          { href: '#demo', label: 'Пример' },
          { href: '#armor', label: 'Броня' },
          ...(STATIC ? [] : [{ href: '/compare', label: 'Сравнить' }]),
        ]}
      />
      <HeroStage
        number={hullNumber(DEMO.nickname)}
        photo={<Image className="fallback" src={PHOTOS.is2.src} alt="" fill sizes="100vw" preload />}
      >
        <div className="w say">
          <h1 className="site">Досье любого танкиста</h1>
          <p>
            {STATIC
              ? 'Это демоверсия с одним сохранённым досье. Поиск игроков работает в полной версии сайта.'
              : 'Введите ник игрока World of Tanks с европейского сервера.'}
          </p>
          <PlayerSearch />
          <div className="act">
            <StageButtons />
            {!STATIC && (
              <Link className="btn" href="/compare">
                Сравнить двух игроков
              </Link>
            )}
          </div>
        </div>
      </HeroStage>
      <main>
        <section className="band" id="demo">
          <div className="w">
            <h2>Так выглядит досье {DEMO.nickname}</h2>
            <p>{heroLine(DEMO)}</p>
            <div className="demo">
              <KeyTiles d={DEMO} />
            </div>
            <Link className="btn go" href={`/player/${DEMO.nickname}`}>
              Открыть досье
            </Link>
            <small>Цифры в этом примере сохранены {longDate(DEMO.takenAt)}.</small>
          </div>
        </section>
        <ArmorLab />
      </main>
      <Footer />
    </>
  );
}
