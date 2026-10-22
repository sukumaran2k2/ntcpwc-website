import { useTheme } from 'styled-components';

// Reference data-viz blue (categorical slot 1), stepped separately for each surface.
const SERIES = { light: '#2a78d6', dark: '#3987e5' };
const STATUS = { good: '#0ca30c', critical: '#d03b3b' };

function isDarkSurface(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const luminance = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return luminance < 0.5;
}

export function useChartTheme() {
  const colors = useTheme()?.colors ?? {};
  const dark = isDarkSurface(colors.neutral0);
  return {
    dark,
    surface: colors.neutral0 ?? '#ffffff',
    ink: colors.neutral800 ?? '#32324d',
    inkSecondary: colors.neutral600 ?? '#666687',
    muted: colors.neutral500 ?? '#8e8ea9',
    grid: colors.neutral150 ?? '#eaeaef',
    border: colors.neutral200 ?? '#dcdce4',
    series: dark ? SERIES.dark : SERIES.light,
    ...STATUS,
  };
}
