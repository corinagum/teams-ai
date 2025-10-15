/**
 * Supported languages for Teams AI documentation
 * This is the single source of truth for all language-related code
 * JavaScript version for Node.js scripts
 */
const LANGUAGES = ['typescript', 'csharp', 'python'];
const DEFAULT_LANGUAGE = 'typescript';

const LANGUAGE_NAMES = {
    typescript: 'TypeScript',
    csharp: 'C#',
    python: 'Python'
};

module.exports = {
  LANGUAGES,
  DEFAULT_LANGUAGE,
  LANGUAGE_NAMES
};