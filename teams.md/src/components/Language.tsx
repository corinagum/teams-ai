import { PropsWithChildren } from 'react';

export type LanguageProps = PropsWithChildren<{ lang: string }>;

export default function Language({ children }: LanguageProps) {
    return <>{children}</>;
}

Language.displayName = 'Language';