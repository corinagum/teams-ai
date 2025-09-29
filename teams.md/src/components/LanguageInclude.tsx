import { useState, useEffect } from 'react';
import { useLocation } from '@docusaurus/router';

interface LanguageIncludeProps {
    page: string; // e.g. 'code-basics
    section: string; // e.g. 'project-structure'
}

export default function LanguageInclude({ page, section}: LanguageIncludeProps) {
    const [currentLang, setCurrentLang] = useState('');
    const [content, setContent] = useState<string>('');
    const [loading, setLoading] = useState(true);

    const location = useLocation();

    // Marker for content sections marked "not applicable" or "n/a" in *.incl.md; section will be skipped
    const notApplicable = "NOT APPLICABLE"

    // Get documentation language from URL param
    useEffect(() => {
        const urlParams = new URLSearchParams(location.search);
        const lang = urlParams.get('lang');
        
        // Validate supported languages
        const supportedLanguages = ['typescript', 'csharp', 'python'];
        const validLang = lang && supportedLanguages.includes(lang) ? lang : null;
        
        setCurrentLang(validLang || '');
    }, [location]);

    // Load language-specific content
    useEffect(() => {
        const loadContent = async () => {
            setLoading(true);

            try {
                const response = await fetch(`/${page}/${currentLang}.incl.md`);

                if (response.ok) {
                    const text = await response.text();
                    const sectionContent = extractSection(text, section);
                    setContent(sectionContent);
                }
            } catch (error) {
                console.error('Error loading language content:', error);
            } finally {
                setLoading(false);
            }
        };

        loadContent();
    }, [currentLang, extractSection, page, section]);

    if (loading) {
        return <div>Loading...</div>
    }

    if (!currentLang) {
        return <div>No programming language specified.</div>
    }

    if (!content) {
        return <div>`Documentation for this section has not yet but implemented for ${currentLang}`</div>
    }

    if (content === notApplicable) {
        return null;
    }

    return (
        <div className="language-include">
            <div dangerouslySetInnerHTML={{ __html: content }} />
        </div>
    );

    // Extract a section from markdown content *.incl.md
    function extractSection(content: string, sectionName: string): string {
        const commentRegex = new RegExp(
            // format: <!-- section-name --> | <!--section-name--> with positive lookahead to next section or end of string
            `<!--\\s*${sectionName}\\s*-->\\s*([\\s\\S]*?)(?=<!--\\s*[\\w-]+\\s*-->|$)`,
            'i'
        );
        
        const contentCheck = content.match(commentRegex);

        if (contentCheck) {
            const sectionContent = contentCheck[1].trim();
            
            // Check if content section indicates 'not applicable'; it will be skipped
            // This is for if a section applies to one or two programming languages but not all three
            const notApplicableRegex = new RegExp(`^(not applicable|n\/a)\s*$`, 'i')
            
            if (notApplicableRegex.test(sectionContent)) {
                return notApplicable;
            }

            return sectionContent;
        }

        // Fallback: return empty string if section not found
        return '';
    }

}
