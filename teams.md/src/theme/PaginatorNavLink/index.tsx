import React from 'react';
import PaginatorNavLinkOriginal from '@theme-original/PaginatorNavLink';
import type { Props } from '@theme/PaginatorNavLink';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLanguagePreference } from '../../hooks/useLanguagePreference';
import { LANGUAGES, type Language } from '../../constants/languages';

export default function PaginatorNavLink(props: Props): React.JSX.Element {
  const location = useLocation();
  const baseUrl = useBaseUrl('/');
  const { language: preferredLanguage } = useLanguagePreference();

  const getCurrentLanguage = (): Language => {
    const pathname = location.pathname;
    const languagePattern = new RegExp(`^${baseUrl}(${LANGUAGES.join('|')})(/|$)`);
    const match = pathname.match(languagePattern);
    return match ? (match[1] as Language) : preferredLanguage;
  };

  const currentLanguage = getCurrentLanguage();

  // If no permalink, use original behavior
  if (!props.permalink) {
    return <PaginatorNavLinkOriginal {...props} />;
  }

  // Check if the target permalink is for a different language
  const targetLanguagePattern = new RegExp(`^${baseUrl}(${LANGUAGES.join('|')})(/|$)`);
  const targetMatch = props.permalink.match(targetLanguagePattern);
  const targetLanguage = targetMatch ? targetMatch[1] : null;

  // If target is a different language, replace with current language
  if (targetLanguage && targetLanguage !== currentLanguage) {
    const correctedPermalink = props.permalink.replace(
      targetLanguagePattern,
      `${baseUrl}${currentLanguage}/`
    );

    return <PaginatorNavLinkOriginal {...props} permalink={correctedPermalink} />;
  }

  return <PaginatorNavLinkOriginal {...props} />;
}
