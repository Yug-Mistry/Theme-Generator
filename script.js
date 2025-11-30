// ============================================
// Core Color Utility Functions
// ============================================

/**
 * Validates if a string is a valid hexadecimal color
 * @param {string} color - The color string to validate
 * @returns {boolean} - True if valid hex color, false otherwise
 */
function isValidHexColor(color) {
  if (typeof color !== 'string') {
    return false;
  }
  
  // Match #RGB or #RRGGBB format
  const hexRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
  return hexRegex.test(color);
}

/**
 * Converts RGB values to hexadecimal color string
 * @param {number} r - Red value (0-255)
 * @param {number} g - Green value (0-255)
 * @param {number} b - Blue value (0-255)
 * @returns {string} - Hexadecimal color string (#RRGGBB)
 */
function rgbToHex(r, g, b) {
  // Ensure values are within valid range
  r = Math.max(0, Math.min(255, Math.round(r)));
  g = Math.max(0, Math.min(255, Math.round(g)));
  b = Math.max(0, Math.min(255, Math.round(b)));
  
  // Convert to hex and pad with zeros if necessary
  const toHex = (value) => {
    const hex = value.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Converts hexadecimal color string to RGB values
 * @param {string} hex - Hexadecimal color string (#RGB or #RRGGBB)
 * @returns {object|null} - Object with r, g, b properties or null if invalid
 */
function hexToRgb(hex) {
  if (!isValidHexColor(hex)) {
    return null;
  }
  
  // Remove the # symbol
  hex = hex.substring(1);
  
  // Expand shorthand form (#RGB to #RRGGBB)
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }
  
  // Parse hex values
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  return { r, g, b };
}

/**
 * Calculates the relative luminance of a color
 * @param {number} r - Red value (0-255)
 * @param {number} g - Green value (0-255)
 * @param {number} b - Blue value (0-255)
 * @returns {number} - Relative luminance value
 */
function getRelativeLuminance(r, g, b) {
  // Convert to 0-1 range
  const [rs, gs, bs] = [r, g, b].map(val => {
    val = val / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  
  // Calculate luminance using WCAG formula
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Calculates the contrast ratio between two colors
 * @param {string} color1 - First color in hex format
 * @param {string} color2 - Second color in hex format
 * @returns {number|null} - Contrast ratio or null if invalid colors
 */
function getContrastRatio(color1, color2) {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  
  if (!rgb1 || !rgb2) {
    return null;
  }
  
  const lum1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
  
  // Ensure lighter color is in numerator
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

// ============================================
// CSS Variable Update System
// ============================================

/**
 * Updates a single CSS variable on the document root
 * @param {string} name - The CSS variable name (e.g., '--color-primary')
 * @param {string} value - The value to set (e.g., '#3b82f6')
 */
function updateCSSVariable(name, value) {
  document.documentElement.style.setProperty(name, value);
}

/**
 * Applies a complete theme object to all CSS variables atomically
 * @param {object} themeObject - Object containing theme colors
 * @param {string} themeObject.primary - Primary color
 * @param {string} themeObject.secondary - Secondary color
 * @param {string} themeObject.background - Background color
 * @param {string} themeObject.text - Text color
 * @param {string} themeObject.surface - Surface color
 */
function applyTheme(themeObject) {
  // CSS variable mapping
  const cssVarMap = {
    primary: '--color-primary',
    secondary: '--color-secondary',
    background: '--color-background',
    text: '--color-text',
    surface: '--color-surface'
  };
  
  // Apply all variables atomically by batching the updates
  // This ensures no intermediate state where some colors are updated and others are not
  const root = document.documentElement;
  
  // Use requestAnimationFrame to ensure atomic visual update
  requestAnimationFrame(() => {
    Object.keys(cssVarMap).forEach(key => {
      if (themeObject[key] !== undefined) {
        root.style.setProperty(cssVarMap[key], themeObject[key]);
      }
    });
  });
}

// ============================================
// Random Theme Generation
// ============================================

/**
 * Generates a random hexadecimal color
 * @returns {string} - Random color in #RRGGBB format
 */
function generateRandomColor() {
  const r = Math.floor(Math.random() * 256);
  const g = Math.floor(Math.random() * 256);
  const b = Math.floor(Math.random() * 256);
  return rgbToHex(r, g, b);
}

/**
 * High-contrast preset theme to use as fallback
 */
const HIGH_CONTRAST_PRESET = {
  primary: '#0066cc',
  secondary: '#6600cc',
  background: '#ffffff',
  text: '#000000',
  surface: '#f5f5f5'
};

/**
 * Generates a complete random theme with contrast validation
 * @returns {object} - Theme object with all required colors
 */
function generateRandomTheme() {
  const MAX_ATTEMPTS = 50;
  let attempts = 0;
  
  while (attempts < MAX_ATTEMPTS) {
    attempts++;
    
    // Generate random colors
    const theme = {
      primary: generateRandomColor(),
      secondary: generateRandomColor(),
      background: generateRandomColor(),
      text: generateRandomColor(),
      surface: generateRandomColor()
    };
    
    // Validate contrast between text and background (most critical)
    const textBgContrast = getContrastRatio(theme.text, theme.background);
    
    // Also check text against surface for form elements
    const textSurfaceContrast = getContrastRatio(theme.text, theme.surface);
    
    // Ensure minimum 4.5:1 contrast ratio for both
    if (textBgContrast >= 4.5 && textSurfaceContrast >= 4.5) {
      return theme;
    }
  }
  
  // Fallback to high-contrast preset if generation fails
  return { ...HIGH_CONTRAST_PRESET };
}

/**
 * Updates all color picker inputs to reflect a theme
 * @param {object} theme - Theme object with color properties
 */
function updateColorPickersFromTheme(theme) {
  const pickerMap = {
    primary: 'color-primary',
    secondary: 'color-secondary',
    background: 'color-background',
    text: 'color-text',
    surface: 'color-surface'
  };
  
  Object.keys(pickerMap).forEach(key => {
    if (theme[key]) {
      const picker = document.getElementById(pickerMap[key]);
      if (picker) {
        picker.value = theme[key];
      }
    }
  });
}

/**
 * Handles random theme generation button click
 */
function handleRandomTheme() {
  const theme = generateRandomTheme();
  applyTheme(theme);
  updateColorPickersFromTheme(theme);
  
  // Disable gradient mode for random themes
  document.body.removeAttribute('data-gradient');
  
  updateCSSOutput();
  announceToScreenReader('Random theme generated and applied');
}

// ============================================
// Gradient Theme Generation
// ============================================

/**
 * Converts RGB values to HSL
 * @param {number} r - Red value (0-255)
 * @param {number} g - Green value (0-255)
 * @param {number} b - Blue value (0-255)
 * @returns {object} - Object with h (0-360), s (0-100), l (0-100) properties
 */
function rgbToHsl(r, g, b) {
  r = r / 255;
  g = g / 255;
  b = b / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  
  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    
    switch (max) {
      case r:
        h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / delta + 2) / 6;
        break;
      case b:
        h = ((r - g) / delta + 4) / 6;
        break;
    }
  }
  
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

/**
 * Converts HSL values to RGB
 * @param {number} h - Hue (0-360)
 * @param {number} s - Saturation (0-100)
 * @param {number} l - Lightness (0-100)
 * @returns {object} - Object with r, g, b properties (0-255)
 */
function hslToRgb(h, s, l) {
  h = h / 360;
  s = s / 100;
  l = l / 100;
  
  let r, g, b;
  
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

/**
 * Generates a gradient theme from a base color
 * @param {string} baseColor - Base color in hex format
 * @returns {object} - Theme object with all required colors
 */
function generateGradientTheme(baseColor) {
  if (!isValidHexColor(baseColor)) {
    // Fallback to a default base color if invalid
    baseColor = '#3b82f6';
  }
  
  // Convert base color to HSL
  const rgb = hexToRgb(baseColor);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  
  // Generate gradient colors with consistent hue relationships
  // Primary: base color
  const primary = baseColor;
  
  // Secondary: shift hue by 30 degrees (analogous color)
  const secondaryHsl = {
    h: (hsl.h + 30) % 360,
    s: hsl.s,
    l: hsl.l
  };
  const secondaryRgb = hslToRgb(secondaryHsl.h, secondaryHsl.s, secondaryHsl.l);
  const secondary = rgbToHex(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b);
  
  // Determine if we should use light or dark theme based on base color lightness
  const useDarkTheme = hsl.l > 50;
  
  let background, text, surface;
  
  if (useDarkTheme) {
    // Dark theme: dark background, light text
    background = '#1a1a1a';
    text = '#f5f5f5';
    surface = '#2a2a2a';
  } else {
    // Light theme: light background, dark text
    background = '#ffffff';
    text = '#1f2937';
    surface = '#f3f4f6';
  }
  
  // Validate contrast ratios
  const textBgContrast = getContrastRatio(text, background);
  const textSurfaceContrast = getContrastRatio(text, surface);
  
  // If contrast is insufficient, adjust text color
  if (textBgContrast < 4.5 || textSurfaceContrast < 4.5) {
    if (useDarkTheme) {
      text = '#ffffff';
    } else {
      text = '#000000';
    }
  }
  
  return {
    primary,
    secondary,
    background,
    text,
    surface
  };
}

/**
 * Handles gradient theme generation button click
 */
function handleGradientTheme() {
  // Generate a new random base color each time for variety
  const baseColor = generateRandomColor();
  
  const theme = generateGradientTheme(baseColor);
  applyTheme(theme);
  updateColorPickersFromTheme(theme);
  
  // Enable gradient mode
  document.body.setAttribute('data-gradient', 'true');
  
  updateCSSOutput();
  announceToScreenReader('Gradient theme generated and applied');
}

// ============================================
// Color Picker Event Handlers
// ============================================

/**
 * CSS variable mapping for color pickers
 */
const COLOR_PICKER_MAP = {
  'color-primary': '--color-primary',
  'color-secondary': '--color-secondary',
  'color-background': '--color-background',
  'color-text': '--color-text',
  'color-surface': '--color-surface'
};

/**
 * Initializes event listeners for all color picker inputs
 */
function initializeColorPickers() {
  // Get all color picker inputs
  Object.keys(COLOR_PICKER_MAP).forEach(pickerId => {
    const colorPicker = document.getElementById(pickerId);
    
    if (colorPicker) {
      // Add input event listener for real-time updates
      colorPicker.addEventListener('input', (event) => {
        handleColorPickerChange(event.target);
      });
      
      // Add change event listener as fallback for browsers that don't support input event
      colorPicker.addEventListener('change', (event) => {
        handleColorPickerChange(event.target);
      });
    }
  });
}

/**
 * Handles color picker change events
 * @param {HTMLInputElement} colorPicker - The color picker input element
 */
function handleColorPickerChange(colorPicker) {
  const pickerId = colorPicker.id;
  const colorValue = colorPicker.value;
  const cssVarName = COLOR_PICKER_MAP[pickerId];
  
  // Validate the color before applying
  if (isValidHexColor(colorValue) && cssVarName) {
    updateCSSVariable(cssVarName, colorValue);
    
    // Disable gradient mode when manually changing colors
    document.body.removeAttribute('data-gradient');
  }
}

// ============================================
// System Color Scheme Detection
// ============================================

/**
 * Light theme preset
 */
const LIGHT_THEME = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  background: '#ffffff',
  text: '#1f2937',
  surface: '#f3f4f6'
};

/**
 * Dark theme preset
 */
const DARK_THEME = {
  primary: '#60a5fa',
  secondary: '#a78bfa',
  background: '#1f2937',
  text: '#f9fafb',
  surface: '#374151'
};

/**
 * Detects the user's system color scheme preference
 * @returns {string} - 'dark' or 'light'
 */
function detectColorScheme() {
  // Check if the browser supports prefers-color-scheme media query
  if (window.matchMedia) {
    // Check for dark mode preference
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    // Check for light mode preference
    if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
  }
  
  // Default to light if no preference is detected
  return 'light';
}

/**
 * Current theme mode ('light' or 'dark')
 */
let currentThemeMode = 'light';

/**
 * Applies the appropriate theme based on system preference
 */
function applySystemTheme() {
  const scheme = detectColorScheme();
  currentThemeMode = scheme;
  const theme = scheme === 'dark' ? DARK_THEME : LIGHT_THEME;
  
  applyTheme(theme);
  updateColorPickersFromTheme(theme);
  
  // Disable gradient mode for system themes
  document.body.removeAttribute('data-gradient');
  
  // Only announce if not initial page load
  if (document.body && !document.body.classList.contains('no-transitions')) {
    announceToScreenReader(`${scheme === 'dark' ? 'Dark' : 'Light'} theme applied based on system preference`);
  }
}

/**
 * Inverts the lightness of a color for dark/light mode toggle
 * @param {string} hexColor - Color in hex format
 * @returns {string} - Inverted color in hex format
 */
function invertColorLightness(hexColor) {
  const rgb = hexToRgb(hexColor);
  if (!rgb) return hexColor;
  
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  
  // Invert lightness: dark becomes light, light becomes dark
  // Keep hue and saturation the same
  const invertedL = 100 - hsl.l;
  
  const invertedRgb = hslToRgb(hsl.h, hsl.s, invertedL);
  return rgbToHex(invertedRgb.r, invertedRgb.g, invertedRgb.b);
}

/**
 * Toggles between light and dark theme by inverting current colors
 */
function handleToggleTheme() {
  // Get current theme from CSS variables
  const currentTheme = getCurrentTheme();
  
  // Invert all colors
  const invertedTheme = {
    primary: invertColorLightness(currentTheme.primary),
    secondary: invertColorLightness(currentTheme.secondary),
    background: invertColorLightness(currentTheme.background),
    text: invertColorLightness(currentTheme.text),
    surface: invertColorLightness(currentTheme.surface)
  };
  
  // Toggle the mode
  currentThemeMode = currentThemeMode === 'light' ? 'dark' : 'light';
  
  applyTheme(invertedTheme);
  updateColorPickersFromTheme(invertedTheme);
  updateCSSOutput();
  announceToScreenReader(`Switched to ${currentThemeMode} theme`);
}

/**
 * Sets up a listener for system color scheme changes
 */
function initializeColorSchemeListener() {
  if (window.matchMedia) {
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Add listener for changes to the color scheme preference
    if (darkModeQuery.addEventListener) {
      darkModeQuery.addEventListener('change', (e) => {
        const scheme = e.matches ? 'dark' : 'light';
        const theme = scheme === 'dark' ? DARK_THEME : LIGHT_THEME;
        
        applyTheme(theme);
        updateColorPickersFromTheme(theme);
        announceToScreenReader(`System preference changed to ${scheme} mode. Theme updated automatically.`);
      });
    }
  }
}

// ============================================
// CSS Export and Clipboard Functionality
// ============================================

/**
 * Gets the current theme colors from CSS variables
 * @returns {object} - Theme object with current colors
 */
function getCurrentTheme() {
  const root = document.documentElement;
  const computedStyle = getComputedStyle(root);
  
  return {
    primary: computedStyle.getPropertyValue('--color-primary').trim(),
    secondary: computedStyle.getPropertyValue('--color-secondary').trim(),
    background: computedStyle.getPropertyValue('--color-background').trim(),
    text: computedStyle.getPropertyValue('--color-text').trim(),
    surface: computedStyle.getPropertyValue('--color-surface').trim()
  };
}

/**
 * Formats a theme object as CSS variable declarations
 * @param {object} theme - Theme object with color properties
 * @param {boolean} includeDarkTheme - Whether to include dark theme variant
 * @returns {string} - Formatted CSS variable declarations
 */
function exportCSSVariables(theme, includeDarkTheme = false) {
  // If no theme provided, get current theme from CSS variables
  if (!theme) {
    theme = getCurrentTheme();
  }
  
  const isGradientMode = document.body.hasAttribute('data-gradient');
  
  // Format as CSS custom properties
  let css = ':root {\n';
  css += `  --color-primary: ${theme.primary};\n`;
  css += `  --color-secondary: ${theme.secondary};\n`;
  css += `  --color-background: ${theme.background};\n`;
  css += `  --color-text: ${theme.text};\n`;
  css += `  --color-surface: ${theme.surface};\n`;
  css += '}\n';
  
  // Add gradient styles if gradient mode is enabled
  if (isGradientMode) {
    css += '\n/* Gradient Styles */\n';
    css += 'body[data-gradient="true"] {\n';
    css += `  background: linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%);\n`;
    css += '  background-attachment: fixed;\n';
    css += '}\n';
    css += '\n';
    css += 'body[data-gradient="true"] .preview-navbar {\n';
    css += `  background: linear-gradient(90deg, ${theme.primary} 0%, ${theme.secondary} 100%);\n`;
    css += '}\n';
    css += '\n';
    css += 'body[data-gradient="true"] .card-header {\n';
    css += `  background: linear-gradient(90deg, ${theme.primary} 0%, ${theme.secondary} 100%);\n`;
    css += '}\n';
  }
  
  // Add dark theme variant if requested
  if (includeDarkTheme) {
    const darkTheme = {
      primary: invertColorLightness(theme.primary),
      secondary: invertColorLightness(theme.secondary),
      background: invertColorLightness(theme.background),
      text: invertColorLightness(theme.text),
      surface: invertColorLightness(theme.surface)
    };
    
    css += '\n/* Dark Theme */\n';
    css += '@media (prefers-color-scheme: dark) {\n';
    css += '  :root {\n';
    css += `    --color-primary: ${darkTheme.primary};\n`;
    css += `    --color-secondary: ${darkTheme.secondary};\n`;
    css += `    --color-background: ${darkTheme.background};\n`;
    css += `    --color-text: ${darkTheme.text};\n`;
    css += `    --color-surface: ${darkTheme.surface};\n`;
    css += '  }\n';
    
    if (isGradientMode) {
      css += '\n';
      css += '  body[data-gradient="true"] {\n';
      css += `    background: linear-gradient(135deg, ${darkTheme.primary} 0%, ${darkTheme.secondary} 100%);\n`;
      css += '  }\n';
      css += '\n';
      css += '  body[data-gradient="true"] .preview-navbar {\n';
      css += `    background: linear-gradient(90deg, ${darkTheme.primary} 0%, ${darkTheme.secondary} 100%);\n`;
      css += '  }\n';
      css += '\n';
      css += '  body[data-gradient="true"] .card-header {\n';
      css += `    background: linear-gradient(90deg, ${darkTheme.primary} 0%, ${darkTheme.secondary} 100%);\n`;
      css += '  }\n';
    }
    
    css += '}\n';
  }
  
  return css;
}

/**
 * Updates the CSS output display with current theme
 */
function updateCSSOutput() {
  const cssOutput = document.getElementById('css-output');
  const darkThemeToggle = document.getElementById('css-theme-toggle');
  
  if (cssOutput) {
    const currentTheme = getCurrentTheme();
    const includeDarkTheme = darkThemeToggle ? darkThemeToggle.checked : false;
    const cssText = exportCSSVariables(currentTheme, includeDarkTheme);
    
    // Update the display
    const codeElement = cssOutput.querySelector('code');
    if (codeElement) {
      codeElement.textContent = cssText;
    } else {
      cssOutput.textContent = cssText;
    }
  }
}

/**
 * Copies text to the system clipboard
 * @param {string} text - Text to copy to clipboard
 * @returns {Promise<boolean>} - Promise that resolves to true if successful, false otherwise
 */
async function copyToClipboard(text) {
  // Check if Clipboard API is available
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Clipboard API failed:', err);
      return false;
    }
  }
  
  // Fallback for browsers without Clipboard API
  return false;
}

/**
 * Displays a message to the user
 * @param {string} message - Message to display
 * @param {string} type - Message type ('success' or 'error')
 */
function showCopyMessage(message, type = 'success') {
  const messageElement = document.getElementById('copy-message');
  if (messageElement) {
    messageElement.textContent = message;
    messageElement.className = `copy-message ${type}`;
    messageElement.style.display = 'block';
    
    // Hide message after 3 seconds
    setTimeout(() => {
      messageElement.style.display = 'none';
    }, 3000);
  }
}

/**
 * Announces a status message to screen readers
 * @param {string} message - Message to announce
 */
function announceToScreenReader(message) {
  const liveRegion = document.getElementById('theme-status-message');
  if (liveRegion) {
    // Clear the message first to ensure it's announced even if the same message is repeated
    liveRegion.textContent = '';
    
    // Use setTimeout to ensure the screen reader picks up the change
    setTimeout(() => {
      liveRegion.textContent = message;
      
      // Clear the message after it's been announced
      setTimeout(() => {
        liveRegion.textContent = '';
      }, 1000);
    }, 100);
  }
}

/**
 * Creates a fallback textarea for manual copying
 * @param {string} text - Text to display in textarea
 */
function showFallbackTextarea(text) {
  const exportSection = document.querySelector('.export-section');
  if (!exportSection) return;
  
  // Check if fallback already exists
  let fallbackContainer = document.getElementById('fallback-copy-container');
  
  if (!fallbackContainer) {
    // Create fallback container
    fallbackContainer = document.createElement('div');
    fallbackContainer.id = 'fallback-copy-container';
    fallbackContainer.className = 'fallback-copy-container';
    
    const label = document.createElement('label');
    label.textContent = 'Copy manually (Clipboard API not available):';
    label.setAttribute('for', 'fallback-textarea');
    
    const textarea = document.createElement('textarea');
    textarea.id = 'fallback-textarea';
    textarea.className = 'fallback-textarea';
    textarea.readOnly = true;
    textarea.setAttribute('aria-label', 'CSS code for manual copying');
    
    fallbackContainer.appendChild(label);
    fallbackContainer.appendChild(textarea);
    
    // Insert after the copy button
    const copyButton = document.getElementById('btn-copy-css');
    if (copyButton) {
      copyButton.parentNode.insertBefore(fallbackContainer, copyButton.nextSibling);
    } else {
      exportSection.appendChild(fallbackContainer);
    }
  }
  
  // Update textarea content
  const textarea = document.getElementById('fallback-textarea');
  if (textarea) {
    textarea.value = text;
    textarea.select();
  }
}

/**
 * Handles the copy to clipboard button click
 */
async function handleCopyCSS() {
  const cssOutput = document.getElementById('css-output');
  const codeElement = cssOutput ? cssOutput.querySelector('code') : null;
  const cssText = codeElement ? codeElement.textContent : (cssOutput ? cssOutput.textContent : exportCSSVariables(getCurrentTheme()));
  
  // Try to copy using Clipboard API
  const success = await copyToClipboard(cssText);
  
  if (success) {
    showCopyMessage('CSS copied to clipboard!', 'success');
  } else {
    // Show fallback textarea for manual copying
    showFallbackTextarea(cssText);
    showCopyMessage('Please copy the CSS manually from the text area below.', 'error');
  }
}

// ============================================
// Accessibility - Reduced Motion Detection
// ============================================

/**
 * Detects if the user prefers reduced motion
 * @returns {boolean} - True if user prefers reduced motion
 */
function prefersReducedMotion() {
  if (window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

/**
 * Applies reduced motion settings if user prefers it
 */
function applyReducedMotionPreference() {
  if (prefersReducedMotion()) {
    // Reduce transition speed for users who prefer reduced motion
    document.documentElement.style.setProperty('--transition-speed', '0.01ms');
  } else {
    // Use normal transition speed
    document.documentElement.style.setProperty('--transition-speed', '300ms');
  }
}

/**
 * Sets up a listener for reduced motion preference changes
 */
function initializeReducedMotionListener() {
  if (window.matchMedia) {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', () => {
        applyReducedMotionPreference();
      });
    }
  }
}

// ============================================
// Keyboard Navigation Support
// ============================================

/**
 * Ensures keyboard navigation works properly for all interactive elements
 */
function initializeKeyboardNavigation() {
  // Add keyboard support for buttons (Enter and Space)
  document.querySelectorAll('button').forEach(button => {
    button.addEventListener('keydown', (e) => {
      // Space key should trigger button click
      if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        button.click();
      }
    });
  });
  
  // Ensure color pickers are keyboard accessible
  document.querySelectorAll('input[type="color"]').forEach(colorPicker => {
    // Add keyboard hint to label
    const label = document.querySelector(`label[for="${colorPicker.id}"]`);
    if (label && !label.querySelector('.keyboard-hint')) {
      const hint = document.createElement('span');
      hint.className = 'visually-hidden keyboard-hint';
      hint.textContent = ' (Use Enter to open color picker)';
      label.appendChild(hint);
    }
  });
}

// ============================================
// Page Load Initialization
// ============================================

// Disable transitions on page load to prevent flicker
document.addEventListener('DOMContentLoaded', () => {
  // Add no-transitions class to body
  document.body.classList.add('no-transitions');
  
  // Apply reduced motion preference
  applyReducedMotionPreference();
  
  // Apply system theme before enabling transitions
  applySystemTheme();
  
  // Remove the class after a short delay to enable transitions
  setTimeout(() => {
    document.body.classList.remove('no-transitions');
  }, 100);
  
  // Initialize color picker event handlers
  initializeColorPickers();
  
  // Initialize random theme button
  const randomThemeBtn = document.getElementById('btn-random-theme');
  if (randomThemeBtn) {
    randomThemeBtn.addEventListener('click', handleRandomTheme);
  }
  
  // Initialize gradient theme button
  const gradientThemeBtn = document.getElementById('btn-gradient-theme');
  if (gradientThemeBtn) {
    gradientThemeBtn.addEventListener('click', handleGradientTheme);
  }
  
  // Initialize theme toggle button
  const toggleThemeBtn = document.getElementById('btn-toggle-theme');
  if (toggleThemeBtn) {
    toggleThemeBtn.addEventListener('click', handleToggleTheme);
  }
  
  // Initialize copy CSS button
  const copyCSSBtn = document.getElementById('btn-copy-css');
  if (copyCSSBtn) {
    copyCSSBtn.addEventListener('click', handleCopyCSS);
  }
  
  // Initialize CSS theme toggle
  const cssThemeToggle = document.getElementById('css-theme-toggle');
  if (cssThemeToggle) {
    cssThemeToggle.addEventListener('change', updateCSSOutput);
  }
  
  // Initialize system color scheme listener for runtime changes
  initializeColorSchemeListener();
  
  // Initialize reduced motion listener
  initializeReducedMotionListener();
  
  // Initialize keyboard navigation support
  initializeKeyboardNavigation();
  
  // Update CSS output display initially
  updateCSSOutput();
  
  // Update CSS output whenever theme changes
  // Listen to color picker changes
  Object.keys(COLOR_PICKER_MAP).forEach(pickerId => {
    const colorPicker = document.getElementById(pickerId);
    if (colorPicker) {
      colorPicker.addEventListener('input', updateCSSOutput);
      colorPicker.addEventListener('change', updateCSSOutput);
    }
  });
});
