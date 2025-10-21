// Global theme configuration for consistent styling across the app

export const theme = {
  colors: {
    // Primary dark grey palette
    primary: {
      900: '#1a202c', // Darkest
      800: '#2d3748',
      700: '#4a5568',
      600: '#718096',
      500: '#a0aec0',
      400: '#cbd5e0',
      300: '#e2e8f0',
      200: '#edf2f7',
      100: '#f7fafc', // Lightest
    },
    
    // Accent orange (warm professional accent)
    accent: {
      700: '#c2410c',
      600: '#ea580c',
      500: '#f97316',
      400: '#fb923c',
      300: '#fdba74',
      50: '#fff7ed',
    },
    
    // Background colors
    background: {
      dark: '#1a202c',
      main: '#2d3748',
      light: '#4a5568',
      white: '#ffffff',
      grey: '#f7fafc',
    },
    
    // Text colors
    text: {
      primary: '#ffffff',
      secondary: '#a0aec0',
      tertiary: '#718096',
      dark: '#2d3748',
    },
    
    // Status colors
    success: '#48bb78',
    warning: '#ed8936',
    error: '#f56565',
    info: '#718096',
  },
  
  // Common component styles
  components: {
    card: {
      backgroundColor: '#2d3748',
      borderColor: '#4a5568',
    },
    
    input: {
      backgroundColor: '#4a5568',
      borderColor: '#718096',
      borderColorHover: '#e2e8f0',
      borderColorFocus: '#f97316',
      textColor: '#ffffff',
      labelColor: '#a0aec0',
      placeholderColor: 'rgba(255, 255, 255, 0.5)',
    },
    
    button: {
      primary: {
        backgroundColor: '#f97316',
        backgroundColorHover: '#ea580c',
        color: '#ffffff',
      },
      secondary: {
        backgroundColor: '#718096',
        backgroundColorHover: '#4a5568',
        color: '#ffffff',
      },
      outline: {
        borderColor: '#f97316',
        color: '#f97316',
        backgroundColorHover: 'rgba(249, 115, 22, 0.1)',
      },
    },
  },
  
  // Spacing and sizing
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  
  // Border radius
  borderRadius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
  },
  
  // Typography
  typography: {
    fontSize: {
      xs: '12px',
      sm: '14px',
      md: '16px',
      lg: '18px',
      xl: '20px',
      xxl: '24px',
    },
  },
};

// Helper function to get form field styles
export const getFormFieldStyles = () => ({
  '& .MuiInputLabel-root': { 
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSize.md,
  },
  '& .MuiOutlinedInput-root': {
    backgroundColor: theme.colors.primary[700],
    color: theme.colors.text.primary,
    '& fieldset': { 
      borderColor: theme.colors.primary[600],
    },
    '&:hover fieldset': { 
      borderColor: theme.colors.primary[300],
    },
    '&.Mui-focused fieldset': { 
      borderColor: theme.colors.accent[500],
      borderWidth: '2px',
    },
  },
  '& .MuiFormHelperText-root': {
    color: theme.colors.error,
  },
  '& .MuiSelect-icon': { 
    color: theme.colors.text.secondary,
  },
});

// Helper function to get card styles
export const getCardStyles = (variant = 'default') => {
  const styles = {
    default: {
      backgroundColor: theme.colors.background.main,
      color: theme.colors.text.primary,
      borderRadius: theme.borderRadius.lg,
    },
    light: {
      backgroundColor: theme.colors.background.white,
      color: theme.colors.text.dark,
      borderRadius: theme.borderRadius.lg,
      border: `1px solid ${theme.colors.primary[300]}`,
    },
  };
  
  return styles[variant] || styles.default;
};

export default theme;
