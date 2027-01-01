import type { FormulaModalInfo } from '../types';
import { CloseIcon } from './Icons';

interface FormulaModalProps {
  info: FormulaModalInfo;
  onClose: () => void;
}

export function FormulaModal({ info, onClose }: FormulaModalProps) {
  return (
    <div
      className="modal-backdrop modal-backdrop--center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="formula-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h2 id="formula-modal-title" className="modal-title">
            {info.title}
          </h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.45 }}>
          {info.explanation}
        </p>

        <div className="formula-box">
          {info.formulaLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
          {info.resultLabel && info.resultValue && (
            <div className="formula-result">
              <span>{info.resultLabel}</span>
              <span>{info.resultValue}</span>
            </div>
          )}
        </div>

        <button type="button" className="primary-btn primary-btn--full" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
