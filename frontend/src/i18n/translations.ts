// ─────────────────────────────────────────────────────────────────
// i18n — Translations Dictionary
// Multi-Agent Workforce
// Supported locales: en (base), fr, ar
// Fallback rule: any missing key returns the English value.
// ─────────────────────────────────────────────────────────────────

export type Language = 'en' | 'fr' | 'ar';

const en = {
  // ── Nav / Sidebar ─────────────────────────────────────────────
  'nav.dashboard': 'Dashboard',
  'nav.agents': 'Agents',
  'nav.workflows': 'Workflows',
  'nav.tasks': 'Tasks',
  'nav.team': 'Team',
  'nav.settings': 'Settings',
  'nav.invitations': 'Invitations',
  'nav.organizations': 'Organizations',

  // ── Dashboard Header ──────────────────────────────────────────
  'dashboard.greeting.morning': 'Good morning',
  'dashboard.greeting.afternoon': 'Good afternoon',
  'dashboard.greeting.evening': 'Good evening',
  'dashboard.subtitle': 'Here\'s what\'s happening with your AI workforce today.',

  // ── KPI Cards ─────────────────────────────────────────────────
  'kpi.activeAgents': 'Active Agents',
  'kpi.workflows': 'Workflows',
  'kpi.tasks': 'Tasks Today',
  'kpi.teamMembers': 'Team Members',

  // ── Agent Orchestration ───────────────────────────────────────
  'orchestration.title': 'Agent Orchestration',
  'orchestration.subtitle': 'Live workflow topology',
  'orchestration.status.active': 'Active',
  'orchestration.status.idle': 'Idle',
  'orchestration.status.error': 'Error',
  'orchestration.status.queued': 'Queued',

  // ── Execution Overview ────────────────────────────────────────
  'execution.title': 'Execution Overview',
  'execution.subtitle': 'Last 7 days',
  'execution.successRate': 'Success Rate',
  'execution.totalExecutions': 'Total Executions',
  'execution.completed': 'Completed',
  'execution.failed': 'Failed',
  'execution.pending': 'Pending',

  // ── Notifications ─────────────────────────────────────────────
  'notifications.title': 'Notifications',
  'notifications.viewAll': 'View all',
  'notifications.markAllRead': 'Mark all read',
  'notifications.empty': 'No new notifications',

  // ── Quick Actions ─────────────────────────────────────────────
  'quickActions.title': 'Quick Actions',
  'quickActions.createAgent': 'Create Agent',
  'quickActions.newWorkflow': 'New Workflow',
  'quickActions.createTask': 'Create Task',
  'quickActions.inviteMember': 'Invite Member',
  'quickActions.comingSoon': 'Coming soon',
  'quickActions.notAvailable': 'Action not available in current release',

  // ── Recent Tasks ──────────────────────────────────────────────
  'tasks.title': 'Recent Tasks',
  'tasks.viewAll': 'View all',
  'tasks.name': 'Task',
  'tasks.agent': 'Agent',
  'tasks.status': 'Status',
  'tasks.duration': 'Duration',
  'tasks.started': 'Started',
  'tasks.empty': 'No recent tasks',
  'tasks.status.completed': 'Completed',
  'tasks.status.running': 'Running',
  'tasks.status.failed': 'Failed',
  'tasks.status.pending': 'Pending',
  'tasks.status.queued': 'Queued',

  // ── Team Members ──────────────────────────────────────────────
  'team.title': 'Team Members',
  'team.viewAll': 'View all',
  'team.empty': 'No members found in this organization.',
  'team.error': 'Could not load team members.',
  'team.role.owner': 'Owner',
  'team.role.admin': 'Admin',
  'team.role.manager': 'Manager',
  'team.role.employee': 'Employee',

  // ── Pending Invitations ───────────────────────────────────────
  'invitations.title': 'Pending Invitations',
  'invitations.empty': 'No pending invitations for this organization.',
  'invitations.error': 'Could not load invitations.',
  'invitations.resendAll': 'Resend All',
  'invitations.resendAllTooltip': 'Action not available in current release',
  'invitations.email': 'Email',
  'invitations.role': 'Role',
  'invitations.sentBy': 'Sent by',
  'invitations.expiresAt': 'Expires',

  // ── Topbar ───────────────────────────────────────────────────
  'topbar.search': 'Search…',
  'topbar.toggleSidebar': 'Toggle sidebar',
  'topbar.openMenu': 'Open menu',

  // ── Language Switcher ─────────────────────────────────────────
  'lang.en': 'English',
  'lang.fr': 'Français',
  'lang.ar': 'العربية',

  // ── Theme ─────────────────────────────────────────────────────
  'theme.light': 'Light mode',
  'theme.dark': 'Dark mode',

  // ── Footer ────────────────────────────────────────────────────
  'footer.copyright': '© 2025 Multi-Agent Workforce. All rights reserved.',
  'footer.version': 'Version',
} as const;

