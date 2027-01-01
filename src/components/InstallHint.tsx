import { CloseIcon } from './Icons';

interface InstallGuideModalProps {
  onClose: () => void;
}

export function InstallGuideModal({ onClose }: InstallGuideModalProps) {
  return (
    <div
      className="modal-backdrop modal-backdrop--center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h2 id="install-guide-title" className="modal-title">
            Add Ella’s Wallet to Home Screen
          </h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div>
          <div className="section-label">iPhone (Safari)</div>
          <ol className="plain-list">
            <li>Open this page in Safari.</li>
            <li>Tap the Share icon at the bottom of the screen.</li>
            <li>Scroll down and tap Add to Home Screen.</li>
            <li>Keep the name Ella’s Wallet and tap Add.</li>
          </ol>
        </div>

        <div>
          <div className="section-label">Android (Chrome)</div>
          <ol className="plain-list">
            <li>Open this page in Chrome.</li>
            <li>Tap the three-dot menu in the top-right corner.</li>
            <li>Tap Install app or Add to Home screen.</li>
            <li>Confirm Add. Ella’s Wallet will open full screen offline.</li>
          </ol>
        </div>

        <p className="field-helper" style={{ margin: 0 }}>
          Note: Data is stored separately in each app or browser context. Add to Home Screen first
          if you plan to use the installed app long term.
        </p>

        <button type="button" className="primary-btn primary-btn--full" onClick={onClose}>
          Got it
        </button>
      </div>
    </div>
  );
}

interface InstallHintBannerProps {
  onOpenGuide: () => void;
  onDismiss: () => void;
}

export function InstallHintBanner({ onOpenGuide, onDismiss }: InstallHintBannerProps) {
  return (
    <div className="install-hint" role="region" aria-label="Install hint">
      <div className="install-hint-text">
        <span>Add Ella’s Wallet to Home Screen for offline access.</span>
      </div>
      <div className="install-hint-actions">
        <button type="button" className="install-hint-btn" onClick={onOpenGuide}>
          How
        </button>
        <button
          type="button"
          className="install-hint-dismiss"
          aria-label="Dismiss install hint"
          onClick={onDismiss}
        >
          <CloseIcon size={13} />
        </button>
      </div>
    </div>
  );
}
