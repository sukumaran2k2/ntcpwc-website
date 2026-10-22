import { ChartBubble, Cog, Pencil, TrendUp } from '@strapi/icons';

export default {
  config: {
    locales: [],
  },

  register(app) {
    // ── Home page widgets ──
    app.widgets.register([
      {
        id: 'site-visits',
        pluginId: 'analytics',
        title: { id: 'analytics.widget.title', defaultMessage: 'Website visits' },
        icon: TrendUp,
        link: { label: { id: 'analytics.widget.link', defaultMessage: 'Open site analytics' }, href: '/site-analytics' },
        component: async () => (await import('./analytics/VisitsWidget')).default,
      },
      {
        id: 'needs-review',
        pluginId: 'ops',
        title: { id: 'ops.widget.review', defaultMessage: 'Needs review' },
        icon: Pencil,
        link: { label: { id: 'ops.widget.review.link', defaultMessage: 'Open website tools' }, href: '/website-tools' },
        component: async () => (await import('./ops/NeedsReviewWidget')).default,
      },
    ]);

    // ── Menu pages ──
    app.addMenuLink({
      to: 'site-analytics',
      icon: ChartBubble,
      intlLabel: { id: 'analytics.menu', defaultMessage: 'Site analytics' },
      permissions: [{ action: 'plugin::analytics.read', subject: null }],
      Component: () => import('./analytics/AnalyticsPage'),
    });
    app.addMenuLink({
      to: 'website-tools',
      icon: Cog,
      intlLabel: { id: 'ops.menu', defaultMessage: 'Website tools' },
      permissions: [{ action: 'plugin::ops.read', subject: null }],
      Component: () => import('./ops/ToolsPage'),
    });
  },

  bootstrap() {},
};
