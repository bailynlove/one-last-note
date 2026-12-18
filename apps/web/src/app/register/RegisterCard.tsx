'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon } from '../../components/Icons';
import styles from '../page.module.css';

type RegisterCardProps = {
  initialResend: boolean;
  register: (formData: FormData) => Promise<void>;
  resend: (formData: FormData) => Promise<void>;
};

export function RegisterCard({ initialResend, register, resend }: RegisterCardProps) {
  const [showResend, setShowResend] = useState(initialResend);

  if (showResend) {
    return (
      <section
        key="resend"
        className={`${styles.authCard} ${styles.cardSwap}`}
        aria-labelledby="resend-heading"
      >
        <div className={styles.authCardIntro}>
          <h1 className={styles.authCardTitle} id="resend-heading">
            Resend verification link
          </h1>
          <p className={styles.authCardSubtitle}>
            Enter your account email to receive a fresh 24-hour verification link.
          </p>
        </div>

        <form className={styles.authCardForm} action={resend}>
          <label className={styles.field}>
            <span>Email</span>
            <input
              className={styles.input}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>
          <button className={styles.authSubmitBtn} type="submit">
            <span>Resend verification</span>
            <ArrowRightIcon size={16} />
          </button>
        </form>

        <div className={styles.cardPrompt}>
          <span>Ready to create a new account?</span>
          <button
            type="button"
            className={styles.inlineLinkBtn}
            onClick={() => setShowResend(false)}
          >
            Back to create account
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      key="register"
      className={`${styles.authCard} ${styles.cardSwap}`}
      aria-labelledby="register-heading"
    >
      <div className={styles.authCardIntro}>
        <h1 className={styles.authCardTitle} id="register-heading">
          Create your account
        </h1>
        <p className={styles.authCardSubtitle}>
          Use at least 9 characters for your password. We will email you a verification link.
        </p>
      </div>

      <form className={styles.authCardForm} action={register}>
        <label className={styles.field}>
          <span>Email</span>
          <input
            className={styles.input}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <label className={styles.field}>
          <span>Password</span>
          <input
            className={styles.input}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={9}
            maxLength={128}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Confirm password</span>
          <input
            className={styles.input}
            name="confirmation"
            type="password"
            autoComplete="new-password"
            minLength={9}
            maxLength={128}
            required
          />
        </label>
        <button className={styles.authSubmitBtn} type="submit">
          <span>Create account</span>
          <ArrowRightIcon size={16} />
        </button>
      </form>

      <div className={styles.orDivider}>
        <span>or</span>
      </div>

      <button
        type="button"
        className={styles.glassSecondaryBtn}
        onClick={() => setShowResend(true)}
      >
        Need another verification link?
      </button>

      <div className={styles.cardPrompt}>
        <span>Already have an account?</span>
        <Link href="/login" className={styles.inlineLinkBtn}>
          Sign in
        </Link>
      </div>
    </section>
  );
}
