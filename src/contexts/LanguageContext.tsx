import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'kn' | 'hi' | 'ta';

const translations: Record<Lang, Record<string, string>> = {
  en: {
    appTitle: 'HackFinder Karnataka',
    karnatakaTab: 'Karnataka Hackathons',
    nationalTab: 'National Hackathons',
    recommendedForYou: 'Recommended for You',
    updateSkillsCity: 'Update skills & city →',
    searchPlaceholder: 'Search hackathons, colleges, tags...',
    allCities: 'All Cities',
    allModes: 'All Modes',
    allFees: 'All Fees',
    allTags: 'All Tags',
    saved: 'Saved',
    profile: 'Profile',
    explore: 'Explore',
    noHackathons: 'No upcoming hackathons match your filters.',
  },
  kn: {
    appTitle: 'ಹ್ಯಾಕ್‌ಫೈಂಡರ್ ಕರ್ನಾಟಕ',
    karnatakaTab: 'ಕರ್ನಾಟಕ ಹ್ಯಾಕಥಾನ್‌ಗಳು',
    nationalTab: 'ರಾಷ್ಟ್ರೀಯ ಹ್ಯಾಕಥಾನ್‌ಗಳು',
    recommendedForYou: 'ನಿಮಗಾಗಿ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ',
    updateSkillsCity: 'ಕೌಶಲ್ಯ ಮತ್ತು ನಗರ ನವೀಕರಿಸಿ →',
    searchPlaceholder: 'ಹ್ಯಾಕಥಾನ್, ಕಾಲೇಜು, ಟ್ಯಾಗ್ ಹುಡುಕಿ...',
    allCities: 'ಎಲ್ಲಾ ನಗರಗಳು',
    allModes: 'ಎಲ್ಲಾ ವಿಧಾನಗಳು',
    allFees: 'ಎಲ್ಲಾ ಶುಲ್ಕಗಳು',
    allTags: 'ಎಲ್ಲಾ ಟ್ಯಾಗ್‌ಗಳು',
    saved: 'ಉಳಿಸಿದವು',
    profile: 'ಪ್ರೊಫೈಲ್',
    explore: 'ಹುಡುಕಿ',
    noHackathons: 'ನಿಮ್ಮ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಹೊಂದುವ ಹ್ಯಾಕಥಾನ್‌ಗಳು ಇಲ್ಲ.',
  },
  hi: {
    appTitle: 'हैकफाइंडर कर्नाटक',
    karnatakaTab: 'कर्नाटक हैकथॉन',
    nationalTab: 'राष्ट्रीय हैकथॉन',
    recommendedForYou: 'आपके लिए अनुशंसित',
    updateSkillsCity: 'कौशल और शहर अपडेट करें →',
    searchPlaceholder: 'हैकथॉन, कॉलेज, टैग खोजें...',
    allCities: 'सभी शहर',
    allModes: 'सभी मोड',
    allFees: 'सभी शुल्क',
    allTags: 'सभी टैग',
    saved: 'सहेजे गए',
    profile: 'प्रोफ़ाइल',
    explore: 'खोजें',
    noHackathons: 'आपके फ़िल्टर से मेल खाने वाले कोई हैकथॉन नहीं हैं।',
  },
  ta: {
    appTitle: 'ஹேக்ஃபைண்டர் கர்நாடகா',
    karnatakaTab: 'கர்நாடக ஹேக்கத்தான்கள்',
    nationalTab: 'தேசிய ஹேக்கத்தான்கள்',
    recommendedForYou: 'உங்களுக்கான பரிந்துரைகள்',
    updateSkillsCity: 'திறன் & நகரத்தை புதுப்பிக்கவும் →',
    searchPlaceholder: 'ஹேக்கத்தான், கல்லூரி, டேக் தேடுங்கள்...',
    allCities: 'அனைத்து நகரங்கள்',
    allModes: 'அனைத்து முறைகள்',
    allFees: 'அனைத்து கட்டணங்கள்',
    allTags: 'அனைத்து டேக்குகள்',
    saved: 'சேமித்தவை',
    profile: 'சுயவிவரம்',
    explore: 'தேடு',
    noHackathons: 'உங்கள் வடிகட்டிகளுக்கு பொருந்தும் ஹேக்கத்தான்கள் இல்லை.',
  },
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('hackfinder_lang') as Lang | null;
    return saved && translations[saved] ? saved : 'en';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem('hackfinder_lang', next);
  };

  const t = (key: string) => translations[lang][key] || translations.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
