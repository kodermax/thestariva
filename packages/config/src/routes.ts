const ROOTS = {
  DASHBOARD: "/",
  AUTH: "/auth",
  SETTINGS: "/settings",
} as const;

export const paths = {
  dashboard: {
    root: ROOTS.DASHBOARD,
  },
  masterclasses: {
    root: "/masterclasses",
    detail: (slug: string) => `/masterclasses/${slug}` as const,
    lesson: (slug: string, lessonId: string) =>
      `/masterclasses/${slug}/lessons/${lessonId}` as const,
  },
  auth: {
    root: ROOTS.AUTH,
    login: `${ROOTS.AUTH}/login`,
    signup: `${ROOTS.AUTH}/signup`,
    otp: `${ROOTS.AUTH}/otp`,
    forgotPassword: `${ROOTS.AUTH}/forgot-password`,
    resetPassword: `${ROOTS.AUTH}/reset-password`,
  },
  admin: {
    root: "/admin",
    users: "/admin/users",
    user: (id: string) => `/admin/users/${id}` as const,
    masterclasses: "/admin/masterclasses",
    masterclassNew: "/admin/masterclasses/new",
    masterclass: (id: string) => `/admin/masterclasses/${id}` as const,
  },
  settings: {
    root: ROOTS.SETTINGS,
    profile: `${ROOTS.SETTINGS}/profile`,
    security: `${ROOTS.SETTINGS}/security`,
  },
} as const;
