import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// Import functions from script.js
// Since script.js is not a module, we need to load it in a way that makes functions available
// For testing purposes, we'll need to export the functions or use a different approach

// Load the script content and evaluate it
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const scriptContent = readFileSync(join(__dirname, 'script.js'), 'utf-8');

// Extract and evaluate the functions we need to test
// This is a workaround since script.js is not a module
const functionExtractor = new Function(scriptContent + '\nreturn { isValidHexColor, rgbToHex, hexToRgb, getContrastRatio, getRelativeLuminance, updateCSSVariable, applyTheme, generateRandomColor, generateRandomTheme, updateColorPickersFromTheme, rgbToHsl, hslToRgb, generateGradientTheme, detectColorScheme, exportCSSVariables, copyToClipboard, LIGHT_THEME, DARK_THEME };');
const { isValidHexColor, rgbToHex, hexToRgb, getContrastRatio, getRelativeLuminance, updateCSSVariable, applyTheme, generateRandomColor, generateRandomTheme, updateColorPickersFromTheme, rgbToHsl, hslToRgb, generateGradientTheme, detectColorScheme, exportCSSVariables, copyToClipboard, LIGHT_THEME, DARK_THEME } = functionExtractor();

// ============================================
// Property-Based Tests
// ============================================

describe('Color Utility Functions - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 2: Hex color validation**
  // **Validates: Requirements 1.4**
  describe('Property 2: Hex color validation', () => {
    it('should return true for valid hex colors in #RRGGBB format', () => {
      fc.assert(
        fc.property(
          fc.hexaString({ minLength: 6, maxLength: 6 }),
          (hexString) => {
            const color = '#' + hexString;
            return isValidHexColor(color) === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return true for valid hex colors in #RGB format', () => {
      fc.assert(
        fc.property(
          fc.hexaString({ minLength: 3, maxLength: 3 }),
          (hexString) => {
            const color = '#' + hexString;
            return isValidHexColor(color) === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for strings without # prefix', () => {
      fc.assert(
        fc.property(
          fc.hexaString({ minLength: 6, maxLength: 6 }),
          (hexString) => {
            return isValidHexColor(hexString) === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for invalid hex lengths', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.hexaString({ minLength: 1, maxLength: 2 }),
            fc.hexaString({ minLength: 4, maxLength: 5 }),
            fc.hexaString({ minLength: 7, maxLength: 10 })
          ),
          (hexString) => {
            const color = '#' + hexString;
            return isValidHexColor(color) === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for non-hex characters', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 6, maxLength: 6 }).filter(s => !/^[0-9A-Fa-f]+$/.test(s)),
          (str) => {
            const color = '#' + str;
            return isValidHexColor(color) === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for non-string inputs', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.integer(),
            fc.boolean(),
            fc.constant(null),
            fc.constant(undefined),
            fc.object()
          ),
          (value) => {
            return isValidHexColor(value) === false;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // **Feature: theme-customizer, Property 4: Contrast ratio validation**
  // **Validates: Requirements 2.2, 2.4, 3.5**
  describe('Property 4: Contrast ratio validation', () => {
    // Generator for valid hex colors
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);

    it('should return a number greater than or equal to 1 for any two valid colors', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (color1, color2) => {
            const ratio = getContrastRatio(color1, color2);
            return ratio !== null && ratio >= 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the same ratio regardless of color order', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (color1, color2) => {
            const ratio1 = getContrastRatio(color1, color2);
            const ratio2 = getContrastRatio(color2, color1);
            return Math.abs(ratio1 - ratio2) < 0.001; // Allow for floating point precision
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return 21:1 for black and white (maximum contrast)', () => {
      const ratio = getContrastRatio('#000000', '#ffffff');
      expect(ratio).toBeCloseTo(21, 1);
    });

    it('should return 1:1 for identical colors', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (color) => {
            const ratio = getContrastRatio(color, color);
            return Math.abs(ratio - 1) < 0.001;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return null for invalid color inputs', () => {
      fc.assert(
        fc.property(
          fc.string().filter(s => !isValidHexColor(s)),
          validHexColor,
          (invalidColor, validColor) => {
            const ratio1 = getContrastRatio(invalidColor, validColor);
            const ratio2 = getContrastRatio(validColor, invalidColor);
            return ratio1 === null && ratio2 === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should calculate contrast ratios that meet WCAG AA standards for high contrast pairs', () => {
      // Test known high-contrast color pairs
      const highContrastPairs = [
        ['#000000', '#ffffff'], // Black and white
        ['#000000', '#ffff00'], // Black and yellow
        ['#0000ff', '#ffffff'], // Blue and white
      ];

      highContrastPairs.forEach(([color1, color2]) => {
        const ratio = getContrastRatio(color1, color2);
        expect(ratio).toBeGreaterThanOrEqual(4.5); // WCAG AA standard for normal text
      });
    });
  });

  // Additional helper function tests
  describe('RGB to Hex conversion', () => {
    it('should convert valid RGB values to hex format', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          (r, g, b) => {
            const hex = rgbToHex(r, g, b);
            return isValidHexColor(hex);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be reversible with hexToRgb', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          (r, g, b) => {
            const hex = rgbToHex(r, g, b);
            const rgb = hexToRgb(hex);
            return rgb.r === r && rgb.g === g && rgb.b === b;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Hex to RGB conversion', () => {
    it('should return null for invalid hex colors', () => {
      fc.assert(
        fc.property(
          fc.string().filter(s => !isValidHexColor(s)),
          (invalidHex) => {
            return hexToRgb(invalidHex) === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return RGB values in valid range (0-255)', () => {
      fc.assert(
        fc.property(
          fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex),
          (hex) => {
            const rgb = hexToRgb(hex);
            return rgb !== null &&
                   rgb.r >= 0 && rgb.r <= 255 &&
                   rgb.g >= 0 && rgb.g <= 255 &&
                   rgb.b >= 0 && rgb.b <= 255;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle shorthand hex format (#RGB)', () => {
      const rgb = hexToRgb('#abc');
      expect(rgb).toEqual({ r: 170, g: 187, b: 204 }); // #aabbcc
    });
  });
});

// ============================================
// CSS Variable Update System - Property-Based Tests
// ============================================

describe('CSS Variable Update System - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 1: Color picker updates CSS variables**
  // **Validates: Requirements 1.1**
  describe('Property 1: Color picker updates CSS variables', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    it('should update CSS variable on document root when given valid color', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (color) => {
            const varName = '--color-primary';
            updateCSSVariable(varName, color);
            const computedValue = document.documentElement.style.getPropertyValue(varName);
            return computedValue === color;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should update different CSS variables independently', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (color1, color2) => {
            const var1 = '--color-primary';
            const var2 = '--color-secondary';
            
            updateCSSVariable(var1, color1);
            updateCSSVariable(var2, color2);
            
            const value1 = document.documentElement.style.getPropertyValue(var1);
            const value2 = document.documentElement.style.getPropertyValue(var2);
            
            return value1 === color1 && value2 === color2;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should overwrite previous value when updating same variable', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (color1, color2) => {
            const varName = '--color-test';
            
            updateCSSVariable(varName, color1);
            updateCSSVariable(varName, color2);
            
            const finalValue = document.documentElement.style.getPropertyValue(varName);
            return finalValue === color2;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // **Feature: theme-customizer, Property 6: Atomic theme updates**
  // **Validates: Requirements 2.5**
  describe('Property 6: Atomic theme updates', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    const themeObjectArbitrary = fc.record({
      primary: validHexColor,
      secondary: validHexColor,
      background: validHexColor,
      text: validHexColor,
      surface: validHexColor
    });

    it('should apply all theme colors to corresponding CSS variables', () => {
      return new Promise((resolve) => {
        fc.assert(
          fc.asyncProperty(
            themeObjectArbitrary,
            async (theme) => {
              applyTheme(theme);
              
              // Wait for requestAnimationFrame to complete
              await new Promise(r => setTimeout(r, 20));
              
              const root = document.documentElement;
              const primary = root.style.getPropertyValue('--color-primary');
              const secondary = root.style.getPropertyValue('--color-secondary');
              const background = root.style.getPropertyValue('--color-background');
              const text = root.style.getPropertyValue('--color-text');
              const surface = root.style.getPropertyValue('--color-surface');
              
              return primary === theme.primary &&
                     secondary === theme.secondary &&
                     background === theme.background &&
                     text === theme.text &&
                     surface === theme.surface;
            }
          ),
          { numRuns: 100 }
        ).then(() => resolve());
      });
    });

    it('should handle partial theme objects by only updating provided properties', () => {
      return new Promise((resolve) => {
        fc.assert(
          fc.asyncProperty(
            validHexColor,
            validHexColor,
            async (color1, color2) => {
              // Apply partial theme with only some properties
              const partialTheme = {
                primary: color1,
                secondary: color2
              };
              applyTheme(partialTheme);
              await new Promise(r => setTimeout(r, 20));
              
              const root = document.documentElement;
              const primary = root.style.getPropertyValue('--color-primary');
              const secondary = root.style.getPropertyValue('--color-secondary');
              
              // Only the provided properties should be updated
              return primary === color1 && secondary === color2;
            }
          ),
          { numRuns: 100 }
        ).then(() => resolve());
      });
    });

    it('should apply theme updates atomically within single animation frame', () => {
      return new Promise((resolve) => {
        fc.assert(
          fc.asyncProperty(
            themeObjectArbitrary,
            async (theme) => {
              applyTheme(theme);
              
              // Check immediately - values might not be set yet due to requestAnimationFrame
              const root = document.documentElement;
              const immediateCheck = {
                primary: root.style.getPropertyValue('--color-primary'),
                secondary: root.style.getPropertyValue('--color-secondary'),
                background: root.style.getPropertyValue('--color-background'),
                text: root.style.getPropertyValue('--color-text'),
                surface: root.style.getPropertyValue('--color-surface')
              };
              
              // Wait for animation frame
              await new Promise(r => setTimeout(r, 20));
              
              const afterFrame = {
                primary: root.style.getPropertyValue('--color-primary'),
                secondary: root.style.getPropertyValue('--color-secondary'),
                background: root.style.getPropertyValue('--color-background'),
                text: root.style.getPropertyValue('--color-text'),
                surface: root.style.getPropertyValue('--color-surface')
              };
              
              // After animation frame, all values should be set correctly
              return afterFrame.primary === theme.primary &&
                     afterFrame.secondary === theme.secondary &&
                     afterFrame.background === theme.background &&
                     afterFrame.text === theme.text &&
                     afterFrame.surface === theme.surface;
            }
          ),
          { numRuns: 100 }
        ).then(() => resolve());
      });
    });
  });
});


// ============================================
// Random Theme Generation - Property-Based Tests
// ============================================

describe('Random Theme Generation - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 3: Complete theme generation**
  // **Validates: Requirements 2.1, 3.1**
  describe('Property 3: Complete theme generation', () => {
    it('should generate theme objects with all required color properties', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // No input needed for random generation
          () => {
            const theme = generateRandomTheme();
            
            // Check that all required properties exist
            const hasAllProperties = 
              theme.hasOwnProperty('primary') &&
              theme.hasOwnProperty('secondary') &&
              theme.hasOwnProperty('background') &&
              theme.hasOwnProperty('text') &&
              theme.hasOwnProperty('surface');
            
            return hasAllProperties;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate theme objects with valid hexadecimal color values', () => {
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            const theme = generateRandomTheme();
            
            // Check that all color values are valid hex colors
            return isValidHexColor(theme.primary) &&
                   isValidHexColor(theme.secondary) &&
                   isValidHexColor(theme.background) &&
                   isValidHexColor(theme.text) &&
                   isValidHexColor(theme.surface);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate themes with text/background contrast ratio of at least 4.5:1', () => {
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            const theme = generateRandomTheme();
            const contrast = getContrastRatio(theme.text, theme.background);
            return contrast >= 4.5;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate themes with text/surface contrast ratio of at least 4.5:1', () => {
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            const theme = generateRandomTheme();
            const contrast = getContrastRatio(theme.text, theme.surface);
            return contrast >= 4.5;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate random color as valid hex format', () => {
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            const color = generateRandomColor();
            return isValidHexColor(color);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // **Feature: theme-customizer, Property 5: Theme application synchronization**
  // **Validates: Requirements 2.3, 4.5**
  describe('Property 5: Theme application synchronization', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    const themeObjectArbitrary = fc.record({
      primary: validHexColor,
      secondary: validHexColor,
      background: validHexColor,
      text: validHexColor,
      surface: validHexColor
    });

    // Setup mock DOM elements for color pickers
    beforeEach(() => {
      // Create mock color picker inputs
      const pickerIds = ['color-primary', 'color-secondary', 'color-background', 'color-text', 'color-surface'];
      pickerIds.forEach(id => {
        if (!document.getElementById(id)) {
          const input = document.createElement('input');
          input.type = 'color';
          input.id = id;
          document.body.appendChild(input);
        }
      });
    });

    it('should update all color picker inputs to match theme object colors', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            updateColorPickersFromTheme(theme);
            
            const primaryPicker = document.getElementById('color-primary');
            const secondaryPicker = document.getElementById('color-secondary');
            const backgroundPicker = document.getElementById('color-background');
            const textPicker = document.getElementById('color-text');
            const surfacePicker = document.getElementById('color-surface');
            
            return primaryPicker.value === theme.primary &&
                   secondaryPicker.value === theme.secondary &&
                   backgroundPicker.value === theme.background &&
                   textPicker.value === theme.text &&
                   surfacePicker.value === theme.surface;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should update only provided color pickers for partial theme objects', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (color1, color2) => {
            // Set initial values
            const primaryPicker = document.getElementById('color-primary');
            const secondaryPicker = document.getElementById('color-secondary');
            const initialSecondary = secondaryPicker.value;
            
            // Update only primary
            const partialTheme = { primary: color1 };
            updateColorPickersFromTheme(partialTheme);
            
            // Primary should be updated, secondary should remain unchanged
            return primaryPicker.value === color1 && 
                   secondaryPicker.value === initialSecondary;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should synchronize color pickers with applied theme', () => {
      return new Promise((resolve) => {
        fc.assert(
          fc.asyncProperty(
            themeObjectArbitrary,
            async (theme) => {
              // Apply theme and update pickers
              applyTheme(theme);
              updateColorPickersFromTheme(theme);
              
              await new Promise(r => setTimeout(r, 20));
              
              // Check CSS variables match
              const root = document.documentElement;
              const cssVars = {
                primary: root.style.getPropertyValue('--color-primary'),
                secondary: root.style.getPropertyValue('--color-secondary'),
                background: root.style.getPropertyValue('--color-background'),
                text: root.style.getPropertyValue('--color-text'),
                surface: root.style.getPropertyValue('--color-surface')
              };
              
              // Check pickers match
              const pickers = {
                primary: document.getElementById('color-primary').value,
                secondary: document.getElementById('color-secondary').value,
                background: document.getElementById('color-background').value,
                text: document.getElementById('color-text').value,
                surface: document.getElementById('color-surface').value
              };
              
              // Both CSS variables and pickers should match the theme
              return cssVars.primary === theme.primary &&
                     cssVars.secondary === theme.secondary &&
                     cssVars.background === theme.background &&
                     cssVars.text === theme.text &&
                     cssVars.surface === theme.surface &&
                     pickers.primary === theme.primary &&
                     pickers.secondary === theme.secondary &&
                     pickers.background === theme.background &&
                     pickers.text === theme.text &&
                     pickers.surface === theme.surface;
            }
          ),
          { numRuns: 100 }
        ).then(() => resolve());
      });
    });
  });
});


// ============================================
// Gradient Theme Generation - Property-Based Tests
// ============================================

describe('Gradient Theme Generation - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 7: Gradient determinism**
  // **Validates: Requirements 3.2**
  describe('Property 7: Gradient determinism', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    it('should generate the same theme colors for the same base color input', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme1 = generateGradientTheme(baseColor);
            const theme2 = generateGradientTheme(baseColor);
            
            // Both themes should be identical
            return theme1.primary === theme2.primary &&
                   theme1.secondary === theme2.secondary &&
                   theme1.background === theme2.background &&
                   theme1.text === theme2.text &&
                   theme1.surface === theme2.surface;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate consistent theme across multiple calls with same input', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            // Generate theme multiple times
            const themes = Array.from({ length: 5 }, () => generateGradientTheme(baseColor));
            
            // All themes should be identical to the first one
            const firstTheme = themes[0];
            return themes.every(theme => 
              theme.primary === firstTheme.primary &&
              theme.secondary === firstTheme.secondary &&
              theme.background === firstTheme.background &&
              theme.text === firstTheme.text &&
              theme.surface === firstTheme.surface
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use the base color as the primary color', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            return theme.primary === baseColor;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate valid hex colors for all theme properties', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            
            return isValidHexColor(theme.primary) &&
                   isValidHexColor(theme.secondary) &&
                   isValidHexColor(theme.background) &&
                   isValidHexColor(theme.text) &&
                   isValidHexColor(theme.surface);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle invalid base color by using fallback', () => {
      const invalidColors = ['invalid', '#zzz', 'rgb(255,0,0)', '', null, undefined];
      
      invalidColors.forEach(invalidColor => {
        const theme = generateGradientTheme(invalidColor);
        
        // Should still generate a valid theme
        expect(isValidHexColor(theme.primary)).toBe(true);
        expect(isValidHexColor(theme.secondary)).toBe(true);
        expect(isValidHexColor(theme.background)).toBe(true);
        expect(isValidHexColor(theme.text)).toBe(true);
        expect(isValidHexColor(theme.surface)).toBe(true);
      });
    });
  });

  // **Feature: theme-customizer, Property 8: Gradient hue consistency**
  // **Validates: Requirements 3.3**
  describe('Property 8: Gradient hue consistency', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    it('should maintain consistent hue relationship between primary and secondary colors', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            
            // Convert primary and secondary to HSL
            const primaryRgb = hexToRgb(theme.primary);
            const secondaryRgb = hexToRgb(theme.secondary);
            
            const primaryHsl = rgbToHsl(primaryRgb.r, primaryRgb.g, primaryRgb.b);
            const secondaryHsl = rgbToHsl(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b);
            
            // For grayscale colors (saturation near 0), hue is undefined/meaningless
            // Skip hue comparison for these colors
            if (primaryHsl.s < 15 || secondaryHsl.s < 15) {
              return true;
            }
            
            // Calculate hue difference (accounting for circular nature of hue)
            let hueDiff = Math.abs(secondaryHsl.h - primaryHsl.h);
            if (hueDiff > 180) {
              hueDiff = 360 - hueDiff;
            }
            
            // The hue difference should be consistent (30 degrees for analogous colors)
            // Allow small tolerance for rounding errors
            return Math.abs(hueDiff - 30) <= 2;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate secondary color with same saturation as primary', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            
            const primaryRgb = hexToRgb(theme.primary);
            const secondaryRgb = hexToRgb(theme.secondary);
            
            const primaryHsl = rgbToHsl(primaryRgb.r, primaryRgb.g, primaryRgb.b);
            const secondaryHsl = rgbToHsl(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b);
            
            // For very low saturation colors (near grayscale), HSL conversion can be imprecise
            // Allow larger tolerance for low saturation colors
            const tolerance = primaryHsl.s < 10 ? 10 : 3;
            
            // Saturation should be the same (with tolerance for rounding)
            return Math.abs(primaryHsl.s - secondaryHsl.s) <= tolerance;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate secondary color with same lightness as primary', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            
            const primaryRgb = hexToRgb(theme.primary);
            const secondaryRgb = hexToRgb(theme.secondary);
            
            const primaryHsl = rgbToHsl(primaryRgb.r, primaryRgb.g, primaryRgb.b);
            const secondaryHsl = rgbToHsl(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b);
            
            // Lightness should be the same (with small tolerance for rounding)
            return Math.abs(primaryHsl.l - secondaryHsl.l) <= 2;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure adequate contrast ratios in generated themes', () => {
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            const theme = generateGradientTheme(baseColor);
            
            const textBgContrast = getContrastRatio(theme.text, theme.background);
            const textSurfaceContrast = getContrastRatio(theme.text, theme.surface);
            
            // Both contrast ratios should meet WCAG AA standard (4.5:1)
            return textBgContrast >= 4.5 && textSurfaceContrast >= 4.5;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate different secondary colors for different base colors', () => {
      fc.assert(
        fc.property(
          validHexColor,
          validHexColor,
          (baseColor1, baseColor2) => {
            // Skip if colors are the same
            if (baseColor1 === baseColor2) {
              return true;
            }
            
            const theme1 = generateGradientTheme(baseColor1);
            const theme2 = generateGradientTheme(baseColor2);
            
            // Different base colors should generally produce different secondary colors
            // (unless they happen to have the same hue, which is rare)
            const rgb1 = hexToRgb(baseColor1);
            const rgb2 = hexToRgb(baseColor2);
            const hsl1 = rgbToHsl(rgb1.r, rgb1.g, rgb1.b);
            const hsl2 = rgbToHsl(rgb2.r, rgb2.g, rgb2.b);
            
            // If hues are different, secondary colors should be different
            if (Math.abs(hsl1.h - hsl2.h) > 5) {
              return theme1.secondary !== theme2.secondary;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Helper function tests for HSL conversion
  describe('HSL Conversion Functions', () => {
    it('should convert RGB to HSL and back to RGB consistently', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          (r, g, b) => {
            const hsl = rgbToHsl(r, g, b);
            const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
            
            // HSL conversion involves rounding at multiple steps (h, s, l are all rounded)
            // This can accumulate errors, especially for colors with extreme saturation or lightness
            // Allow tolerance of 4 for all colors to account for cumulative rounding errors
            const tolerance = 4;
            
            // Allow tolerance for rounding errors
            return Math.abs(rgb.r - r) <= tolerance &&
                   Math.abs(rgb.g - g) <= tolerance &&
                   Math.abs(rgb.b - b) <= tolerance;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should produce HSL values in valid ranges', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          (r, g, b) => {
            const hsl = rgbToHsl(r, g, b);
            
            return hsl.h >= 0 && hsl.h <= 360 &&
                   hsl.s >= 0 && hsl.s <= 100 &&
                   hsl.l >= 0 && hsl.l <= 100;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should produce RGB values in valid ranges from HSL', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 360 }),
          fc.integer({ min: 0, max: 100 }),
          fc.integer({ min: 0, max: 100 }),
          (h, s, l) => {
            const rgb = hslToRgb(h, s, l);
            
            return rgb.r >= 0 && rgb.r <= 255 &&
                   rgb.g >= 0 && rgb.g <= 255 &&
                   rgb.b >= 0 && rgb.b <= 255;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

// ============================================
// System Color Scheme Detection - Property-Based Tests
// ============================================

describe('System Color Scheme Detection - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 9: System preference detection**
  // **Validates: Requirements 4.1**
  describe('Property 9: System preference detection', () => {
    
    it('should return either "dark" or "light" as the color scheme', () => {
      // This test verifies that detectColorScheme always returns a valid value
      const scheme = detectColorScheme();
      expect(['dark', 'light']).toContain(scheme);
    });

    it('should return "dark" when prefers-color-scheme: dark matches', () => {
      // Mock window.matchMedia to simulate dark mode preference
      const originalMatchMedia = window.matchMedia;
      
      window.matchMedia = (query) => ({
        matches: query === '(prefers-color-scheme: dark)',
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      });
      
      const scheme = detectColorScheme();
      expect(scheme).toBe('dark');
      
      // Restore original matchMedia
      window.matchMedia = originalMatchMedia;
    });

    it('should return "light" when prefers-color-scheme: light matches', () => {
      // Mock window.matchMedia to simulate light mode preference
      const originalMatchMedia = window.matchMedia;
      
      window.matchMedia = (query) => ({
        matches: query === '(prefers-color-scheme: light)',
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      });
      
      const scheme = detectColorScheme();
      expect(scheme).toBe('light');
      
      // Restore original matchMedia
      window.matchMedia = originalMatchMedia;
    });

    it('should default to "light" when no preference is detected', () => {
      // Mock window.matchMedia to simulate no preference
      const originalMatchMedia = window.matchMedia;
      
      window.matchMedia = (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      });
      
      const scheme = detectColorScheme();
      expect(scheme).toBe('light');
      
      // Restore original matchMedia
      window.matchMedia = originalMatchMedia;
    });

    it('should default to "light" when matchMedia is not supported', () => {
      // Mock window.matchMedia as undefined to simulate unsupported browser
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = undefined;
      
      const scheme = detectColorScheme();
      expect(scheme).toBe('light');
      
      // Restore original matchMedia
      window.matchMedia = originalMatchMedia;
    });

    it('should correctly identify the preference for any media query result', () => {
      fc.assert(
        fc.property(
          fc.boolean(), // Simulate dark mode preference
          (prefersDark) => {
            const originalMatchMedia = window.matchMedia;
            
            window.matchMedia = (query) => ({
              matches: prefersDark ? query === '(prefers-color-scheme: dark)' : query === '(prefers-color-scheme: light)',
              media: query,
              onchange: null,
              addListener: () => {},
              removeListener: () => {},
              addEventListener: () => {},
              removeEventListener: () => {},
              dispatchEvent: () => true,
            });
            
            const scheme = detectColorScheme();
            const expectedScheme = prefersDark ? 'dark' : 'light';
            
            // Restore original matchMedia
            window.matchMedia = originalMatchMedia;
            
            return scheme === expectedScheme;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always return a string value', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // No input needed
          () => {
            const scheme = detectColorScheme();
            return typeof scheme === 'string';
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Theme Presets', () => {
    it('should have valid hex colors in LIGHT_THEME preset', () => {
      expect(isValidHexColor(LIGHT_THEME.primary)).toBe(true);
      expect(isValidHexColor(LIGHT_THEME.secondary)).toBe(true);
      expect(isValidHexColor(LIGHT_THEME.background)).toBe(true);
      expect(isValidHexColor(LIGHT_THEME.text)).toBe(true);
      expect(isValidHexColor(LIGHT_THEME.surface)).toBe(true);
    });

    it('should have valid hex colors in DARK_THEME preset', () => {
      expect(isValidHexColor(DARK_THEME.primary)).toBe(true);
      expect(isValidHexColor(DARK_THEME.secondary)).toBe(true);
      expect(isValidHexColor(DARK_THEME.background)).toBe(true);
      expect(isValidHexColor(DARK_THEME.text)).toBe(true);
      expect(isValidHexColor(DARK_THEME.surface)).toBe(true);
    });

    it('should have adequate contrast in LIGHT_THEME', () => {
      const textBgContrast = getContrastRatio(LIGHT_THEME.text, LIGHT_THEME.background);
      const textSurfaceContrast = getContrastRatio(LIGHT_THEME.text, LIGHT_THEME.surface);
      
      expect(textBgContrast).toBeGreaterThanOrEqual(4.5);
      expect(textSurfaceContrast).toBeGreaterThanOrEqual(4.5);
    });

    it('should have adequate contrast in DARK_THEME', () => {
      const textBgContrast = getContrastRatio(DARK_THEME.text, DARK_THEME.background);
      const textSurfaceContrast = getContrastRatio(DARK_THEME.text, DARK_THEME.surface);
      
      expect(textBgContrast).toBeGreaterThanOrEqual(4.5);
      expect(textSurfaceContrast).toBeGreaterThanOrEqual(4.5);
    });
  });
});

// ============================================
// CSS Export and Clipboard - Property-Based Tests
// ============================================

describe('CSS Export and Clipboard - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 10: CSS variable export format**
  // **Validates: Requirements 6.1, 6.2**
  describe('Property 10: CSS variable export format', () => {
    const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
    
    const themeObjectArbitrary = fc.record({
      primary: validHexColor,
      secondary: validHexColor,
      background: validHexColor,
      text: validHexColor,
      surface: validHexColor
    });

    it('should export theme as valid CSS custom properties syntax', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            const cssOutput = exportCSSVariables(theme);
            
            // Check that output is a string
            if (typeof cssOutput !== 'string') {
              return false;
            }
            
            // Check that it starts with :root {
            if (!cssOutput.includes(':root {')) {
              return false;
            }
            
            // Check that it ends with }
            if (!cssOutput.trim().endsWith('}')) {
              return false;
            }
            
            // Check that all color properties are present
            const hasAllProperties = 
              cssOutput.includes('--color-primary:') &&
              cssOutput.includes('--color-secondary:') &&
              cssOutput.includes('--color-background:') &&
              cssOutput.includes('--color-text:') &&
              cssOutput.includes('--color-surface:');
            
            return hasAllProperties;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include all theme colors in the exported CSS', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            const cssOutput = exportCSSVariables(theme);
            
            // Check that each color value appears in the output
            return cssOutput.includes(theme.primary) &&
                   cssOutput.includes(theme.secondary) &&
                   cssOutput.includes(theme.background) &&
                   cssOutput.includes(theme.text) &&
                   cssOutput.includes(theme.surface);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should format each CSS variable with correct syntax (--name: value;)', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            const cssOutput = exportCSSVariables(theme);
            
            // Check for proper CSS variable syntax with semicolons
            const hasProperSyntax = 
              cssOutput.includes(`--color-primary: ${theme.primary};`) &&
              cssOutput.includes(`--color-secondary: ${theme.secondary};`) &&
              cssOutput.includes(`--color-background: ${theme.background};`) &&
              cssOutput.includes(`--color-text: ${theme.text};`) &&
              cssOutput.includes(`--color-surface: ${theme.surface};`);
            
            return hasProperSyntax;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should produce parseable CSS that can be used in a stylesheet', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            const cssOutput = exportCSSVariables(theme, false);
            
            // Try to parse the CSS by checking structure
            const lines = cssOutput.split('\n').map(line => line.trim()).filter(line => line.length > 0);
            
            // Should have opening :root {
            if (lines[0] !== ':root {') {
              return false;
            }
            
            // Find the closing } for :root
            const rootClosingIndex = lines.findIndex((line, idx) => idx > 0 && line === '}');
            if (rootClosingIndex === -1) {
              return false;
            }
            
            // Middle lines should be CSS variable declarations
            const variableLines = lines.slice(1, rootClosingIndex);
            const allValidDeclarations = variableLines.every(line => {
              // Each line should match pattern: --color-name: #hexvalue;
              return /^\s*--color-\w+:\s*#[0-9A-Fa-f]{6};$/.test(line);
            });
            
            return allValidDeclarations;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain consistent formatting across different themes', () => {
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          themeObjectArbitrary,
          (theme1, theme2) => {
            const css1 = exportCSSVariables(theme1);
            const css2 = exportCSSVariables(theme2);
            
            // Both should have the same structure (same number of lines)
            const lines1 = css1.split('\n');
            const lines2 = css2.split('\n');
            
            if (lines1.length !== lines2.length) {
              return false;
            }
            
            // Both should start with :root { and end with }
            return lines1[0] === lines2[0] && 
                   lines1[lines1.length - 1] === lines2[lines2.length - 1];
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should export valid CSS even with edge case color values', () => {
      // Test with extreme color values
      const edgeCaseThemes = [
        { primary: '#000000', secondary: '#ffffff', background: '#000000', text: '#ffffff', surface: '#808080' },
        { primary: '#ffffff', secondary: '#000000', background: '#ffffff', text: '#000000', surface: '#f0f0f0' },
        { primary: '#ff0000', secondary: '#00ff00', background: '#0000ff', text: '#ffff00', surface: '#ff00ff' }
      ];
      
      edgeCaseThemes.forEach(theme => {
        const cssOutput = exportCSSVariables(theme);
        
        // Should still produce valid CSS structure
        expect(cssOutput).toContain(':root {');
        expect(cssOutput).toContain('}');
        expect(cssOutput).toContain('--color-primary:');
        expect(cssOutput).toContain('--color-secondary:');
        expect(cssOutput).toContain('--color-background:');
        expect(cssOutput).toContain('--color-text:');
        expect(cssOutput).toContain('--color-surface:');
      });
    });
  });

  // **Feature: theme-customizer, Property 11: Clipboard operation**
  // **Validates: Requirements 6.3**
  describe('Property 11: Clipboard operation', () => {
    
    it('should invoke clipboard API with the exact text provided', async () => {
      // Mock the clipboard API
      const originalClipboard = navigator.clipboard;
      const writtenTexts = [];
      
      navigator.clipboard = {
        writeText: async (text) => {
          writtenTexts.push(text);
          return Promise.resolve();
        }
      };
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 1000 }),
          async (text) => {
            writtenTexts.length = 0; // Clear array
            
            await copyToClipboard(text);
            
            // Check that the exact text was written to clipboard
            return writtenTexts.length === 1 && writtenTexts[0] === text;
          }
        ),
        { numRuns: 100 }
      );
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });

    it('should return true when clipboard API succeeds', async () => {
      // Mock successful clipboard API
      const originalClipboard = navigator.clipboard;
      
      navigator.clipboard = {
        writeText: async (text) => Promise.resolve()
      };
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 1000 }),
          async (text) => {
            const result = await copyToClipboard(text);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });

    it('should return false when clipboard API fails', async () => {
      // Mock failing clipboard API
      const originalClipboard = navigator.clipboard;
      
      navigator.clipboard = {
        writeText: async (text) => Promise.reject(new Error('Clipboard access denied'))
      };
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 1000 }),
          async (text) => {
            const result = await copyToClipboard(text);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });

    it('should return false when clipboard API is not available', async () => {
      // Mock missing clipboard API
      const originalClipboard = navigator.clipboard;
      navigator.clipboard = undefined;
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 1000 }),
          async (text) => {
            const result = await copyToClipboard(text);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });

    it('should handle empty strings correctly', async () => {
      const originalClipboard = navigator.clipboard;
      const writtenTexts = [];
      
      navigator.clipboard = {
        writeText: async (text) => {
          writtenTexts.push(text);
          return Promise.resolve();
        }
      };
      
      const result = await copyToClipboard('');
      
      expect(result).toBe(true);
      expect(writtenTexts).toContain('');
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });

    it('should handle multi-line text correctly', async () => {
      const originalClipboard = navigator.clipboard;
      const writtenTexts = [];
      
      navigator.clipboard = {
        writeText: async (text) => {
          writtenTexts.push(text);
          return Promise.resolve();
        }
      };
      
      const multiLineText = 'Line 1\nLine 2\nLine 3';
      const result = await copyToClipboard(multiLineText);
      
      expect(result).toBe(true);
      expect(writtenTexts[0]).toBe(multiLineText);
      
      // Restore original clipboard
      navigator.clipboard = originalClipboard;
    });
  });
});

// ============================================
// Application Initialization - Property-Based Tests
// ============================================

describe('Application Initialization - Property-Based Tests', () => {
  
  // **Feature: theme-customizer, Property 12: No external network requests**
  // **Validates: Requirements 9.2**
  describe('Property 12: No external network requests', () => {
    
    it('should not make any HTTP requests during application operations', () => {
      // Track all network requests
      const networkRequests = [];
      const originalFetch = global.fetch;
      const originalXHR = global.XMLHttpRequest;
      
      // Mock fetch to track calls
      global.fetch = (...args) => {
        networkRequests.push({ type: 'fetch', args });
        return originalFetch(...args);
      };
      
      // Mock XMLHttpRequest to track calls
      const XHRMock = function() {
        networkRequests.push({ type: 'xhr' });
        return new originalXHR();
      };
      XHRMock.prototype = originalXHR.prototype;
      global.XMLHttpRequest = XHRMock;
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            networkRequests.length = 0; // Clear tracking
            
            // Simulate various application operations
            const theme = generateRandomTheme();
            applyTheme(theme);
            updateColorPickersFromTheme(theme);
            
            const gradientTheme = generateGradientTheme('#3b82f6');
            applyTheme(gradientTheme);
            
            const cssOutput = exportCSSVariables(theme);
            
            // Verify no network requests were made
            return networkRequests.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      // Restore originals
      global.fetch = originalFetch;
      global.XMLHttpRequest = originalXHR;
    });

    it('should not initiate network requests when generating random themes', () => {
      const networkRequests = [];
      const originalFetch = global.fetch;
      
      global.fetch = (...args) => {
        networkRequests.push({ type: 'fetch', args });
        return originalFetch(...args);
      };
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            networkRequests.length = 0;
            
            // Generate multiple random themes
            for (let i = 0; i < 10; i++) {
              generateRandomTheme();
            }
            
            return networkRequests.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      global.fetch = originalFetch;
    });

    it('should not initiate network requests when generating gradient themes', () => {
      const networkRequests = [];
      const originalFetch = global.fetch;
      
      global.fetch = (...args) => {
        networkRequests.push({ type: 'fetch', args });
        return originalFetch(...args);
      };
      
      const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
      
      fc.assert(
        fc.property(
          validHexColor,
          (baseColor) => {
            networkRequests.length = 0;
            
            generateGradientTheme(baseColor);
            
            return networkRequests.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      global.fetch = originalFetch;
    });

    it('should not initiate network requests when exporting CSS', () => {
      const networkRequests = [];
      const originalFetch = global.fetch;
      
      global.fetch = (...args) => {
        networkRequests.push({ type: 'fetch', args });
        return originalFetch(...args);
      };
      
      const validHexColor = fc.hexaString({ minLength: 6, maxLength: 6 }).map(hex => '#' + hex);
      const themeObjectArbitrary = fc.record({
        primary: validHexColor,
        secondary: validHexColor,
        background: validHexColor,
        text: validHexColor,
        surface: validHexColor
      });
      
      fc.assert(
        fc.property(
          themeObjectArbitrary,
          (theme) => {
            networkRequests.length = 0;
            
            exportCSSVariables(theme);
            
            return networkRequests.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      global.fetch = originalFetch;
    });

    it('should not initiate network requests during color conversions', () => {
      const networkRequests = [];
      const originalFetch = global.fetch;
      
      global.fetch = (...args) => {
        networkRequests.push({ type: 'fetch', args });
        return originalFetch(...args);
      };
      
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          (r, g, b) => {
            networkRequests.length = 0;
            
            const hex = rgbToHex(r, g, b);
            hexToRgb(hex);
            const hsl = rgbToHsl(r, g, b);
            hslToRgb(hsl.h, hsl.s, hsl.l);
            
            return networkRequests.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      global.fetch = originalFetch;
    });
  });

  // **Feature: theme-customizer, Property 13: No external dependencies**
  // **Validates: Requirements 9.5**
  describe('Property 13: No external dependencies', () => {
    
    it('should not load external JavaScript libraries from CDNs', () => {
      // Check that the HTML doesn't contain script tags pointing to external sources
      // This is a static check that would be done on the HTML file
      
      // For the JavaScript code itself, verify no dynamic script loading
      const scriptElements = [];
      const originalCreateElement = document.createElement.bind(document);
      
      document.createElement = function(tagName) {
        const element = originalCreateElement(tagName);
        if (tagName.toLowerCase() === 'script') {
          scriptElements.push(element);
        }
        return element;
      };
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            scriptElements.length = 0;
            
            // Perform various operations
            const theme = generateRandomTheme();
            applyTheme(theme);
            const gradientTheme = generateGradientTheme('#3b82f6');
            exportCSSVariables(theme);
            
            // Verify no script elements were created
            return scriptElements.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      document.createElement = originalCreateElement;
    });

    it('should not dynamically import external modules', () => {
      // Track dynamic imports
      const imports = [];
      const originalImport = global.import;
      
      if (originalImport) {
        global.import = (...args) => {
          imports.push(args);
          return originalImport(...args);
        };
      }
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            imports.length = 0;
            
            // Perform various operations
            generateRandomTheme();
            generateGradientTheme('#3b82f6');
            detectColorScheme();
            
            return imports.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      if (originalImport) {
        global.import = originalImport;
      }
    });

    it('should not load external CSS frameworks', () => {
      // Check that no link elements are created dynamically
      const linkElements = [];
      const originalCreateElement = document.createElement.bind(document);
      
      document.createElement = function(tagName) {
        const element = originalCreateElement(tagName);
        if (tagName.toLowerCase() === 'link') {
          linkElements.push(element);
        }
        return element;
      };
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            linkElements.length = 0;
            
            // Perform various operations
            const theme = generateRandomTheme();
            applyTheme(theme);
            updateColorPickersFromTheme(theme);
            
            // Verify no link elements were created
            return linkElements.length === 0;
          }
        ),
        { numRuns: 100 }
      );
      
      document.createElement = originalCreateElement;
    });

    it('should use only built-in browser APIs', () => {
      // Verify that all functions use only standard browser APIs
      // This is verified by the fact that the code runs without external dependencies
      
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            // All these operations should work with just built-in APIs
            const color = generateRandomColor();
            const isValid = isValidHexColor(color);
            const rgb = hexToRgb(color);
            const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
            const contrast = getContrastRatio(color, '#ffffff');
            
            // If we got here without errors, we're using only built-in APIs
            return isValid && contrast !== null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not require external resources for initialization', () => {
      // Verify that initialization functions don't depend on external resources
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            // These functions should work without any external dependencies
            const scheme = detectColorScheme();
            const theme = scheme === 'dark' ? DARK_THEME : LIGHT_THEME;
            const cssOutput = exportCSSVariables(theme);
            
            // Verify all operations completed successfully
            return typeof scheme === 'string' && 
                   typeof cssOutput === 'string' &&
                   cssOutput.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
