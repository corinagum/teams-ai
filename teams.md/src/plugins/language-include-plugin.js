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

// Preserve code block metadata like title="filename"
function preserveCodeBlockMetadata(tree) {
    visit(tree, 'code', (node) => {
        if (node.lang && node.meta) {
            // Store metadata in the node's data property for later processing
            node.data = node.data || {};
            node.data.hProperties = node.data.hProperties || {};
            node.data.hProperties.metastring = node.meta;
        }
    });
}

// Convert :::admonition syntax in markdown to mdxJsxFlowElement nodes in AST
function convertAdmonitions(tree) {
    const newChildren = [];
    let i = 0;

    while (i < tree.children.length) {
        const node = tree.children[i];
        
        // Check if this is a paragraph starting with :::
        if (node.type === 'paragraph' && node.children && node.children[0]) {
            const firstChild = node.children[0];
            if (firstChild.type === 'text' && firstChild.value.startsWith(':::')) {
                // This is the start of an admonition
                const match = firstChild.value.match(/^:::(\w+)\s*/);
                if (match) {
                    const admonitionType = match[1];
                    const remainingText = firstChild.value.slice(match[0].length);
                    
                    // Collect all nodes until we find :::
                    const admonitionChildren = [];
                    if (remainingText) {
                        admonitionChildren.push({
                            type: 'paragraph',
                            children: [{ type: 'text', value: remainingText }]
                        });
                    }
                    
                    i++;
                    let foundEnd = false;
                    while (i < tree.children.length) {
                        const currentNode = tree.children[i];
                        
                        // Check if this node contains :::
                        if (currentNode.type === 'paragraph' && currentNode.children) {
                            const lastChild = currentNode.children[currentNode.children.length - 1];
                            if (lastChild && lastChild.type === 'text' && lastChild.value.includes(':::')) {
                                foundEnd = true;
                                // Add content before ::: if any
                                const beforeEnd = lastChild.value.split(':::')[0].trim();
                                if (beforeEnd) {
                                    admonitionChildren.push({
                                        type: 'paragraph',
                                        children: [{ type: 'text', value: beforeEnd }]
                                    });
                                }
                                i++;
                                break;
                            }
                        }
                        
                        admonitionChildren.push(currentNode);
                        i++;
                    }
                    
                    // Create the admonition JSX element
                    newChildren.push({
                        type: 'mdxJsxFlowElement',
                        name: 'admonition',
                        attributes: [
                            { type: 'mdxJsxAttribute', name: 'type', value: admonitionType }
                        ],
                        children: admonitionChildren
                    });
                    continue;
                }
            }
        }
        
        newChildren.push(node);
        i++;
    }
    
    tree.children = newChildren;
    return tree;
}

module.exports = function languageInclude(options = {}) {
    const {
        docRoots, 
        languages = ['typescript', 'csharp', 'python'],
        resolveInclude = ({ page, language }) => `${language}/${page}.incl.md`,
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
                    
                    // Convert :::admonition syntax to proper JSX elements
                    convertAdmonitions(mdast);
                    
                    // Preserve code block metadata
                    preserveCodeBlockMetadata(mdast);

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