type BaseTranslations = typeof en;
export type TranslationKey = keyof BaseTranslations;
type PartialTranslations = Partial<Record<TranslationKey, string>>;

const fr: PartialTranslations = {
  // Nav
  'nav.dashboard': 'Tableau de bord',
  'nav.agents': 'Agents',
  'nav.workflows': 'Workflows',
  'nav.tasks': 'Tâches',
  'nav.team': 'Équipe',
  'nav.settings': 'Paramètres',
  'nav.invitations': 'Invitations',
  'nav.organizations': 'Organisations',

  // Header
  'dashboard.greeting.morning': 'Bonjour',
  'dashboard.greeting.afternoon': 'Bon après-midi',
  'dashboard.greeting.evening': 'Bonsoir',
  'dashboard.subtitle': 'Voici ce qui se passe avec votre IA aujourd\'hui.',

  // KPIs
  'kpi.activeAgents': 'Agents actifs',
  'kpi.workflows': 'Workflows',
  'kpi.tasks': 'Tâches aujourd\'hui',
  'kpi.teamMembers': 'Membres',

  // Orchestration
  'orchestration.title': 'Orchestration des agents',
  'orchestration.subtitle': 'Topologie en temps réel',
  'orchestration.status.active': 'Actif',
  'orchestration.status.idle': 'Inactif',
  'orchestration.status.error': 'Erreur',
  'orchestration.status.queued': 'En attente',

  // Execution
  'execution.title': 'Vue d\'exécution',
  'execution.subtitle': '7 derniers jours',
  'execution.successRate': 'Taux de succès',
  'execution.totalExecutions': 'Total',
  'execution.completed': 'Réussis',
  'execution.failed': 'Échoués',
  'execution.pending': 'En attente',

  // Notifications
  'notifications.title': 'Notifications',
  'notifications.viewAll': 'Tout voir',
  'notifications.markAllRead': 'Tout marquer comme lu',
  'notifications.empty': 'Aucune nouvelle notification',

  // Quick Actions
  'quickActions.title': 'Actions rapides',
  'quickActions.createAgent': 'Créer un agent',
  'quickActions.newWorkflow': 'Nouveau workflow',
  'quickActions.createTask': 'Créer une tâche',
  'quickActions.inviteMember': 'Inviter un membre',
  'quickActions.comingSoon': 'Bientôt disponible',

  // Tasks
  'tasks.title': 'Tâches récentes',
  'tasks.viewAll': 'Tout voir',
  'tasks.empty': 'Aucune tâche récente',
  'tasks.status.completed': 'Terminée',
  'tasks.status.running': 'En cours',
  'tasks.status.failed': 'Échouée',
  'tasks.status.pending': 'En attente',
  'tasks.status.queued': 'Planifiée',

  // Team
  'team.title': 'Membres de l\'équipe',
  'team.viewAll': 'Tout voir',
  'team.empty': 'Aucun membre trouvé dans cette organisation.',
  'team.error': 'Impossible de charger les membres.',

  // Invitations
  'invitations.title': 'Invitations en attente',
  'invitations.empty': 'Aucune invitation en attente.',
  'invitations.error': 'Impossible de charger les invitations.',
  'invitations.resendAll': 'Tout renvoyer',

  // Topbar
  'topbar.search': 'Rechercher…',

  // Lang
  'lang.en': 'English',
  'lang.fr': 'Français',
  'lang.ar': 'العربية',

  // Footer
  'footer.copyright': '© 2025 Multi-Agent Workforce. Tous droits réservés.',
};

