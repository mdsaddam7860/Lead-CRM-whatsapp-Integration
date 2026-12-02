'use client';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  title?: string;
  duration?: number;
}

type ToastListener = (toast: ToastItem) => void;

class ToastEmitter {
  private listeners: ToastListener[] = [];

  subscribe(listener: ToastListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  notify(item: ToastItem) {
    this.listeners.forEach((listener) => listener(item));
  }
}

export const toastEmitter = new ToastEmitter();

export function showToast(
  type: 'success' | 'error' | 'info' | 'warning',
  message: string,
  title?: string,
  duration = 3500
) {
  const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  toastEmitter.notify({ id, type, message, title, duration });
}

export const toast = {
  success: (msg: string, title?: string) => showToast('success', msg, title),
  error: (msg: string, title?: string) => showToast('error', msg, title),
  info: (msg: string, title?: string) => showToast('info', msg, title),
  warning: (msg: string, title?: string) => showToast('warning', msg, title),
};
