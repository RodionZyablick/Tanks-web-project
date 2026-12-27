const EASE = 'cubic-bezier(.2,.8,.2,1)';

export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Полосы вырастают слева направо одна за другой. */
export function growBars(root: Element) {
  if (prefersCalm()) return;
  root.querySelectorAll('.row i, .duel i').forEach((bar, index) =>
    bar.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
      duration: 650,
      delay: index * 45,
      easing: EASE,
      fill: 'backwards',
    }),
  );
}

/** Дочерние блоки поднимаются на место один за другим. */
export function riseChildren(root: Element) {
  [...root.children].forEach((child, index) =>
    child.animate(
      [
        { transform: 'translateY(26px)', opacity: 0.25 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 600, delay: index * 70, easing: EASE, fill: 'backwards' },
    ),
  );
}
