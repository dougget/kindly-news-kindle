import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
/**
 * Lightweight date formatter that avoids Intl object overhead
 * Strictly ES5 compliant
 */
export function formatKindleDate(dateInput: string | number | Date): string {
  var date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'UNKNOWN';
  var months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  var day = date.getDate();
  var month = months[date.getMonth()];
  var year = date.getFullYear();
  return month + ' ' + day + ', ' + year;
}
/**
 * Simple User-Agent detector for Kindle devices and legacy browsers
 */
export function isKindleDevice(): boolean {
  if (typeof window === 'undefined') return false;
  var ua = window.navigator.userAgent.toLowerCase();
  return (
    ua.indexOf('kindle') !== -1 || 
    ua.indexOf('paperwhite') !== -1 || 
    ua.indexOf('silk/') !== -1 ||
    ua.indexOf('android 4.4') !== -1 ||
    ua.indexOf('experimental') !== -1
  );
}
/**
 * Determines whether to use the SPA reader or the Static SSR reader
 */
export function getArticleUrl(username: string, articleId: string, originalUrl: string): string {
  var useLegacy = isKindleDevice() || localStorage.getItem('kindly_force_ssr') === 'true';
  if (useLegacy) {
    return '/p/' + username + '/' + articleId + '?url=' + encodeURIComponent(originalUrl);
  }
  return '/' + username + '/article/' + articleId + '?url=' + encodeURIComponent(originalUrl);
}