import type { ReactNode } from 'react';
import { useLongPress } from '../hooks/useLongPress';
import type { FormulaModalInfo } from '../types';

interface LongPressHeadingProps {
  info: FormulaModalInfo;
  onShowFormula: (info: FormulaModalInfo) => void;
  className?: string;
  children: ReactNode;
}

export function LongPressHeading({
  info,
  onShowFormula,
  className = '',
  children,
}: LongPressHeadingProps) {
  const { isHolding, handlers } = useLongPress(() => onShowFormula(info), 3000);

  return (
    <span
      {...handlers}
      className={`long-press-target ${isHolding ? 'long-press-target--holding' : ''} ${className}`}
      title="Press and hold for 3 seconds to see calculation"
    >
      {children}
    </span>
  );
}
