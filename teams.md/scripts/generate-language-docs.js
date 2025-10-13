const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');

const LANGUAGES = ['typescript', 'csharp', 'python'];
const TEMPLATES_DIR = path.join(__dirname, '..', 'src', 'components');
const DOCS_BASE = path.join(__dirname, '..', 'docs', 'main');

/**
 * Generate language-specific doc files from templates
 * Templates in src/components/*.mdx are copied to docs/main/{lang}/*.mdx
 */
function generateDocsForTemplate(templatePath) {
    const templateName = path.basename(templatePath);

    console.log(`Generating docs for template: ${templateName}`);

    // Read template content
    const templateContent = fs.readFileSync(templatePath, 'utf8');

    // Extract frontmatter if exists
    const frontmatterMatch = templateContent.match(/^---\n([\s\S]*?)\n---\n/);
    let frontmatter = '';
    let content = templateContent;

    if (frontmatterMatch) {
        frontmatter = frontmatterMatch[1];
        content = templateContent.slice(frontmatterMatch[0].length);
    }

    // Generate for each language
    for (const lang of LANGUAGES) {
        const outputDir = path.join(DOCS_BASE, lang);
        const outputPath = path.join(outputDir, templateName);

        // Ensure directory exists
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // Build output content
        let output = '';

        // Add auto-generation warning
        output += `<!--\n`;
        output += `  AUTO-GENERATED FILE - DO NOT EDIT\n`;
        output += `  This file is generated from: src/components/${templateName}\n`;
        output += `  To make changes, edit the template file, then run: npm run generate:docs\n`;
        output += `-->\n\n`;

        // Add frontmatter if it existed
        if (frontmatter) {
            output += `---\n${frontmatter}\n---\n\n`;
        }

        // Add content
        output += content;

        // Write file
        fs.writeFileSync(outputPath, output, 'utf8');
        console.log(`  ✓ Generated: ${lang}/${templateName}`);
    }
}

/**
 * Find all template files in src/components
 */
function findTemplateFiles() {
    if (!fs.existsSync(TEMPLATES_DIR)) {
        console.error(`Templates directory not found: ${TEMPLATES_DIR}`);
        return [];
    }

    const files = fs.readdirSync(TEMPLATES_DIR);
    return files
        .filter(file => file.endsWith('.mdx'))
        .map(file => path.join(TEMPLATES_DIR, file));
}

/**
 * Generate all docs
 */
function generateAll() {
    console.log('\nGenerating language-specific documentation...\n');

    const templates = findTemplateFiles();

    if (templates.length === 0) {
        console.log('No template files found in src/components/');
        return;
    }

    templates.forEach(generateDocsForTemplate);

    console.log(`\nGenerated ${templates.length} template(s) for ${LANGUAGES.length} languages\n`);
}

/**
 * Watch mode for development
 */
function watch() {
    console.log('\nWatching for template changes...\n');

    const watcher = chokidar.watch(path.join(TEMPLATES_DIR, '*.mdx'), {
        persistent: true,
        ignoreInitial: true
    });

    watcher.on('add', (filePath) => {
        console.log(`\nNew template detected: ${path.basename(filePath)}`);
        generateDocsForTemplate(filePath);
    });

    watcher.on('change', (filePath) => {
        console.log(`\nTemplate changed: ${path.basename(filePath)}`);
        generateDocsForTemplate(filePath);
    });

    watcher.on('unlink', (filePath) => {
        const fileName = path.basename(filePath);
        console.log(`\n Template removed: ${fileName}`);
        console.log('Note: Generated files not auto-deleted. Remove manually if needed.');
    });

    console.log('Press Ctrl+C to stop watching\n');
}

// Main execution
if (require.main === module) {
    const args = process.argv.slice(2);
    const watchMode = args.includes('--watch') || args.includes('-w');

    if (watchMode) {
        generateAll();
        watch();
    } else {
        generateAll();
    }
}

module.exports = { generateAll, generateDocsForTemplate };

