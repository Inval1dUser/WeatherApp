import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'class',
  },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          main: '#38372b',
          contrastText: '#F7F5EA',
        },
        secondary: {
          main: '#615E4C',
          contrastText: '#F7F5EA',
        },
        background: {
          default: '#E8E4C9',
          paper: '#F7F5EA',
        },
        text: {
          primary: '#180423',
          secondary: '#594D61',
        },
        divider: 'rgba(24, 4, 35, 0.14)',
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#670F74',
          contrastText: '#E8E4C9',
        },
        secondary: {
          main: '#898672',
          contrastText: '#180423',
        },
        background: {
          default: '#180423',
          paper: '#2d2731',
        },
        text: {
          primary: '#E8E4C9',
          secondary: '#898672',
        },
        divider: 'rgba(137, 134, 114, 0.28)',
      },
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontSize: '2.5rem', fontWeight: 600 },
  },
  shape: { borderRadius: 5 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: 'none' } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          "&.Mui-selected": {
            color: theme.vars.palette.primary.contrastText,
            backgroundColor: theme.vars.palette.primary.main,
            "&:hover": {
              backgroundColor: theme.vars.palette.primary.dark,
            },
          },
        }),
      },
    },
  },
});

export default theme;