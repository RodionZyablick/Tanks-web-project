'use client';

import { useParams } from 'next/navigation';
import { Message } from '@/components/Message';
import { isNickname } from '@/lib/nickname';

export default function PlayerNotFound() {
  const { nick = '' } = useParams<{ nick?: string }>();
  return isNickname(nick) ? (
    <Message
      title={`Игрок ${nick} не найден`}
      text="На европейском сервере такого ника нет. Проверьте каждую букву и подчёркивания."
      query={nick}
    />
  ) : (
    <Message
      title="Такого ника не бывает"
      text="Ник состоит из латинских букв, цифр и подчёркиваний, от 3 до 24 знаков."
    />
  );
}
