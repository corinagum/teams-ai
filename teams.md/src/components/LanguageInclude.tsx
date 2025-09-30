import { useEffect, useMemo, useState } from 'react';
import { useLocation } from '@docusaurus/router';

interface LanguageIncludeProps {
    page: string;
    section: string;
}

const BASE_URL = '/teams-ai/';

const LANGUAGE_DISPLAY_NAMES = {
    typescript: "TypeScript",
    csharp: "C#",
    python: "Python"
};

// Marker for content sections marked "not applicable" or "n/a" in *.incl.md; section will be skipped
const NOT_APPLICABLE = "NOT APPLICABLE";

export default function LanguageInclude({ page, section }: LanguageIncludeProps) {
    const [content, setContent] = useState<string>('');
    const [loading, setLoading] = useState(true);

    const location = useLocation();

    const currentLang = useMemo(() => {
        const pathname = location.pathname;
        const pathParts = pathname.split('/').filter(part => part.length > 0);
        const basePath = BASE_URL.replace(/\//g, '');
        const basePathIndex = pathParts.indexOf(basePath);
        const lang = pathParts[basePathIndex + 1];
        return lang in LANGUAGE_DISPLAY_NAMES ? lang : 'typescript';
    }, [location.pathname]);

    const extractSection = (content: string, sectionName: string): string => {
        const commentRegex = new RegExp(
            // Format: <!-- section-name --> | <!--section-name--> with positive lookahead to next section or end of string
            `<!--\\s*${sectionName}\\s*-->\\s*([\\s\\S]*?)(?=<!--\\s*[\\w-]+\\s*-->|$)`,
            'i'
        );
        
        const match = content.match(commentRegex);
        if (!match) return '';

        const sectionContent = match[1].trim();

        // Used when a section is needed for 1 or 2 languages but not all three. 
        // This shows a skipped section is intentional as opposed to missing.
        const notApplicableRegex = /^(not applicable|n\/a)\s*$/i;
        
        return notApplicableRegex.test(sectionContent) ? NOT_APPLICABLE : sectionContent;
    };


    useEffect(() => {
        const loadContent = async () => {
            setLoading(true);
            try {
                const url = `${BASE_URL}${page}/${currentLang}.incl.md`;
                const response = await fetch(url);
                const text = response.ok ? await response.text() : '';
                setContent(extractSection(text, section));
            } catch (error) {
                console.error('Error loading language content:', error);
                setContent('');
            } finally {
                setLoading(false);
            }
        };

        loadContent();
    }, [currentLang, page, section]);

    if (loading) {
        return <div>Loading...</div>;
    }
    
    if (!currentLang) {
        return <div>No programming language specified.</div>;
    }

    if (!content) {
        return <div>Documentation for this section in {LANGUAGE_DISPLAY_NAMES[currentLang]} has not yet been implemented</div>;
    }

    if (content === NOT_APPLICABLE) {
        return null;
    }

    return (
        <div className="language-include">
            <div dangerouslySetInnerHTML={{ __html: content }} />
        </div>
    );
}
