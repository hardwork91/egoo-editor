// Tema global de Ant Design que fuerza la identidad visual de Egoo Studio.
// Tokens: https://ant.design/docs/react/customize-theme
const SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif'

export const egooTheme = {
  token: {
    colorPrimary: '#fe7f07',
    colorInfo: '#fe7f07',
    colorLink: '#e06f08',
    colorLinkHover: '#fe7f07',
    colorText: '#181714',
    colorTextSecondary: '#5b574f',
    colorTextTertiary: '#8a857c',
    colorTextLightSolid: '#1a1206', // texto sobre botones primarios (naranja) → oscuro
    colorBorder: 'rgba(24,23,20,0.20)',
    colorBorderSecondary: 'rgba(24,23,20,0.10)',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBgLayout: '#E7E4DD',
    colorBgMask: 'rgba(24,23,20,0.45)',
    borderRadius: 8,
    fontFamily: SANS,
    fontSize: 14,
    controlHeight: 36,
    wireframe: false,
  },
  components: {
    Button: {
      fontWeight: 700,
      primaryShadow: '0 6px 16px -8px rgba(254,127,7,0.55)',
      defaultBorderColor: 'rgba(24,23,20,0.20)',
    },
    Input: { activeBorderColor: '#fe7f07', hoverBorderColor: '#fe7f07', activeShadow: '0 0 0 2px rgba(254,127,7,0.15)' },
    InputNumber: { activeBorderColor: '#fe7f07', hoverBorderColor: '#fe7f07', activeShadow: '0 0 0 2px rgba(254,127,7,0.15)' },
    Select: { optionSelectedBg: '#fdeee0', optionSelectedColor: '#181714', activeBorderColor: '#fe7f07', hoverBorderColor: '#fe7f07' },
    Checkbox: { borderRadiusSM: 4 },
    Modal: { borderRadiusLG: 14, contentBg: '#ffffff', headerBg: '#ffffff', titleFontSize: 16 },
    Tooltip: { colorBgSpotlight: '#181714' },
  },
}
