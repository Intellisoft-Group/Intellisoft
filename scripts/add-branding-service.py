import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

branding = {
    "slug": "branding-logo-design",
    "url": "/services/branding-logo-design/",
    "practice": "digital-transformation",
    "practice_name": "Digital Transformation",
    "name": "Branding & Logo Design",
    "meta_title": "Logo Design & Branding Services in India | Intellisoft",
    "meta_description": "Logo design, brand identity, brand guidelines and stationery for new companies and growing brands across India. Editable files you fully own.",
    "h1": "Logo design and branding services",
    "intro": "Your brand is the first thing customers judge, often before they read a word about your business. Intellisoft designs logos and brand identities for newly registered companies, startups and established businesses across India, and gives you a complete, consistent system you can use on your website, documents, social media, packaging and signage.",
    "whats_included": [
        {"title": "Discovery", "text": "A workshop on your business, audience, competitors and personality, summarised in a written brief."},
        {"title": "Logo design", "text": "Distinct concepts, refined over agreed revision rounds, delivered in vector (AI and SVG), PDF and PNG formats."},
        {"title": "Logo variations", "text": "Horizontal, stacked and icon-only versions, plus colour, single-colour and reversed versions."},
        {"title": "Colour palette and typography", "text": "Primary and secondary colours with print and digital codes, and fonts for headings and body text."},
        {"title": "Brand guidelines", "text": "A practical document showing how to use the logo, colours, type and imagery correctly."},
        {"title": "Stationery", "text": "Business cards, letterhead, envelope and email signature."},
        {"title": "Social media kit", "text": "Profile and cover images and post templates."},
        {"title": "Optional extras", "text": "Packaging, brochures, presentation templates, signage and office branding."},
    ],
    "benefits": [
        {"title": "New companies", "text": "That need a professional logo and brand kit before launching their website and social media."},
        {"title": "Startups", "text": "Preparing for customers and investors who expect a credible, consistent identity."},
        {"title": "Growing businesses", "text": "Whose current logo was made in a hurry and no longer reflects the company."},
        {"title": "Family businesses", "text": "Handing over to a new generation that wants a modern brand without losing years of trust."},
        {"title": "New products or projects", "text": "That need a sub-brand linked to the parent brand."},
    ],
    "faqs": [
        {"question": "What is included in a brand identity?", "answer": "A brand identity usually includes your logo and its variations, colour palette, typography, brand guidelines, stationery designs and social media templates. Larger projects can add packaging, signage and presentation templates."},
        {"question": "How long does a logo design project take?", "answer": "A logo and starter brand kit typically takes a few weeks, depending on how quickly feedback is given and how many revision rounds are needed. The timeline is confirmed in the written scope."},
        {"question": "Do we own the logo and files?", "answer": "Yes. On full payment, ownership of the final logo and brand files transfers to your company, and you receive editable source files."},
        {"question": "Can you refresh an existing logo instead of starting again?", "answer": "Yes. If your current logo has recognition, we can modernise it while keeping the elements customers know, and update your guidelines and materials to match."},
        {"question": "Can you also build our website with the new brand?", "answer": "Yes. Intellisoft designs and builds websites, apps and marketing materials, so your brand is applied consistently everywhere from the start."},
    ],
    "related_services": [
        {"slug": "website-development", "name": "Website Design & Development", "url": "/services/website-development/"},
        {"slug": "ui-ux-design", "name": "UI/UX Design", "url": "/services/ui-ux-design/"},
        {"slug": "digital-marketing", "name": "Digital Marketing Services", "url": "/services/digital-marketing/"},
    ],
    "cta": {
        "heading": "Discuss your branding project",
        "text": "Tell us what you want to achieve. We reply within one working day with clear next steps.",
        "primary_label": "Start a project enquiry",
        "primary_url": "/enquiry?service=branding-logo-design",
        "secondary_label": "Chat on WhatsApp",
        "secondary_url": "https://wa.me/919705134869",
    },
    "images": {
        "og_image": "https://www.intellisoft.in/assets/images/india/india-branding-logo-design-og.jpg",
        "og_width": 1200,
        "og_height": 630,
        "card_webp": "/assets/images/india/india-branding-logo-design-card.webp",
        "card_jpg": "/assets/images/india/india-branding-logo-design-card.jpg",
        "card_width": 800,
        "card_height": 420,
        "hero_webp": "/assets/images/india/india-branding-logo-design-og.webp",
        "hero_jpg": "/assets/images/india/india-branding-logo-design-og.jpg",
        "alt": "Logo design and branding services by Intellisoft",
    },
}

practice_item = {
    "slug": "branding-logo-design",
    "name": "Branding & Logo Design",
    "url": "/services/branding-logo-design/",
    "summary": "Logo design, brand identity, brand guidelines and stationery for new companies and growing brands across India.",
}

seo_item = {
    "slug": "branding-logo-design",
    "practice": "digital-transformation",
    "name": "Branding & Logo Design",
    "title": branding["meta_title"],
    "description": branding["meta_description"],
    "h1": branding["h1"],
    "intro": branding["intro"],
    "keywords": [
        "logo design company in India",
        "branding company in India",
        "brand identity design",
        "logo design for new business",
        "brand guidelines design",
        "corporate identity design",
    ],
    "redirect_from": [],
}


def update_pack(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    data["services"] = [s for s in data.get("services", []) if s.get("slug") != "branding-logo-design"]
    data["services"].append(branding)
    for practice in data.get("practices", []):
        if practice.get("slug") == "digital-transformation":
            services = [s for s in practice.get("services", []) if s.get("slug") != "branding-logo-design"]
            services.append(practice_item)
            practice["services"] = services
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def update_seo(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    data["services"] = [s for s in data.get("services", []) if s.get("slug") != "branding-logo-design"]
    data["services"].append(seo_item)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


for rel in [
    "assets/data/intellisoft-service-pages.json",
    "public/assets/data/intellisoft-service-pages.json",
]:
    update_pack(ROOT / rel)

for rel in [
    "assets/data/services-seo.json",
    "public/assets/data/services-seo.json",
]:
    update_seo(ROOT / rel)

print("branding service added")
