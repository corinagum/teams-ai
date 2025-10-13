const fs = require('fs');
const path = require('path');
const remarkParse = require('remark-parse').default;
const { visit } = require('unist-util-visit');
const { unified } = require('unified');

// For sections in an *.mdx file that is applicable to one or two languages, but not all three.
// This is an intentional way of differentiating missing sections in documentation that haven't been written yet.
const NOT_APPLICABLE_REGEX = /^(not applicable|n\/a)\s*$/i;

// Notation in *.incl.md files for sections to be added into the *.mdx
const SECTION_REGEX = (sectionName) =>
    new RegExp(`<!--\\s*${sectionName}\\s*-->\\s*([\\s\\S]*?)(?=<!--\\s*[\\w-]+\\s*-->|$)`, 'i');


const LANGUAGE_NAMES = {
    typescript: 'TypeScript',
    csharp: 'C#',
    python: 'Python'
};

/** Extract section of content from markdown with <!-- section --> markers */
function extractSection(markdown, sectionName) {

    if (!markdown) {
        return '';
    }

    const match = markdown.match(SECTION_REGEX(sectionName));

    // Section not found
    if (!match) {
        return null;
    }

    const content = match[1].trim();

    // Content not applicable
    if (NOT_APPLICABLE_REGEX.test(content)) {
        return '';
    }

    return content;
}

/**
 * Remark plugin that replaces <LanguageInclude sectionName="" /> with markdown fragments
 * Fragments exist in *.incl.md files
 */
module.exports = function languageInclude(options = {}) {
    const {
        pagesRoot,
        languages = ['typescript', 'csharp', 'python']
    } = options;

    if (!pagesRoot) {
        throw new Error('languages-include-plugin: pagesRoot is required');
    }

    const parser = unified().use(remarkParse);

    return function transformer(tree, vfile) {
        // Find all <LanguageInclude /> nodes
        visit(tree, 'mdxJsxFlowElement', (node) => {
            if (node.name !== 'LanguageInclude') {
                return;
            }


            const sectionAttr = node.attributes?.find(a => a.type === 'mdxJsxAttribute' && a.name === 'section');

            if (!sectionAttr) {
                console.warn(`LanguageInclude: missing section attribute in ${vfile.path}`);

                return;
            }

            const section = sectionAttr.value;

            // Get page name from file being processed
            const fileName = path.basename(vfile.path, path.extname(vfile.path));

            const languageChildren = [];

            const currentFilePath = vfile.path;
            const detectedLanguage = languages.find((lang) => currentFilePath.includes(`/docs/main/${lang}`));

            if (!detectedLanguage) {
                console.warn(`Could not detect language for file: ${currentFilePath}`);

                return;
            }

            const docsMainLangDir = path.join(__dirname, '..', '..', 'docs', 'main', detectedLanguage);
            const relativePath = path.relative(docsMainLangDir, path.dirname(vfile.path));

            // Process each language
            for (const lang of languages) {
                const inclPath = path.join(pagesRoot, lang, relativePath, `${fileName}.incl.md`);

                let sectionContent = null;

                if (!fs.existsSync(inclPath)) {
                    // File doesn't exist - show error
                    languageChildren.push({
                        type: 'mdxJsxFlowElement',
                        name: 'Language',
                        attributes: [{ type: 'mdxJsxAttribute', name: 'language', value: lang }],
                        children: [{
                            type: 'paragraph',
                            children: [{
                                type: 'text',
                                value: `Documentation file for ${LANGUAGE_NAMES[lang]} not found`
                            }]
                        }]
                    });
                    continue;
                }

                // File exists, try to extract section
                const fileContent = fs.readFileSync(inclPath, 'utf8');
                sectionContent = extractSection(fileContent, section);

                if (sectionContent === null) {
                    // Section not found in file
                    languageChildren.push({
                        type: 'mdxJsxFlowElement',
                        name: 'Language',
                        attributes: [{ type: 'mdxJsxAttribute', name: 'language', value: lang }],
                        children: [{
                            type: 'paragraph',
                            children: [{
                                type: 'text',
                                value: `Section "${section}" not found in ${LANGUAGE_NAMES[lang]} documentation`
                            }]
                        }]
                    });
                    continue;
                }

                if (sectionContent === '') {
                    // N/A section - intentionally skip any rendering
                    continue;
                }

                // Parse markdown and add content
                const content = parser.parse(sectionContent);

                languageChildren.push({
                    type: 'mdxJsxFlowElement',
                    name: 'Language',
                    attributes: [
                        {
                            type: 'mdxJsxAttribute',
                            name: 'language',
                            value: lang
                        }
                    ],
                    children: content.children
                });
            }

            node.children = languageChildren;
            node.attributes = [];


        });
    }
}