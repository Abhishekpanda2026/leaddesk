import 'server-only';

export {
  IMPERSONATION_COOKIE_NAME,
  IMPERSONATION_TTL_MS,
  signImpersonationCookie,
  verifyImpersonationCookie,
  type ImpersonationClaims,
} from '@/lib/impersonation-cookie';
