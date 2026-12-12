import { useState } from "react";
import { ArrowRight, BookOpen, GraduationCap, Languages, ShieldCheck, Users } from "lucide-react";

type Language = "EN" | "MR" | "HI";

const copy = {
  EN: { tagline: "Learn together. Grow together.", intro: "Your student community, your space to learn, connect, and move forward.", login: "Student Login", explore: "Explore BOYSTRIBE", community: "A community built for students", learning: "Learning resources", connect: "Connect with your tribe", secure: "A safer student space", note: "Foundation preview — authentication and student features will be added in upcoming phases." },
  MR: { tagline: "एकत्र शिका. एकत्र प्रगती करा.", intro: "शिकण्यासाठी, जोडण्यासाठी आणि पुढे जाण्यासाठी विद्यार्थ्यांचे आपले व्यासपीठ.", login: "विद्यार्थी लॉगिन", explore: "BOYSTRIBE पाहा", community: "विद्यार्थ्यांसाठी समुदाय", learning: "अभ्यास साहित्य", connect: "आपल्या मित्रांशी जोडा", secure: "सुरक्षित विद्यार्थी व्यासपीठ", note: "प्रारंभिक preview — लॉगिन आणि विद्यार्थी सुविधा पुढील टप्प्यांत जोडल्या जातील." },
  HI: { tagline: "साथ सीखें. साथ बढ़ें.", intro: "सीखने, जुड़ने और आगे बढ़ने के लिए छात्रों का अपना मंच.", login: "स्टूडेंट लॉगिन", explore: "BOYSTRIBE देखें", community: "छात्रों के लिए समुदाय", learning: "अध्ययन सामग्री", connect: "अपने साथियों से जुड़ें", secure: "सुरक्षित छात्र मंच", note: "प्रारंभिक preview — लॉगिन और छात्र सुविधाएँ अगले चरणों में जोड़ी जाएँगी." },
};

export default function App() {
  const [language, setLanguage] = useState<Language>("EN");
  const t = copy[language];

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="BOYSTRIBE home"><span className="brand-mark">B</span><span>BOYSTRIBE</span></a>
        <div className="language-picker" aria-label="Choose language">
          <Languages size={16} />
          {(["EN", "MR", "HI"] as Language[]).map((lang) => (
            <button key={lang} className={language === lang ? "lang active" : "lang"} onClick={() => setLanguage(lang)}>{lang}</button>
          ))}
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse" /> STUDENT COMMUNITY PLATFORM</div>
          <h1>YOUR PEOPLE.<br /><span>YOUR FUTURE.</span></h1>
          <h2>{t.tagline}</h2>
          <p>{t.intro}</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => alert(t.note)}>{t.login}<ArrowRight size={18} /></button>
            <button className="secondary" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>{t.explore}</button>
          </div>
          <div className="trust-line"><ShieldCheck size={16} /> Built with student safety in mind</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="core"><GraduationCap size={76} strokeWidth={1.4} /></div>
          <div className="float-card card-top"><Users size={20} /><span>Community</span><b>01</b></div>
          <div className="float-card card-bottom"><BookOpen size={20} /><span>Learning</span><b>02</b></div>
          <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div>
        </div>
      </section>

      <section id="features" className="features">
        <div className="section-heading"><span>THE BOYSTRIBE EXPERIENCE</span><h2>{t.community}</h2></div>
        <div className="feature-grid">
          <article className="feature"><div className="feature-icon purple"><Users /></div><h3>{t.connect}</h3><p>Find your peer circle and share the journey.</p><span className="feature-number">01</span></article>
          <article className="feature"><div className="feature-icon blue"><BookOpen /></div><h3>{t.learning}</h3><p>Keep useful learning tools close at hand.</p><span className="feature-number">02</span></article>
          <article className="feature"><div className="feature-icon green"><ShieldCheck /></div><h3>{t.secure}</h3><p>Designed around student access and trust.</p><span className="feature-number">03</span></article>
        </div>
      </section>
      <footer><span className="brand-mark small">B</span><span>BOYSTRIBE</span><span className="footer-note">{t.note}</span></footer>
    </main>
  );
}