/* global process */
import StyleDictionary from 'style-dictionary';

// Register custom format for Tailwind CSS consumption
StyleDictionary.registerFormat({
  name: 'tailwind-tokens',
  format: function({ dictionary }) {
    const props = dictionary.tokens || dictionary.properties || {};
    const getVal = (obj) => obj ? (obj.$value !== undefined ? obj.$value : obj.value) : '';
    
    const tokens = {
      emerald: {},
      slate: {},
      fontFamily: {
        sans: getVal(props.font.family.sans).split(',').map(s => s.trim()),
        serif: getVal(props.font.family.serif).split(',').map(s => s.trim())
      }
    };

    // Extract colors
    for (const [key, prop] of Object.entries(props.color.emerald)) {
      tokens.emerald[key] = getVal(prop);
    }
    for (const [key, prop] of Object.entries(props.color.slate)) {
      tokens.slate[key] = getVal(prop);
    }

    return `// Auto-generated from tokens.json\nexport const tokens = ${JSON.stringify(tokens, null, 2)};\n`;
  }
});

const sd = new StyleDictionary({
  source: ['tokens.json'],
  platforms: {
    tailwind: {
      transformGroup: 'js',
      buildPath: 'src/',
      files: [{
        destination: 'tailwind.tokens.js',
        format: 'tailwind-tokens'
      }]
    }
  }
});

try {
  await sd.buildAllPlatforms();
  console.log('Successfully generated src/tailwind.tokens.js');
} catch (err) {
  console.error('Error generating design tokens:', err);
  process.exit(1);
}
