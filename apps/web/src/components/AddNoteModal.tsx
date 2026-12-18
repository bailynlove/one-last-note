'use client';

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { uploadNoteAction } from '../app/notes/actions';
import { capturePageAction } from '../app/notes/capture-actions';
import styles from './add-note-modal.module.css';
import { ArrowRightIcon, CloseIcon, FileTextIcon, GlobeIcon, PlusIcon, UploadIcon } from './Icons';

type AddNoteTriggerProps = {
  knowledgeBaseId: string;
  returnTo?: string;
};

type AddNoteTab = 'upload' | 'capture';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SubmitButton({ idleLabel, pendingLabel }: { idleLabel: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.submitBtn} disabled={pending}>
      <span>{pending ? pendingLabel : idleLabel}</span>
      <ArrowRightIcon size={15} />
    </button>
  );
}

export function AddNoteTrigger({ knowledgeBaseId, returnTo }: AddNoteTriggerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<AddNoteTab>('upload');
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeModal]);

  useEffect(() => {
    if (!isOpen) return;
    if (tab === 'upload') {
      titleInputRef.current?.focus();
    } else {
      urlInputRef.current?.focus();
    }
  }, [isOpen, tab]);

  const openModal = () => {
    setSelectedFile(null);
    setTab('upload');
    setIsOpen(true);
  };

  return (
    <>
      <button ref={triggerRef} type="button" className={styles.triggerBtn} onClick={openModal}>
        <PlusIcon size={15} />
        <span>Add Note</span>
      </button>

      {isOpen ? (
        <div className={styles.modalLayer}>
          <button
            type="button"
            className={styles.modalBackdrop}
            aria-label="Close Add Note window"
            onClick={closeModal}
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-note-dialog-title"
            className={styles.modalWindow}
          >
            <section className={styles.windowCard}>
              <header className={styles.windowHeader}>
                <div className={styles.windowTitleGroup}>
                  <span className={styles.windowIconBadge} aria-hidden="true">
                    <FileTextIcon size={19} />
                  </span>
                  <div className={styles.windowHeadingText}>
                    <h2 id="add-note-dialog-title" className={styles.windowTitle}>
                      Add Note
                    </h2>
                    <p className={styles.windowSubtitle}>
                      Upload an original file or distill a web page into this Knowledge Base.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.closeBtn}
                  aria-label="Close Add Note window"
                  onClick={closeModal}
                >
                  <CloseIcon size={16} />
                </button>
              </header>

              <div className={styles.tabBarWrap}>
                <div
                  className={styles.tabBar}
                  role="tablist"
                  aria-label="Add Note method"
                  style={{ '--tab-idx': tab === 'upload' ? 0 : 1 } as CSSProperties}
                >
                  <span className={styles.tabThumb} aria-hidden="true" />
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'upload'}
                    className={`${styles.tabBtn} ${tab === 'upload' ? styles.tabBtnActive : ''}`}
                    onClick={() => setTab('upload')}
                  >
                    <UploadIcon size={14} />
                    <span>Upload file</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'capture'}
                    className={`${styles.tabBtn} ${tab === 'capture' ? styles.tabBtnActive : ''}`}
                    onClick={() => setTab('capture')}
                  >
                    <GlobeIcon size={14} />
                    <span>Capture web page</span>
                  </button>
                </div>
              </div>

              {tab === 'upload' ? (
                <form action={uploadNoteAction} className={styles.windowForm}>
                  <input type="hidden" name="knowledgeBaseId" value={knowledgeBaseId} />
                  {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}

                  <div className={styles.windowBody}>
                    <label className={styles.field}>
                      <span className={styles.fieldLabelRow}>
                        <span className={styles.fieldLabel}>Title</span>
                        <span className={styles.fieldOptional}>Optional</span>
                      </span>
                      <input
                        ref={titleInputRef}
                        className={styles.input}
                        name="title"
                        maxLength={200}
                        placeholder="Optional — defaults to filename"
                      />
                    </label>

                    <div className={styles.field}>
                      <span className={styles.fieldLabel}>Original file</span>
                      <label
                        className={`${styles.dropzone} ${
                          selectedFile ? styles.dropzoneSelected : ''
                        }`}
                      >
                        <input
                          className={styles.dropzoneInput}
                          type="file"
                          name="file"
                          required
                          accept=".pdf,.md,.markdown,.txt,.html,.htm,.png,.jpg,.jpeg,.gif,.webp"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            setSelectedFile(file ? { name: file.name, size: file.size } : null);
                          }}
                        />
                        <span className={styles.dropzoneIcon} aria-hidden="true">
                          <UploadIcon size={17} />
                        </span>
                        <span className={styles.dropzoneText}>
                          <span className={styles.dropzoneTitle}>
                            {selectedFile ? selectedFile.name : 'Choose a file to upload'}
                          </span>
                          <span className={styles.dropzoneMeta}>
                            {selectedFile
                              ? `${formatFileSize(selectedFile.size)} · Ready to upload as Revision 1`
                              : 'PDF, Markdown, HTML, Text, Images'}
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>

                  <footer className={styles.windowFooter}>
                    <button type="button" className={styles.cancelBtn} onClick={closeModal}>
                      Cancel
                    </button>
                    <SubmitButton idleLabel="Upload Note" pendingLabel="Uploading…" />
                  </footer>
                </form>
              ) : (
                <form action={capturePageAction} className={styles.windowForm}>
                  <input type="hidden" name="knowledgeBaseId" value={knowledgeBaseId} />
                  {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}

                  <div className={styles.windowBody}>
                    <label className={styles.field}>
                      <span className={styles.fieldLabel}>Page URL</span>
                      <input
                        ref={urlInputRef}
                        className={styles.input}
                        name="url"
                        type="url"
                        required
                        placeholder="https://example.com/article"
                      />
                    </label>

                    <ul className={styles.infoStrip} aria-label="Capture details">
                      <li className={styles.infoItem}>
                        <span className={styles.infoDot} aria-hidden="true" />
                        <span>Distills readable HTML</span>
                      </li>
                      <li className={styles.infoItem}>
                        <span className={styles.infoDot} aria-hidden="true" />
                        <span>Keeps source URL &amp; immutable Revision</span>
                      </li>
                    </ul>
                  </div>

                  <footer className={styles.windowFooter}>
                    <button type="button" className={styles.cancelBtn} onClick={closeModal}>
                      Cancel
                    </button>
                    <SubmitButton idleLabel="Capture page" pendingLabel="Capturing…" />
                  </footer>
                </form>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}
