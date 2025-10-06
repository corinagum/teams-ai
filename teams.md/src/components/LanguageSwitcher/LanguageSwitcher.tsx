import { FC } from 'react';
import { useHistory, useLocation } from '@docusaurus/router';

import styles from './LanguageSwitcher.module.css';

const LANGUAGES = [
    { code: 'typescript', label: 'TypeScript' },
    { code: 'csharp', label: 'C#' },
    { code: 'python', label: 'Python' },
];

const LanguageSwitcher: FC = () => {
    const history = useHistory();
    const location = useLocation();

    const supportedLanguages = ['typescript', 'csharp', 'python'];
    const params = new URLSearchParams(location.search);
    const fromQuery = (params.get('lang') || '').toLowerCase();
    
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const langSegment = pathSegments[1];
    
    const currentLanguage = supportedLanguages.includes(langSegment) 
        ? langSegment 
        : supportedLanguages.includes(fromQuery) ? fromQuery : 'typescript';

    const handleLanguageChange = (langCode: string) => {
        const newParams = new URLSearchParams(location.search);
        newParams.set('lang', langCode);
        history.push(`${location.pathname}?${newParams.toString()}`);
    };

    return (
        <div className={styles.languageSwitcher}>
            {LANGUAGES.map((lang) => (
                <button
                    key={lang.code}
                    className={`${styles.languageButton} ${currentLanguage === lang.code ? styles.active : ''}`}
                    onClick={() => handleLanguageChange(lang.code)}
                    aria-pressed={currentLanguage === lang.code}
                >
                    {lang.label}
                </button>
            ))}
        </div>
    );
};

LanguageSwitcher.displayName = 'LanguageSwitcher';

export default LanguageSwitcher;
