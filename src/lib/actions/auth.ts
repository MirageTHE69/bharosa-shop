'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { AuthError } from 'next-auth';
import { getCurrentUser, signIn as nextAuthSignIn, signOut as nextAuthSignOut } from '@/lib/auth';
import { connectDB } from '@/lib/db/connect';
import { User } from '@/lib/db/models/User';

export interface ActionResult {
  error?: string;
}

export interface ChangePasswordResult extends ActionResult {
  updated?: boolean;
}

const SERVER_TROUBLE = "We couldn't reach our servers just now. Please try again in a moment.";

function localRedirect(value: string): string {
  const origin = 'https://bharosa.shop';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  try {
    const url = new URL(value, origin);
    if (url.origin === origin && !url.pathname.startsWith('//')) {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    return '/';
  }
  return '/';
}

export async function signUp(_prevState: ActionResult, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const fullName = String(formData.get('fullName') ?? '').trim();

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return { error: 'An account with this email already exists.' };
    }

    const password_hash = await bcrypt.hash(password, 10);
    await User.create({ email, password_hash, full_name: fullName || null });
  } catch (err) {
    console.error('Sign-up failed:', err);
    return { error: SERVER_TROUBLE };
  }

  await nextAuthSignIn('credentials', { email, password, redirect: false });
  redirect('/');
}

export async function signIn(_prevState: ActionResult, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const redirectTo = String(formData.get('redirect') ?? '/');

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  try {
    await nextAuthSignIn('credentials', { email, password, redirect: false });
  } catch (err) {
    // Only a rejected email/password is the user's fault; anything else
    // (e.g. the database being briefly unreachable) must not say "invalid".
    if (err instanceof AuthError && err.type === 'CredentialsSignin') {
      return { error: 'Invalid email or password.' };
    }
    console.error('Sign-in failed:', err);
    return { error: SERVER_TROUBLE };
  }

  // Farmers and admins signing in from the plain sign-in page go to their panel.
  let destination = localRedirect(redirectTo);
  if (destination === '/') {
    try {
      await connectDB();
      const account = await User.findOne({ email }).select('role').lean<{ role?: string }>();
      if (account?.role === 'admin') destination = '/admin/dashboard';
      else if (account?.role === 'vendor') destination = '/vendor/dashboard';
    } catch {
      // Fall back to the homepage if the role can't be read.
    }
  }
  redirect(destination);
}

export async function signOut() {
  await nextAuthSignOut({ redirect: false });
  redirect('/');
}

export async function changePassword(
  _prevState: ChangePasswordResult,
  formData: FormData
): Promise<ChangePasswordResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { error: 'Sign in again to change your password.' };

  const currentPassword = formData.get('currentPassword');
  const newPassword = formData.get('newPassword');
  const confirmPassword = formData.get('confirmPassword');

  if (typeof currentPassword !== 'string' || !currentPassword) {
    return { error: 'Enter your current password.' };
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6 || bcrypt.truncates(newPassword)) {
    return { error: 'Use at least 6 characters and no more than 72 UTF-8 bytes.' };
  }
  if (newPassword !== confirmPassword) {
    return { error: 'The new passwords do not match.' };
  }

  try {
    if (!(await connectDB())) return { error: SERVER_TROUBLE };
    const user = await User.findById(currentUser.id).select('password_hash').lean();
    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      return { error: 'Your current password is incorrect.' };
    }
    if (await bcrypt.compare(newPassword, user.password_hash)) {
      return { error: 'Choose a password different from your current password.' };
    }

    const password_hash = await bcrypt.hash(newPassword, 10);
    const result = await User.updateOne(
      { _id: user._id, password_hash: user.password_hash },
      { $set: { password_hash } }
    );
    if (!result.modifiedCount) return { error: 'Your password changed. Try again with your current password.' };
    return { updated: true };
  } catch {
    console.error('Could not update account password');
    return { error: SERVER_TROUBLE };
  }
}
