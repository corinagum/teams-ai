import { PropsWithChildren } from 'react';
import { useLocation } from '@docusaurus/router';

export type LanguageProps = {
    readonly language: 'typescript' | 'csharp' | 'python'
};

// Component for inserting language-specific content onto a page.
export default function Language({ language, children }: PropsWithChildren<LanguageProps>) {
    const location = useLocation();

    // Only render if current path matches language
    if(!location.pathname.includes(`/${language}/`)) {
        return null;
    }

    return <>{children}</>;
}