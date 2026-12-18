'use client';

import { useState } from 'react';
import { ArrowRightIcon } from '../../components/Icons';
import styles from '../page.module.css';

export type AuthMode = 'password' | 'forgot' | 'register' | 'email-link';

type AuthCardProps = {
  initialMode: AuthMode;
  googleEnabled: boolean;
  signInWithPassword: (formData: FormData) => Promise<void>;
  sendMagicLink: (formData: FormData) => Promise<void>;
  registerAccount: (formData: FormData) => Promise<void>;
  requestReset: (formData: FormData) => Promise<void>;
};

export function AuthCard({
  initialMode,
  googleEnabled,
  signInWithPassword,
  sendMagicLink,
  registerAccount,
  requestReset,
}: AuthCardProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  if (mode === 'forgot') {
    return (
      <section
        key="forgot"
        className={`${styles.authCard} ${styles.cardSwap}`}
        aria-labelledby="forgot-heading"
      >
        <div className={styles.authCardIntro}>
          <h1 className={styles.authCardTitle} id="forgot-heading">
            Reset your password
          </h1>
          <p className={styles.authCardSubtitle}>
            Enter your verified account email and we will send a 30-minute reset link.
          </p>
        </div>

        <form className={styles.authCardForm} action={requestReset}>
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
            <span>Send reset link</span>
            <ArrowRightIcon size={16} />
          </button>
        </form>

        <div className={styles.cardPrompt}>
          <span>Remembered your password?</span>
          <button
            type="button"
            className={styles.inlineLinkBtn}
            onClick={() => setMode('password')}
          >
            Back to sign in
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'register') {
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
            Use at least 9 characters. We will email you a verification link.
          </p>
        </div>

        <form className={styles.authCardForm} action={registerAccount}>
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

        <div className={styles.cardPrompt}>
          <span>Already have an account?</span>
          <button
            type="button"
            className={styles.inlineLinkBtn}
            onClick={() => setMode('password')}
          >
            Back to sign in
          </button>
        </div>
      </section>
    );
  }

  if (mode === 'email-link') {
    return (
      <section
        key="email-link"
        className={`${styles.authCard} ${styles.cardSwap}`}
        aria-labelledby="email-heading"
      >
        <div className={styles.authCardIntro}>
          <h1 className={styles.authCardTitle} id="email-heading">
            Sign in with email link
          </h1>
          <p className={styles.authCardSubtitle}>
            Receive a one-time sign-in link in your inbox. It expires in 15 minutes.
          </p>
        </div>

        <form className={styles.authCardForm} action={sendMagicLink}>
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
            <span>Send sign-in link</span>
            <ArrowRightIcon size={16} />
          </button>
        </form>

        <div className={styles.cardPrompt}>
          <span>Prefer your password?</span>
          <button
            type="button"
            className={styles.inlineLinkBtn}
            onClick={() => setMode('password')}
          >
            Back to sign in
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      key="password"
      className={`${styles.authCard} ${styles.cardSwap}`}
      aria-labelledby="password-heading"
    >
      <div className={styles.authCardIntro}>
        <h1 className={styles.authCardTitle} id="password-heading">
          Welcome back
        </h1>
        <p className={styles.authCardSubtitle}>
          Sign in to return to your Notes and Knowledge Bases.
        </p>
      </div>

      <form className={styles.authCardForm} action={signInWithPassword}>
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
        <div className={styles.field}>
          <div className={styles.fieldHeader}>
            <label htmlFor="login-password">Password</label>
            <button
              type="button"
              className={styles.inlineLinkBtn}
              onClick={() => setMode('forgot')}
            >
              Forgot password?
            </button>
          </div>
          <input
            id="login-password"
            className={styles.input}
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        <button className={styles.authSubmitBtn} type="submit">
          <span>Sign in</span>
          <ArrowRightIcon size={16} />
        </button>
      </form>

      <div className={styles.orDivider}>
        <span>or</span>
      </div>

      <div className={styles.secondaryActions}>
        <button
          type="button"
          className={styles.glassSecondaryBtn}
          onClick={() => setMode('email-link')}
        >
          Sign in with email link
        </button>
        {googleEnabled ? (
          <a className={styles.glassSecondaryBtn} href="/auth/google/start">
            Continue with Google
          </a>
        ) : null}
      </div>

      <div className={styles.cardPrompt}>
        <span>New to One Last Note?</span>
        <button type="button" className={styles.inlineLinkBtn} onClick={() => setMode('register')}>
          Create an account
        </button>
      </div>
    </section>
  );
}
