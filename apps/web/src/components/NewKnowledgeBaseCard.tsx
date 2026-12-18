'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { createKnowledgeBaseAction } from '../app/knowledge-bases/actions';
import { ArrowRightIcon, CloseIcon, LibraryIcon } from './Icons';
import styles from './new-kb-window.module.css';

type NewKnowledgeBaseCardProps = {
  error?: string;
  onClose?: () => void;
  titleId?: string;
  autoFocusName?: boolean;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.submitBtn} disabled={pending}>
      <span>{pending ? 'Creating…' : 'Create Knowledge Base'}</span>
      <ArrowRightIcon size={15} />
    </button>
  );
}

export function NewKnowledgeBaseCard({
  error,
  onClose,
  titleId = 'new-kb-title',
  autoFocusName = false,
}: NewKnowledgeBaseCardProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocusName) {
      nameInputRef.current?.focus();
    }
  }, [autoFocusName]);

  return (
    <section className={styles.windowCard} aria-labelledby={titleId}>
      <header className={styles.windowHeader}>
        <div className={styles.windowTitleGroup}>
          <span className={styles.windowIconBadge} aria-hidden="true">
            <LibraryIcon size={19} />
          </span>
          <div className={styles.windowHeadingText}>
            <h1 id={titleId} className={styles.windowTitle}>
              New Knowledge Base
            </h1>
            <p className={styles.windowSubtitle}>
              A Knowledge Base holds Notes, Revisions, and scoped discussions.
            </p>
          </div>
        </div>

        {onClose ? (
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close New Knowledge Base window"
            onClick={onClose}
          >
            <CloseIcon size={16} />
          </button>
        ) : (
          <Link href="/" className={styles.closeBtn} aria-label="Back to workspace">
            <CloseIcon size={16} />
          </Link>
        )}
      </header>

      <form action={createKnowledgeBaseAction} className={styles.windowForm}>
        <div className={styles.windowBody}>
          {error ? (
            <p className={styles.errorBanner} role="alert">
              {error}
            </p>
          ) : null}

          <label className={styles.field}>
            <span className={styles.fieldLabelRow}>
              <span className={styles.fieldLabel}>Name</span>
            </span>
            <input
              ref={nameInputRef}
              className={styles.input}
              name="name"
              required
              maxLength={120}
              placeholder="e.g. Distributed Storage Reading"
            />
          </label>

          <label className={styles.field}>
            <span className={styles.fieldLabelRow}>
              <span className={styles.fieldLabel}>Description</span>
              <span className={styles.fieldOptional}>Optional</span>
            </span>
            <textarea
              className={styles.textarea}
              name="description"
              maxLength={1000}
              rows={3}
              placeholder="Reading scope, goals, or guidelines for collaborators..."
            />
          </label>

          <ul className={styles.metaStrip} aria-label="Default Knowledge Base configuration">
            <li className={styles.metaItem}>
              <span className={styles.metaDot} aria-hidden="true" />
              <span>Owner role</span>
            </li>
            <li className={styles.metaItem}>
              <span className={styles.metaDot} aria-hidden="true" />
              <span>Immutable Revisions</span>
            </li>
            <li className={styles.metaItem}>
              <span className={styles.metaDot} aria-hidden="true" />
              <span>Scoped Discussions</span>
            </li>
          </ul>
        </div>

        <footer className={styles.windowFooter}>
          {onClose ? (
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
          ) : (
            <Link href="/" className={styles.cancelBtn}>
              Cancel
            </Link>
          )}
          <SubmitButton />
        </footer>
      </form>
    </section>
  );
}
