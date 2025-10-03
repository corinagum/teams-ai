import { Children, ReactElement, ReactNode } from 'react';
import { useLocation } from '@docusaurus/router';

type LanguageChild = ReactElement<{ lang: string}>;

type LanguageIncludeProps = { children?: ReactNode };

const LANGUAGE_DISPLAY_NAMES = {
    typescript: 'TypeScript',
    csharp: 'C#',
    python: 'Python',
  };

  export default function LanguageInclude({ children }: LanguageIncludeProps) {
    const supportedLanguages = ['typescript', 'csharp', 'python'];
    const location = useLocation();
    const params = new URLSearchParams(location.search);
    const fromQuery = (params.get('lang') || '').toLowerCase();
    
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const langSegment = pathSegments[1];
    // Accounts for /teams-ai/ from base url
    const language = supportedLanguages.includes(langSegment) 
        ? langSegment 
        : supportedLanguages.includes(fromQuery) ? fromQuery : 'typescript';

    const child = Children.toArray(children).find((c) => {
        if (!c || typeof c !== 'object') {
            return false; // undefined?
        }

        const el = c as LanguageChild;
        return el.props && el.props.lang === language;
    }) as LanguageChild | undefined;

    if (!child) {
        return <div>Documentation for this section in {LANGUAGE_DISPLAY_NAMES[language]} has not yet been implemented</div>;
    }
    return <>{child}</>
}