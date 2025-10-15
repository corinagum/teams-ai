const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
const { LANGUAGES } = require('../src/constants/languages');

const TEMPLATES_DIR = path.join(__dirname, '..', 'src', 'components');
const DOCS_BASE = path.join(__dirname, '..', 'docs', 'main');

/**
 * Clean up stale generated files before regeneration
 * Removes all .mdx files from docs/main/{lang}/ directories
 */
function cleanGeneratedFiles() {
    console.log('\nCleaning up stale generated files...\n');
    
    let deletedCount = 0;
    
    for (const lang of LANGUAGES) {
        const langDir = path.join(DOCS_BASE, lang);
        
        if (!fs.existsSync(langDir)) {
            continue;
        }
        
        // Recursively find and delete all .mdx files
        function deleteInDirectory(dir) {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                
                if (entry.isDirectory()) {
                    deleteInDirectory(fullPath);
                    // Remove empty directories
                    try {
                        fs.rmdirSync(fullPath);
                    } catch (e) {
                        // Directory not empty
                    }
                } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
                    fs.unlinkSync(fullPath);
                    deletedCount++;
                }
            }
        }
        
        deleteInDirectory(langDir);
    }
    
    if (deletedCount === 0) {
        console.log('No files to clean');
    } else {
        console.log(`\nCleaned up ${deletedCount} file(s)\n`);
    }
}

/**
 * Clean up generated files for a specific template
 * Removes the generated .mdx files for all languages
 */
function cleanGeneratedFilesForTemplate(templatePath) {
    const relativePath = path.relative(TEMPLATES_DIR, templatePath);
    const templateName = path.basename(templatePath);

    for (const lang of LANGUAGES) {
        const outputDir = path.join(DOCS_BASE, lang, path.dirname(relativePath));
        const outputPath = path.join(outputDir, templateName);

        if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
            console.log(`  Removed: docs/main/${lang}/${relativePath}`);
        }
    }
}

/**
 * Generate language-specific doc files from templates
 * Templates in src/components/ (with nested dirs) are copied to docs/main/{lang}/
 * Preserves directory structure
 */
function generateDocsForTemplate(templatePath) {
    // Calculate relative path from TEMPLATES_DIR to preserve nested structure
    const relativePath = path.relative(TEMPLATES_DIR, templatePath);
    const templateName = path.basename(templatePath);

    console.log(`Generating docs for template: ${relativePath}`);

    // Read template content
    const templateContent = fs.readFileSync(templatePath, 'utf8');
    
    // TODO: replace in favor of general content too
    // Validate template contains LanguageInclude tags
    if (!templateContent.includes('<LanguageInclude')) {
        console.warn(`Warning: Template "${relativePath}" does not contain <LanguageInclude /> tags.`);
        console.warn(`This file will be duplicated but won't use language-specific fragments.`);
    }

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
        const outputDir = path.join(DOCS_BASE, lang, path.dirname(relativePath));
        const outputPath = path.join(outputDir, templateName);

        // Ensure directory exists
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // Build output content
        let output = '';

        // Add frontmatter first if it exists (must be at the very top)
        if (frontmatter) {
            output += `---\n${frontmatter}\n---\n\n`;
        }

        // Add auto-generation warning after frontmatter
        output += `<!--\n`;
        output += `  AUTO-GENERATED FILE - DO NOT EDIT\n`;
        output += `  This file is generated from: src/components/${relativePath}\n`;
        output += `  To make changes, edit the template file, then run: npm run generate:docs\n`;
        output += `-->\n\n`;

        // Add content
        output += content;

        // Write file
        fs.writeFileSync(outputPath, output, 'utf8');
    }
}

/**
 * Find all template files in src/components recursively
 */
function findTemplateFiles() {
    if (!fs.existsSync(TEMPLATES_DIR)) {
        console.error(`Templates directory not found: ${TEMPLATES_DIR}`);
        return [];
    }

    const templates = [];
    
    function searchDirectory(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            
            if (entry.isDirectory()) {
                searchDirectory(fullPath);
            } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
                templates.push(fullPath);
            }
        }
    }
    
    searchDirectory(TEMPLATES_DIR);
    return templates;
}

/**
 * Generate all docs
 */
function generateAll() {
    console.log('\nGenerating language-specific documentation...\n');
    
    // Clean up stale files first
    cleanGeneratedFiles();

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
    console.log('\nWatching for template and fragment changes...\n');

    const PAGES_DIR = path.join(__dirname, '..', 'src', 'pages');

    // Watch templates
    const templateWatcher = chokidar.watch(path.join(TEMPLATES_DIR, '**/*.mdx'), {
        persistent: true,
        ignoreInitial: true
    });

    templateWatcher.on('add', (filePath) => {
        generateDocsForTemplate(filePath);
    });

    templateWatcher.on('change', (filePath) => {
        generateDocsForTemplate(filePath);
    });

    templateWatcher.on('unlink', (filePath) => {
        cleanGeneratedFilesForTemplate(filePath);
    });

    // Watch Language Include/fragment files (*.incl.md)
    const inclWatcher = chokidar.watch(path.join(PAGES_DIR, '**/*.incl.md'), {
        persistent: true,
        ignoreInitial: true
    });

    const handleInclChange = (filePath) => {
        // Parse fragment path to find matching template:
        // Fragment: src/pages/{relativePath}/{fileName}/{lang}.incl.md
        // Template: src/components/{relativePath}/{fileName}.mdx
        const relativePath = path.relative(PAGES_DIR, filePath);
        const parts = relativePath.split(path.sep);
        
        // Remove the language file (e.g., typescript.incl.md)
        parts.pop();
        
        // Reconstruct path to template
        const templatePath = path.join(TEMPLATES_DIR, ...parts) + '.mdx';
        
        if (fs.existsSync(templatePath)) {
            console.log(`\nFragment changed: ${relativePath}`);
            console.log(`Regenerating template: ${path.relative(TEMPLATES_DIR, templatePath)}`);
            generateDocsForTemplate(templatePath);
        } else {
            console.warn(`\nFragment changed but template not found: ${templatePath}`);
            console.warn('This might be an orphaned fragment file.');
        }
    };

    inclWatcher.on('change', handleInclChange);
    inclWatcher.on('add', handleInclChange);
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