const ar: PartialTranslations = {
  // Nav
  'nav.dashboard': 'لوحة التحكم',
  'nav.agents': 'الوكلاء',
  'nav.workflows': 'سير العمل',
  'nav.tasks': 'المهام',
  'nav.team': 'الفريق',
  'nav.settings': 'الإعدادات',
  'nav.invitations': 'الدعوات',
  'nav.organizations': 'المنظمات',

  // Header
  'dashboard.greeting.morning': 'صباح الخير',
  'dashboard.greeting.afternoon': 'مساء الخير',
  'dashboard.greeting.evening': 'مساء الخير',
  'dashboard.subtitle': 'إليك ما يحدث مع فريق الذكاء الاصطناعي اليوم.',

  // KPIs
  'kpi.activeAgents': 'الوكلاء النشطون',
  'kpi.workflows': 'سير العمل',
  'kpi.tasks': 'مهام اليوم',
  'kpi.teamMembers': 'أعضاء الفريق',

  // Orchestration
  'orchestration.title': 'تنسيق الوكلاء',
  'orchestration.subtitle': 'الطوبولوجيا المباشرة',
  'orchestration.status.active': 'نشط',
  'orchestration.status.idle': 'خامل',
  'orchestration.status.error': 'خطأ',
  'orchestration.status.queued': 'في الانتظار',

  // Execution
  'execution.title': 'نظرة على التنفيذ',
  'execution.subtitle': 'آخر 7 أيام',
  'execution.successRate': 'معدل النجاح',
  'execution.totalExecutions': 'إجمالي التنفيذات',
  'execution.completed': 'مكتملة',
  'execution.failed': 'فاشلة',
  'execution.pending': 'معلقة',

  // Notifications
  'notifications.title': 'الإشعارات',
  'notifications.viewAll': 'عرض الكل',
  'notifications.markAllRead': 'تحديد الكل كمقروء',
  'notifications.empty': 'لا توجد إشعارات جديدة',

  // Quick Actions
  'quickActions.title': 'إجراءات سريعة',
  'quickActions.createAgent': 'إنشاء وكيل',
  'quickActions.newWorkflow': 'سير عمل جديد',
  'quickActions.createTask': 'إنشاء مهمة',
  'quickActions.inviteMember': 'دعوة عضو',
  'quickActions.comingSoon': 'قريباً',

  // Tasks
  'tasks.title': 'المهام الأخيرة',
  'tasks.viewAll': 'عرض الكل',
  'tasks.empty': 'لا توجد مهام أخيرة',
  'tasks.status.completed': 'مكتملة',
  'tasks.status.running': 'تعمل',
  'tasks.status.failed': 'فاشلة',
  'tasks.status.pending': 'معلقة',
  'tasks.status.queued': 'مجدولة',

  // Team
  'team.title': 'أعضاء الفريق',
  'team.viewAll': 'عرض الكل',
  'team.empty': 'لا يوجد أعضاء في هذه المنظمة.',
  'team.error': 'تعذر تحميل أعضاء الفريق.',

  // Invitations
  'invitations.title': 'الدعوات المعلقة',
  'invitations.empty': 'لا توجد دعوات معلقة.',
  'invitations.error': 'تعذر تحميل الدعوات.',
  'invitations.resendAll': 'إعادة الإرسال',

  // Topbar
  'topbar.search': 'بحث…',

  // Lang
  'lang.en': 'English',
  'lang.fr': 'Français',
  'lang.ar': 'العربية',

  // Footer
  'footer.copyright': '© 2025 منصة القوى العاملة متعددة الوكلاء. جميع الحقوق محفوظة.',
};

export const translations: Record<Language, BaseTranslations | PartialTranslations> = {
  en,
  fr,
  ar,
};
