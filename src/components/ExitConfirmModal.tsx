import React, { useEffect } from 'react';
import { DoorOpen, Sparkles } from 'lucide-react';
import { registerBackHandler } from '../utils/backNavigation';

interface ExitConfirmModalProps {
  onStay: () => void;
  onConfirmExit: () => void;
}

/**
 * Friendly exit confirmation dialog shown when pressing Back on the root screen,
 * preventing accidental app exits on mobile phones & tablets.
 */
export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({ onStay, onConfirmExit }) => {
  useEffect(() => {
    // Pressing Back again while the confirmation dialog is open cancels exit safely!
    const unregister = registerBackHandler(() => {
      onStay();
      return true;
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onStay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unregister();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onStay]);

  return (
    <div className="modal-backdrop exit-confirm-backdrop" onClick={onStay}>
      <div
        className="modal-card exit-confirm-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-confirm-title"
      >
        <div className="exit-confirm-badge" aria-hidden="true">
          👋
        </div>
        <h2 id="exit-confirm-title">לצאת מאור לדעת?</h2>
        <p className="exit-confirm-text">
          האם ברצונכם לצאת מהאפליקציה או להישאר?
        </p>
        <p className="exit-confirm-sub">
          כל ההתקדמות, הכוכבים והמטבעות שלכם שמורים בבטחה!
        </p>

        <div className="exit-confirm-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg exit-stay-btn"
            onClick={onStay}
            autoFocus
          >
            <Sparkles size={19} />
            להישאר באפליקציה
          </button>
          <button
            type="button"
            className="btn btn-danger-soft btn-lg exit-leave-btn"
            onClick={onConfirmExit}
          >
            <DoorOpen size={19} />
            כן, צא מהאפליקציה
          </button>
        </div>
      </div>
    </div>
  );
};
