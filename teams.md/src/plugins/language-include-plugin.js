const fs = require('fs');
const path = require('path');
const { visit } = require('unist-util-visit');
const { unified } = require('unified');
const rp = require('remark-parse');
const remarkParse = rp.default || rp;

// For sections in an *.mdx file that is applicable to one or two languages, but not all three.
// This is an intentional way of differentiating missing sections in documentation that haven't been written yet.
const NOT_APPLICABLE_REGEX = /^(not applicable|n\/a)\s*$/i;

// Notation in *.incl.md files for sections to be added into the *.mdx
const SECTION_REGEX = (sectionName) =>
    new RegExp(`<!--\\s*${sectionName}\\s*-->\\s*([\\s\\S]*?)(?=<!--\\s*[\\w-]+\\s*-->|$)`, 'i');
  
function extractSection(markdown, section) {
    const markdownContent = markdown.match(SECTION_REGEX(section));

    if (!markdownContent) {
        return '';
    }
    
    const body = markdownContent[1].trim();
    return NOT_APPLICABLE_REGEX.test(body) ? '' : body;
}

module.exports = function languageInclude(options = {}) {
    const {
        // can this be __dirname?
        docRoots, 
        languages = ['typescript', 'csharp', 'python'],
        resolveInclude = ({ page, language }) => `${page}/${language}.incl.md`,
    } = options;

    if (!docRoots || docRoots.length === 0) {
        throw new Error('language-include-plugin: docRoots is required. Pass path `path.join(__dirname, docs)` from docusaurus.config.ts')
    }
    const parseMarkdown = unified().use(remarkParse);

    return async function transformer(tree, vfile) {
        const replacements = [];

        visit(
            tree,
            (node) => node.type === 'mdxJsxFlowElement' && node.name === 'LanguageInclude',
            (node, index, parent) => {
                const attrs = Object.fromEntries(
                    (node.attributes || [])
                    .filter((a) => a.type === 'mdxJsxAttribute')
                    .map((a) => [a.name, a.value])
                );

                const page = attrs.page;
                const section = attrs.section;

                if (!page || !section) {
                    return;
                }

                const languageChildren = [];

                for (const lang of languages) {
                    let abs = null;
                    for (const root of docRoots) {
                        const candidate = path.join(root, resolveInclude({page, language: lang}));
                        if (fs.existsSync(candidate)) {
                            abs = candidate;
                            break;
                        }
                    }

                    if (!abs) {
                        continue;
                    }

                    const raw = fs.readFileSync(abs, 'utf8');
                    let md; 
                    
                    if (String(section).toLowerCase() === 'all') {
                        md = raw.trim();
                    } else {
                        md = extractSection(raw, section);
                    }

                    if (!md) {
                        continue;
                    }

                    const mdast = parseMarkdown.parse(md);

                    languageChildren.push({
                        type: 'mdxJsxFlowElement',
                        name: 'Language',
                        attributes: [{type: 'mdxJsxAttribute', name: 'lang', value: lang}],
                        children: mdast.children
                    });
                }

                const wrapper = {
                    type: 'mdxJsxFlowElement',
                    name: 'LanguageInclude',
                    // No attributes because now the children have the content
                    attributes: [],
                    children: languageChildren,
                };

                replacements.push({ parent, index, wrapper });
            }
        );

        for (const { parent, index, wrapper } of replacements) {
            parent.children.splice(index, 1, wrapper);
        }
    };
};